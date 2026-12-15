/**
 * WebRTC Call Audio Routing & Native Bridge
 * - Defaults active calls to the phone's earpiece speaker when exposed by the browser/wrapper
 * - Supports toggling between Earpiece and Main Loudspeaker via:
 *   1. Native WebView/Capacitor bridge (`window.MemuerNativeAudio?.setSpeakerphoneOn`)
 *   2. `HTMLMediaElement.setSinkId()` with enumerated `audiooutput` devices
 *   3. `navigator.mediaDevices.selectAudioOutput()` prompt when no explicit sink IDs are listed
 *   4. Paired `audioinput` re-acquisition on mobile Chromium when sinks are paired with inputs
 * - Fails gracefully on browsers that lock audio routing to OS controls (e.g. iOS Safari)
 */

export interface MemuerNativeAudioBridge {
  setSpeakerphoneOn?: (enabled: boolean) => boolean | void | Promise<boolean | void>;
}

declare global {
  interface Window {
    MemuerNativeAudio?: MemuerNativeAudioBridge;
  }
}

export type HTMLMediaElementWithSink = HTMLMediaElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

export interface AudioRoutingDevices {
  audioOutputs: MediaDeviceInfo[];
  audioInputs: MediaDeviceInfo[];
  earpieceOutput?: MediaDeviceInfo;
  speakerOutput?: MediaDeviceInfo;
  earpieceInput?: MediaDeviceInfo;
  speakerInput?: MediaDeviceInfo;
}

export interface RouteAudioResult {
  isSpeakerOn: boolean;
  sinkId: string | null;
  supported: boolean;
  requiresSystemControl?: boolean;
  cancelled?: boolean;
  via: 'native' | 'setSinkId' | 'selectAudioOutput' | 'pairedInput' | 'default';
}

const EARPIECE_LABEL_REGEX = /(earpiece|receiver|handset|phone\s*earpiece|in-?call)/i;
const SPEAKER_LABEL_REGEX = /(speaker|loudspeaker|speakerphone|built-in audio)/i;
const EXTERNAL_AUDIO_REGEX = /(bluetooth|airpods|headset(?!\s*earpiece)|headphone|wired|usb|earbud)/i;

export function buildCallAudioConstraints(options?: {
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  deviceId?: string;
}): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = {
    echoCancellation: options?.echoCancellation ?? true,
    noiseSuppression: options?.noiseSuppression ?? true,
    autoGainControl: options?.autoGainControl ?? true,
  };
  if (options?.deviceId) {
    constraints.deviceId = { exact: options.deviceId };
  }
  return constraints;
}

export async function enumerateCallAudioDevices(): Promise<AudioRoutingDevices> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return {
      audioOutputs: [],
      audioInputs: [],
    };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');
    const audioInputs = devices.filter((d) => d.kind === 'audioinput');

    const speakerOutput =
      audioOutputs.find(
        (d) =>
          SPEAKER_LABEL_REGEX.test(d.label || '') &&
          !EARPIECE_LABEL_REGEX.test(d.label || '') &&
          !EXTERNAL_AUDIO_REGEX.test(d.label || '')
      ) ||
      audioOutputs.find((d) => d.deviceId === 'default' && !EARPIECE_LABEL_REGEX.test(d.label || ''));

    const earpieceOutput =
      audioOutputs.find((d) => EARPIECE_LABEL_REGEX.test(d.label || '')) ||
      (audioOutputs.length > 1
        ? audioOutputs.find(
            (d) =>
              d.deviceId === 'communications' &&
              !SPEAKER_LABEL_REGEX.test(d.label || '') &&
              !EXTERNAL_AUDIO_REGEX.test(d.label || '')
          )
        : undefined) ||
      (audioOutputs.length > 1
        ? audioOutputs.find(
            (d) =>
              Boolean(d.deviceId) &&
              d.deviceId !== 'default' &&
              d.deviceId !== speakerOutput?.deviceId &&
              !SPEAKER_LABEL_REGEX.test(d.label || '') &&
              !EXTERNAL_AUDIO_REGEX.test(d.label || '')
          )
        : undefined);

    const earpieceInput = audioInputs.find((d) => EARPIECE_LABEL_REGEX.test(d.label || ''));
    const speakerInput =
      audioInputs.find(
        (d) =>
          SPEAKER_LABEL_REGEX.test(d.label || '') &&
          !EARPIECE_LABEL_REGEX.test(d.label || '') &&
          !EXTERNAL_AUDIO_REGEX.test(d.label || '')
      ) ||
      audioInputs.find(
        (d) =>
          !EARPIECE_LABEL_REGEX.test(d.label || '') &&
          !EXTERNAL_AUDIO_REGEX.test(d.label || '') &&
          Boolean(d.deviceId)
      );

    return {
      audioOutputs,
      audioInputs,
      earpieceOutput,
      speakerOutput,
      earpieceInput,
      speakerInput,
    };
  } catch (err) {
    console.warn('Could not enumerate audio devices:', err);
    return {
      audioOutputs: [],
      audioInputs: [],
    };
  }
}

export async function applySinkIdToElement(
  mediaEl: HTMLMediaElement | null | undefined,
  sinkId: string | null | undefined
): Promise<boolean> {
  if (!mediaEl || sinkId === null || sinkId === undefined) return false;
  const sinkCapable = mediaEl as HTMLMediaElementWithSink;
  if (typeof sinkCapable.setSinkId !== 'function') return false;

  try {
    if (sinkCapable.sinkId === sinkId) return true;
    await sinkCapable.setSinkId(sinkId);
    return true;
  } catch (err) {
    console.warn('setSinkId failed:', err);
    return false;
  }
}

async function replaceCallAudioInputDevice(params: {
  targetDeviceId?: string;
  activeCallStream: MediaStream | null;
  peerConnection?: RTCPeerConnection | null;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
}): Promise<boolean> {
  const {
    targetDeviceId,
    activeCallStream,
    peerConnection,
    echoCancellation = true,
    noiseSuppression = true,
    autoGainControl = true,
  } = params;

  if (!activeCallStream || !navigator.mediaDevices?.getUserMedia) {
    return false;
  }

  const currentAudioTrack = activeCallStream.getAudioTracks()[0];
  const currentDeviceId = currentAudioTrack?.getSettings?.().deviceId;
  if (targetDeviceId && currentDeviceId === targetDeviceId) {
    return true;
  }

  const wasMuted = currentAudioTrack ? !currentAudioTrack.enabled : false;

  try {
    const newAudioStream = await navigator.mediaDevices.getUserMedia({
      audio: buildCallAudioConstraints({
        echoCancellation,
        noiseSuppression,
        autoGainControl,
        deviceId: targetDeviceId,
      }),
      video: false,
    });
    const newAudioTrack = newAudioStream.getAudioTracks()[0];
    if (!newAudioTrack) return false;

    newAudioTrack.enabled = !wasMuted;

    if (peerConnection) {
      const senders = peerConnection.getSenders();
      for (const sender of senders) {
        if (sender.track && sender.track.kind === 'audio') {
          await sender.replaceTrack(newAudioTrack);
        }
      }
    }

    if (currentAudioTrack) {
      activeCallStream.removeTrack(currentAudioTrack);
      currentAudioTrack.stop();
    }
    activeCallStream.addTrack(newAudioTrack);
    return true;
  } catch (err) {
    console.warn('Paired audio input re-acquisition failed:', err);
    return false;
  }
}

async function tryNativeSpeakerBridge(enabled: boolean): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const bridge = window.MemuerNativeAudio;
  if (!bridge || typeof bridge.setSpeakerphoneOn !== 'function') {
    return false;
  }
  try {
    const result = await bridge.setSpeakerphoneOn(enabled);
    return result !== false;
  } catch (err) {
    console.warn('MemuerNativeAudio.setSpeakerphoneOn hook threw an error:', err);
    return false;
  }
}

/**
 * Configures the default earpiece audio route when a call connects.
 * Never throws on browsers without programmatic output routing (e.g. iOS Safari).
 */
export async function routeCallAudioToEarpieceDefault(params: {
  mediaEl: HTMLMediaElement | null;
  activeCallStream: MediaStream | null;
  peerConnection?: RTCPeerConnection | null;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
}): Promise<RouteAudioResult> {
  const { mediaEl, activeCallStream, peerConnection, echoCancellation, noiseSuppression } = params;

  const nativeHandled = await tryNativeSpeakerBridge(false);
  if (nativeHandled) {
    return {
      isSpeakerOn: false,
      sinkId: null,
      supported: true,
      via: 'native',
    };
  }

  const { earpieceOutput, earpieceInput } = await enumerateCallAudioDevices();

  if (earpieceOutput?.deviceId && mediaEl) {
    if (mediaEl.paused && mediaEl.srcObject) {
      try {
        await mediaEl.play();
      } catch (_) {}
    }
    const applied = await applySinkIdToElement(mediaEl, earpieceOutput.deviceId);
    if (applied) {
      return {
        isSpeakerOn: false,
        sinkId: earpieceOutput.deviceId,
        supported: true,
        via: 'setSinkId',
      };
    }
  }

  if (earpieceInput?.deviceId && activeCallStream) {
    const replaced = await replaceCallAudioInputDevice({
      targetDeviceId: earpieceInput.deviceId,
      activeCallStream,
      peerConnection,
      echoCancellation,
      noiseSuppression,
      autoGainControl: true,
    });
    if (replaced) {
      return {
        isSpeakerOn: false,
        sinkId: null,
        supported: true,
        via: 'pairedInput',
      };
    }
  }

  // Browser does not expose a separate earpiece sink; system default speaker/voice route remains active.
  return {
    isSpeakerOn: true,
    sinkId: null,
    supported: false,
    via: 'default',
  };
}

/**
 * Toggles call audio output between Earpiece (false) and Main Speaker (true).
 */
export async function toggleCallSpeakerRoute(params: {
  targetSpeakerOn: boolean;
  mediaEl: HTMLMediaElement | null;
  activeCallStream: MediaStream | null;
  peerConnection?: RTCPeerConnection | null;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
}): Promise<RouteAudioResult> {
  const {
    targetSpeakerOn,
    mediaEl,
    activeCallStream,
    peerConnection,
    echoCancellation,
    noiseSuppression,
  } = params;

  // 1. Native wrapper hook (Capacitor / Android AudioManager / iOS AVAudioSession)
  const nativeHandled = await tryNativeSpeakerBridge(targetSpeakerOn);
  if (nativeHandled) {
    return {
      isSpeakerOn: targetSpeakerOn,
      sinkId: null,
      supported: true,
      via: 'native',
    };
  }

  // 2. Enumerate devices and inspect setSinkId availability
  const {
    audioOutputs,
    earpieceOutput,
    speakerOutput,
    earpieceInput,
    speakerInput,
  } = await enumerateCallAudioDevices();

  const sinkCapable = mediaEl as HTMLMediaElementWithSink | null;
  const hasSetSinkId = Boolean(sinkCapable && typeof sinkCapable.setSinkId === 'function');
  const hasExplicitSinks = Boolean(
    earpieceOutput ||
      (speakerOutput && speakerOutput.deviceId !== 'default') ||
      audioOutputs.filter((d) => Boolean(d.deviceId) && d.deviceId !== 'default').length > 0
  );

  if (hasSetSinkId && hasExplicitSinks && sinkCapable) {
    const targetSinkId = targetSpeakerOn
      ? speakerOutput?.deviceId || 'default'
      : earpieceOutput?.deviceId || '';

    if (targetSinkId !== '') {
      const applied = await applySinkIdToElement(sinkCapable, targetSinkId);
      if (applied) {
        return {
          isSpeakerOn: targetSpeakerOn,
          sinkId: targetSinkId,
          supported: true,
          via: 'setSinkId',
        };
      }
    }
  }

  // 3. Fallback to selectAudioOutput() picker on user tap when no explicit sink IDs are listed
  const mediaDevicesAny = navigator?.mediaDevices as
    | (MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> })
    | undefined;

  if (mediaDevicesAny && typeof mediaDevicesAny.selectAudioOutput === 'function') {
    try {
      const chosen = await mediaDevicesAny.selectAudioOutput();
      if (chosen?.deviceId) {
        const applied = await applySinkIdToElement(mediaEl, chosen.deviceId);
        if (applied) {
          const isEarpieceLabel = EARPIECE_LABEL_REGEX.test(chosen.label || '');
          return {
            isSpeakerOn: isEarpieceLabel ? false : targetSpeakerOn,
            sinkId: chosen.deviceId,
            supported: true,
            via: 'selectAudioOutput',
          };
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || err?.name === 'NotFoundError') {
        return {
          isSpeakerOn: !targetSpeakerOn,
          sinkId: null,
          supported: true,
          cancelled: true,
          via: 'selectAudioOutput',
        };
      }
      console.warn('selectAudioOutput failed:', err);
    }
  }

  // 4. Mobile Chromium paired audioinput routing fallback (when distinct earpiece/speaker inputs exist)
  if (earpieceInput?.deviceId && activeCallStream) {
    const targetInputId = targetSpeakerOn ? speakerInput?.deviceId : earpieceInput.deviceId;
    if (targetInputId) {
      const replaced = await replaceCallAudioInputDevice({
        targetDeviceId: targetInputId,
        activeCallStream,
        peerConnection,
        echoCancellation,
        noiseSuppression,
        autoGainControl: true,
      });
      if (replaced) {
        return {
          isSpeakerOn: targetSpeakerOn,
          sinkId: null,
          supported: true,
          via: 'pairedInput',
        };
      }
    }
  }

  // 5. Browser blocks programmatic output switching (e.g. iOS Safari or restricted WebView)
  return {
    isSpeakerOn: true,
    sinkId: null,
    supported: false,
    requiresSystemControl: true,
    via: 'default',
  };
}

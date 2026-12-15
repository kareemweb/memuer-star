// Comprehensive, High-Fidelity In-Browser Audio Engine & Sound Catalog
// Zero network dependencies: Web Audio Synthesizers + Data URI support for 100% offline & sandbox reliability

export interface SoundPreset {
  id: string;
  name: string;
  arName: string;
  description: string;
  arDescription: string;
  category: 'cyber' | 'melodic' | 'classic' | 'minimal' | 'chime';
  tag?: string;
}

export const RINGTONE_PRESETS: SoundPreset[] = [
  {
    id: 'memuer',
    name: 'memuer',
    arName: 'ميمور (افتراضي)',
    description: 'Crisp double-burst telephone ringtone',
    arDescription: 'نغمة رنين هاتف واضحة ومتكررة للمكالمات الواردة',
    category: 'classic',
    tag: 'Default'
  },
  {
    id: 'cyber_pulse',
    name: 'Cyber Pulse ⭐',
    arName: 'نبض السايبر النجمي',
    description: 'Pulsing futuristic synthesizer chord progression',
    arDescription: 'نغمة إلكترونية مستقبلية متناسقة عالية النقاء',
    category: 'cyber'
  },
  {
    id: 'celestial_bells',
    name: 'Celestial Melody',
    arName: 'الألحان السماوية',
    description: 'Harmonic resonant bells with celestial reverb',
    arDescription: 'أجراس هادئة ونغمات متناغمة سماوية',
    category: 'melodic'
  },
  {
    id: 'retro_classic',
    name: 'Retro Telephone',
    arName: 'هاتف كلاسيكي ريترو',
    description: 'Vintage dual-tone acoustic telephone ring',
    arDescription: 'رنين هاتف تقليدي واضح ومرتفع',
    category: 'classic'
  },
  {
    id: 'synth_wave',
    name: 'Neon Synthwave',
    arName: 'سينث نيون فايبر',
    description: 'Pumping 80s synth bass and neon lead',
    arDescription: 'إيقاع سينث ريترو حماسي متكرر',
    category: 'cyber'
  },
  {
    id: 'crystal_cascade',
    name: 'Crystal Cascade',
    arName: 'شلال الكريستال',
    description: 'Bright cascading crystal bell chimes',
    arDescription: 'رنين بلوري متدفق مبهج وواضح',
    category: 'chime'
  },
  {
    id: 'pharaonic_gold',
    name: 'Pharaonic Echo',
    arName: 'صدى الفراعنة الذهبي',
    description: 'Mystic golden harp and desert harmonic scale',
    arDescription: 'نغمة ذهبية مستوحاة من عظمة الحضارة المصرية',
    category: 'melodic'
  },
  {
    id: 'minimal_vibes',
    name: 'Discreet Pulse',
    arName: 'نبض مكتبي هادئ',
    description: 'Soft subtle harmonic pulse for quiet rooms',
    arDescription: 'نغمات خافتة مناسبة للمكتب وبيئات العمل',
    category: 'minimal'
  },
  {
    id: 'hyper_drive',
    name: 'Hyper Velocity',
    arName: 'سرعة فائقة هايبر',
    description: 'High-tech sci-fi alert frequency sweep',
    arDescription: 'تنبيه عالي التقنية وسريع',
    category: 'cyber'
  }
];

export const NOTIFICATION_PRESETS: SoundPreset[] = [
  {
    id: 'memuer',
    name: 'memuer',
    arName: 'ميمور (افتراضي)',
    description: 'Signature Memuer dual harmonic chime tone',
    arDescription: 'صوت إشعار ورسائل ميمور الأصلي الكلاسيكي',
    category: 'chime',
    tag: 'Default'
  },
  {
    id: 'crystal_pop',
    name: 'Crystal Pop ⭐',
    arName: 'فقاعة الكريستال النجمية',
    description: 'Crisp high-frequency harmonic glass pop',
    arDescription: 'صوت زجاجي نقي وخفيف للتنبيه الفوري',
    category: 'chime'
  },
  {
    id: 'subtle_bubble',
    name: 'Water Drop',
    arName: 'قطرة ماء ناعمة',
    description: 'Organic gentle water droplet acoustic tone',
    arDescription: 'صوت قطرة ماء طبيعية هادئة ومريحة',
    category: 'minimal'
  },
  {
    id: 'glass_ping',
    name: 'High Glass Ping',
    arName: 'رنين زجاجي ساطع',
    description: 'High-pitch bell ping with long subtle tail',
    arDescription: 'رنين فائق الوضوح للتنبيهات المهمة',
    category: 'chime'
  },
  {
    id: 'laser_blip',
    name: 'Laser Spark',
    arName: 'شرارة ليزر سايبر',
    description: 'Futuristic sci-fi terminal blip',
    arDescription: 'إشعار إلكتروني سريع وحديث',
    category: 'cyber'
  },
  {
    id: 'warm_marimba',
    name: 'Warm Marimba',
    arName: 'ماريمبا خشبية دافئة',
    description: 'Gentle acoustic wooden marimba strike',
    arDescription: 'نقرة ماريمبا خشبية طبيعية وممتعة',
    category: 'melodic'
  },
  {
    id: 'arcade_spark',
    name: 'Arcade Spark',
    arName: 'شعلة الآركيد المرحة',
    description: 'Cheerful energetic retro coin chime',
    arDescription: 'صوت مرح ومبهج للمحادثات',
    category: 'cyber'
  },
  {
    id: 'zen_singing_bowl',
    name: 'Zen Bell 528Hz',
    arName: 'جرس زن متناغم',
    description: '528Hz harmonic singing bell resonant tone',
    arDescription: 'رنين تأملي مريح للأعصاب وعالي النقاء',
    category: 'minimal'
  },
  {
    id: 'echo_tap',
    name: 'Studio Tap',
    arName: 'نقرة استوديو احترافية',
    description: 'Modern tactile acoustic tap click',
    arDescription: 'نقرة استوديو دقيقة وبسيطة',
    category: 'minimal'
  }
];

// Singleton AudioContext with safe lazy unlock
let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// Ensure AudioContext is unlocked on first user interaction anywhere in the window
export function initAudioUnlock() {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Play a zero-length silent audio element to unlock iOS/Safari HTML5 audio
      const silent = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAP//');
      silent.volume = 0.01;
      silent.play().catch(() => {});
    } catch (_) {}
    window.removeEventListener('click', unlock);
    window.removeEventListener('touchstart', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('click', unlock, { once: true });
  window.addEventListener('touchstart', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

// -------------------------------------------------------------
// Live Web Audio Synthesizer Engine (Zero-Latency, 100% Reliable)
// -------------------------------------------------------------

function synthTone(
  ctx: AudioContext, 
  type: OscillatorType, 
  freq: number, 
  start: number, 
  duration: number, 
  gainMax: number, 
  freqEnd?: number
) {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(10, freq), start);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, gainMax), start + Math.min(0.02, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  } catch (_) {}
}

// Synthesize a notification preset
export function playNotificationPreset(presetId: string, volume = 0.7) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.max(0.05, Math.min(1, volume)) * 0.8;

  switch (presetId) {
    case 'memuer':
    case 'default':
      // Signature dual harmonic chime
      synthTone(ctx, 'sine', 880, now, 0.22, v);
      synthTone(ctx, 'sine', 1760, now + 0.02, 0.22, v * 0.6);
      synthTone(ctx, 'sine', 1318.51, now + 0.09, 0.35, v * 0.95);
      synthTone(ctx, 'sine', 2637.02, now + 0.11, 0.28, v * 0.5);
      break;

    case 'subtle_bubble': // Water Drop
      synthTone(ctx, 'sine', 1100, now, 0.14, v, 550);
      synthTone(ctx, 'sine', 1650, now + 0.02, 0.12, v * 0.4, 880);
      break;

    case 'glass_ping': // High Glass Ping
      synthTone(ctx, 'sine', 2200, now, 0.40, v);
      synthTone(ctx, 'sine', 4400, now, 0.28, v * 0.3);
      synthTone(ctx, 'triangle', 1100, now, 0.18, v * 0.25);
      break;

    case 'laser_blip': // Laser Spark
      synthTone(ctx, 'sawtooth', 1800, now, 0.12, v * 0.6, 220);
      synthTone(ctx, 'sine', 900, now + 0.02, 0.09, v * 0.5, 300);
      break;

    case 'warm_marimba': // Warm Marimba
      synthTone(ctx, 'sine', 523.25, now, 0.22, v); // C5
      synthTone(ctx, 'sine', 1569.75, now, 0.08, v * 0.25);
      synthTone(ctx, 'sine', 659.25, now + 0.08, 0.22, v * 0.9); // E5
      synthTone(ctx, 'sine', 783.99, now + 0.16, 0.30, v * 1.0); // G5
      break;

    case 'arcade_spark': // Arcade Spark
      synthTone(ctx, 'square', 659.25, now, 0.06, v * 0.35); // E5
      synthTone(ctx, 'square', 830.61, now + 0.06, 0.06, v * 0.35); // G#5
      synthTone(ctx, 'square', 987.77, now + 0.12, 0.06, v * 0.35); // B5
      synthTone(ctx, 'square', 1318.51, now + 0.18, 0.15, v * 0.45); // E6
      break;

    case 'zen_singing_bowl': // Zen Bell 528Hz
      synthTone(ctx, 'sine', 528, now, 1.2, v);
      synthTone(ctx, 'sine', 1056, now, 0.8, v * 0.35);
      synthTone(ctx, 'sine', 1584, now, 0.5, v * 0.15);
      break;

    case 'echo_tap': // Studio Tap
      synthTone(ctx, 'triangle', 450, now, 0.05, v * 0.9, 100);
      synthTone(ctx, 'sine', 1200, now, 0.03, v * 0.5, 300);
      break;

    case 'crystal_pop': // Crystal Pop
    default:
      synthTone(ctx, 'sine', 1046.50, now, 0.18, v);
      synthTone(ctx, 'sine', 2093.00, now + 0.03, 0.22, v * 0.85);
      synthTone(ctx, 'sine', 3135.96, now + 0.06, 0.25, v * 0.6);
      break;
  }
}

function synthTelephoneRingBurst(
  ctx: AudioContext,
  start: number,
  duration: number,
  gainMax: number
) {
  try {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, gainMax), start + 0.025);
    masterGain.gain.setValueAtTime(Math.max(0.0001, gainMax), start + Math.max(0.03, duration - 0.04));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    masterGain.connect(ctx.destination);

    // 20Hz electromechanical ring flutter
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(0.65, start);
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(22, start);
    lfoDepth.gain.setValueAtTime(0.35, start);
    lfo.connect(lfoDepth);
    lfoDepth.connect(modGain.gain);
    modGain.connect(masterGain);

    const freqs = [
      { type: 'sine' as OscillatorType, freq: 440, weight: 0.42 },
      { type: 'sine' as OscillatorType, freq: 480, weight: 0.42 },
      { type: 'sine' as OscillatorType, freq: 940, weight: 0.16 },
      { type: 'triangle' as OscillatorType, freq: 1410, weight: 0.09 },
    ];

    freqs.forEach(({ type, freq, weight }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(weight, start);
      osc.connect(g);
      g.connect(modGain);
      osc.start(start);
      osc.stop(start + duration + 0.04);
    });

    lfo.start(start);
    lfo.stop(start + duration + 0.04);
  } catch (_) {}
}

// Synthesize a single iteration of a ringtone pattern
export function playRingtoneIteration(presetId: string, volume = 0.8) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.max(0.05, Math.min(1, volume)) * 0.8;

  switch (presetId) {
    case 'memuer':
    case 'default':
      // Crisp double-burst telephone ring cadence: ring-ring ... pause ... ring-ring
      synthTelephoneRingBurst(ctx, now, 0.40, v * 0.9);
      synthTelephoneRingBurst(ctx, now + 0.56, 0.40, v * 0.9);
      break;

    case 'celestial_bells': // Celestial Melody
      [587.33, 739.99, 880.00, 1174.66, 880.00, 1046.50].forEach((freq, i) => {
        synthTone(ctx, 'sine', freq, now + i * 0.22, 0.6, v * 0.8);
        synthTone(ctx, 'sine', freq * 2, now + i * 0.22, 0.3, v * 0.3);
      });
      break;

    case 'retro_classic': // Retro Telephone
      for (let burst = 0; burst < 2; burst++) {
        const offset = burst * 0.6;
        for (let ring = 0; ring < 8; ring++) {
          const t = now + offset + ring * 0.05;
          synthTone(ctx, 'sine', 440, t, 0.035, v * 0.7);
          synthTone(ctx, 'sine', 480, t, 0.035, v * 0.7);
        }
      }
      break;

    case 'synth_wave': // Neon Synthwave
      [220, 220, 277.18, 329.63, 440, 329.63, 440, 554.37].forEach((freq, i) => {
        synthTone(ctx, 'sawtooth', freq, now + i * 0.18, 0.14, v * 0.4);
        synthTone(ctx, 'sine', freq / 2, now + i * 0.18, 0.16, v * 0.45);
      });
      break;

    case 'crystal_cascade': // Crystal Cascade
      [783.99, 987.77, 1174.66, 1567.98, 1174.66, 1318.51, 1567.98, 1975.53].forEach((freq, i) => {
        synthTone(ctx, 'sine', freq, now + i * 0.15, 0.35, v * 0.7);
        synthTone(ctx, 'triangle', freq * 1.5, now + i * 0.15, 0.2, v * 0.25);
      });
      break;

    case 'pharaonic_gold': // Pharaonic Echo
      [392.00, 415.30, 493.88, 523.25, 587.33, 622.25, 783.99].forEach((freq, i) => {
        synthTone(ctx, 'sine', freq, now + i * 0.24, 0.7, v * 0.85);
        synthTone(ctx, 'triangle', freq * 2, now + i * 0.24, 0.4, v * 0.3);
      });
      break;

    case 'minimal_vibes': // Discreet Pulse
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        synthTone(ctx, 'sine', freq, now + i * 0.3, 0.4, v * 0.6);
      });
      break;

    case 'hyper_drive': // Hyper Velocity
      [600, 900, 1200, 1600, 2000, 2400].forEach((freq, i) => {
        synthTone(ctx, 'sawtooth', freq, now + i * 0.12, 0.1, v * 0.35, freq * 1.3);
      });
      break;

    case 'cyber_pulse': // Cyber Pulse
    default:
      [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50, 1318.51].forEach((freq, i) => {
        synthTone(ctx, 'sine', freq, now + i * 0.18, 0.3, v * 0.8);
        synthTone(ctx, 'sawtooth', freq / 2, now + i * 0.18, 0.15, v * 0.25);
      });
      break;
  }
}

export function getRingtonePeriod(presetId: string): number {
  switch (presetId) {
    case 'retro_classic': return 2800;
    case 'pharaonic_gold': return 2600;
    case 'celestial_bells': return 2400;
    case 'synth_wave': return 2400;
    case 'memuer':
    case 'default': return 2700;
    case 'crystal_cascade': return 2200;
    case 'minimal_vibes': return 2200;
    case 'hyper_drive': return 2000;
    case 'cyber_pulse':
    default: return 2200;
  }
}

// -------------------------------------------------------------
// Ringtone Active Loop Controller
// -------------------------------------------------------------

let activeRingtoneInterval: any = null;
let activeAudioElement: HTMLAudioElement | null = null;

export function startRingtoneLoop(preferences?: any): () => void {
  stopRingtoneLoop();

  const isSoundEnabled = preferences?.soundEffectsEnabled !== false;
  if (!isSoundEnabled) return () => {};

  const volume = preferences?.ringtoneVolume !== undefined ? preferences.ringtoneVolume : 0.8;
  const customRingtone = preferences?.customRingtone;
  const presetId = preferences?.ringtone || 'memuer';

  // If user uploaded a custom audio track
  if (customRingtone && (customRingtone.startsWith('data:audio') || customRingtone.startsWith('blob:') || customRingtone.startsWith('http'))) {
    try {
      activeAudioElement = new Audio(customRingtone);
      activeAudioElement.loop = true;
      activeAudioElement.volume = Math.max(0.05, Math.min(1, volume));
      activeAudioElement.play().catch(() => {
        // Fallback to synthesizer of chosen preset
        playRingtoneIteration(presetId, volume);
        const period = getRingtonePeriod(presetId);
        activeRingtoneInterval = setInterval(() => {
          playRingtoneIteration(presetId, volume);
        }, period);
      });
    } catch (_) {
      playRingtoneIteration(presetId, volume);
      const period = getRingtonePeriod(presetId);
      activeRingtoneInterval = setInterval(() => {
        playRingtoneIteration(presetId, volume);
      }, period);
    }
  } else {
    // Play user chosen preset immediately and loop
    playRingtoneIteration(presetId, volume);
    const period = getRingtonePeriod(presetId);
    activeRingtoneInterval = setInterval(() => {
      playRingtoneIteration(presetId, volume);
    }, period);
  }

  return stopRingtoneLoop;
}

export function stopRingtoneLoop() {
  if (activeRingtoneInterval) {
    clearInterval(activeRingtoneInterval);
    activeRingtoneInterval = null;
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch (_) {}
    activeAudioElement = null;
  }
}

// Aliases for compatibility
export const startIncomingRingtone = startRingtoneLoop;
export const stopIncomingRingtone = stopRingtoneLoop;

// -------------------------------------------------------------
// Modern Outgoing Calling Ringback (Dialing Peer)
// -------------------------------------------------------------

function synthModernTelephoneRingbackPulse(
  ctx: AudioContext,
  start: number,
  duration: number,
  gainMax: number
) {
  try {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.exponentialRampToValueAtTime(Math.max(0.0005, gainMax), start + 0.035);
    masterGain.gain.setValueAtTime(Math.max(0.0005, gainMax), start + Math.max(0.05, duration - 0.11));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    masterGain.connect(ctx.destination);

    // Subtle crisp telephone cadence flutter (18Hz) so it feels unmistakably like a modern phone ring
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(0.84, start);
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(18, start);
    lfoDepth.gain.setValueAtTime(0.16, start);
    lfo.connect(lfoDepth);
    lfoDepth.connect(modGain.gain);
    modGain.connect(masterGain);

    // Warm modern telecom dual-tone (440 + 480 Hz) blended with clean glassy fifth/octave shimmer
    const layers: Array<{ type: OscillatorType; freq: number; weight: number }> = [
      { type: 'sine', freq: 440, weight: 0.44 },
      { type: 'sine', freq: 480, weight: 0.44 },
      { type: 'triangle', freq: 880, weight: 0.13 },
      { type: 'sine', freq: 1318.51, weight: 0.07 },
    ];

    layers.forEach(({ type, freq, weight }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(weight, start);
      osc.connect(g);
      g.connect(modGain);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    });

    lfo.start(start);
    lfo.stop(start + duration + 0.05);
  } catch (_) {}
}

export function playOutgoingRingbackIteration(volume = 0.72) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const v = Math.max(0.05, Math.min(1, volume)) * 0.42;

  // Modern double-pulse telephone ringback: crisp short ring -> smooth breath -> warm resonant tail
  synthModernTelephoneRingbackPulse(ctx, now, 0.36, v * 0.92);
  synthModernTelephoneRingbackPulse(ctx, now + 0.48, 0.72, v);
}

let activeOutgoingRingbackInterval: any = null;

export function startOutgoingRingbackLoop(preferences?: any): () => void {
  stopOutgoingRingbackLoop();

  const isSoundEnabled = preferences?.soundEffectsEnabled !== false;
  if (!isSoundEnabled) return () => {};

  const volume = preferences?.ringtoneVolume !== undefined ? preferences.ringtoneVolume : 0.75;
  playOutgoingRingbackIteration(volume);
  activeOutgoingRingbackInterval = setInterval(() => {
    playOutgoingRingbackIteration(volume);
  }, 2900);

  return stopOutgoingRingbackLoop;
}

export function stopOutgoingRingbackLoop() {
  if (activeOutgoingRingbackInterval) {
    clearInterval(activeOutgoingRingbackInterval);
    activeOutgoingRingbackInterval = null;
  }
}

export async function suspendCallRingAudioContext() {
  if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
    try {
      await sharedAudioCtx.suspend();
    } catch (_) {}
  }
}

// -------------------------------------------------------------
// Notification Audio Player
// -------------------------------------------------------------

export function playAppNotification(preferences?: any) {
  const isSoundEnabled = preferences?.soundEffectsEnabled !== false;
  if (!isSoundEnabled) return;

  const volume = preferences?.soundVolume !== undefined ? preferences.soundVolume : 0.7;
  const customSound = preferences?.customNotificationSound;
  const presetId = preferences?.notificationSound || 'memuer';

  if (customSound && (customSound.startsWith('data:audio') || customSound.startsWith('blob:') || customSound.startsWith('http'))) {
    try {
      const audio = new Audio(customSound);
      audio.volume = Math.max(0.05, Math.min(1, volume));
      audio.play().catch(() => {
        playNotificationPreset(presetId, volume);
      });
    } catch (_) {
      playNotificationPreset(presetId, volume);
    }
  } else {
    playNotificationPreset(presetId, volume);
  }
}

// Helper to get active ringtone ID or custom
export function getActiveRingtoneUrl(preferences?: any): string {
  if (preferences?.customRingtone) {
    return preferences.customRingtone;
  }
  return preferences?.ringtone || 'memuer';
}

// Helper to get active notification ID or custom
export function getActiveNotificationUrl(preferences?: any): string {
  if (preferences?.customNotificationSound) {
    return preferences.customNotificationSound;
  }
  return preferences?.notificationSound || 'memuer';
}

// Preview player for Settings UI
export function previewSound(soundId: string, isRingtone = false, customDataUrl?: string, volume = 0.7): HTMLAudioElement | null {
  if (customDataUrl && (customDataUrl.startsWith('data:audio') || customDataUrl.startsWith('blob:') || customDataUrl.startsWith('http'))) {
    try {
      const audio = new Audio(customDataUrl);
      audio.volume = Math.max(0.05, Math.min(1, volume));
      audio.loop = isRingtone;
      audio.play().catch(() => {
        if (isRingtone) playRingtoneIteration(soundId, volume);
        else playNotificationPreset(soundId, volume);
      });
      return audio;
    } catch (_) {}
  }

  if (isRingtone) {
    playRingtoneIteration(soundId, volume);
  } else {
    playNotificationPreset(soundId, volume);
  }
  return null;
}

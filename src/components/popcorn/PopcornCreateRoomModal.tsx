import React, { useState } from 'react';
import { 
  X, Upload, Tv, Link as LinkIcon, Film, Users, ShieldCheck, 
  Sparkles, Check, CheckCircle2, Lock, Globe, AlertCircle, Play,
  RefreshCw, Copy, Key
} from 'lucide-react';
import { PopcornLogo } from '../PopcornLogo';
import { uploadPopcornMovie } from '../../lib/supabase';
import { UserProfile, PopcornVideoSource } from '../../types';
import { extractYouTubeId, getYouTubeThumbnail, POPULAR_YOUTUBE_PRESETS } from '../../lib/youtube';

interface PopcornCreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  contacts: UserProfile[];
  onCreateRoom: (roomData: {
    name: string;
    isPrivate: boolean;
    roomCode?: string;
    allowedParticipants: string[];
    videoSource: PopcornVideoSource;
    hangoutMode: boolean;
  }) => Promise<void>;
  isAr?: boolean;
}

export function PopcornCreateRoomModal({
  isOpen,
  onClose,
  currentUser,
  contacts,
  onCreateRoom,
  isAr = false
}: PopcornCreateRoomModalProps) {
  const [roomName, setRoomName] = useState('');
  const [sourceType, setSourceType] = useState<'youtube' | 'upload' | 'screenshare' | 'url' | 'demo'>('youtube');
  const [videoUrl, setVideoUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [roomCode, setRoomCode] = useState(() => Math.floor(10000 + Math.random() * 90000).toString());
  const [codeCopied, setCodeCopied] = useState(false);
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);
  const [hangoutMode, setHangoutMode] = useState(true);
  const [contactSearch, setContactSearch] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  // Toggle participant selection
  const toggleParticipant = (uid: string) => {
    setSelectedParticipantIds(prev => 
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!roomName) {
        // Auto-generate clean title from file name
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_.-]/g, ' ');
        setRoomName(cleanName.slice(0, 40));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const finalName = roomName.trim() || (isAr ? `سينما ${currentUser.displayName}` : `${currentUser.displayName}'s Watch Party`);

    setIsSubmitting(true);

    try {
      let finalSource: PopcornVideoSource;

      if (sourceType === 'youtube') {
        const ytId = extractYouTubeId(videoUrl);
        if (!ytId) {
          setErrorMessage(isAr ? 'يرجى إدخال رابط يوتيوب صالح (مثال: https://www.youtube.com/watch?v=...)' : 'Please enter a valid YouTube video link or ID');
          setIsSubmitting(false);
          return;
        }
        finalSource = {
          type: 'youtube',
          url: `https://www.youtube.com/watch?v=${ytId}`,
          youtubeId: ytId,
          title: finalName
        };
      } else if (sourceType === 'upload') {
        if (!selectedFile) {
          setErrorMessage(isAr ? 'يرجى اختيار ملف فيديو للرفع' : 'Please select a movie file to upload');
          setIsSubmitting(false);
          return;
        }

        setIsUploading(true);
        const uploadResult = await uploadPopcornMovie(selectedFile, (pct) => {
          setUploadProgress(pct);
        });
        setIsUploading(false);

        finalSource = {
          type: 'upload',
          url: uploadResult.url,
          title: uploadResult.filename,
          filename: uploadResult.filename,
          size: uploadResult.size,
          mimeType: uploadResult.mimeType
        };
      } else if (sourceType === 'screenshare') {
        finalSource = {
          type: 'screenshare',
          title: isAr ? 'مشاركة شاشة حية (Netflix / Streaming)' : 'Live Screen Share (Netflix / Stream)'
        };
      } else if (sourceType === 'url') {
        if (!videoUrl.trim()) {
          setErrorMessage(isAr ? 'يرجى إدخال رابط الفيديو' : 'Please enter a valid video streaming URL');
          setIsSubmitting(false);
          return;
        }
        const detectedYtId = extractYouTubeId(videoUrl);
        if (detectedYtId) {
          finalSource = {
            type: 'youtube',
            url: `https://www.youtube.com/watch?v=${detectedYtId}`,
            youtubeId: detectedYtId,
            title: finalName
          };
        } else {
          finalSource = {
            type: 'url',
            url: videoUrl.trim(),
            title: finalName
          };
        }
      } else {
        // Demo High Quality Trailer / Film
        finalSource = {
          type: 'url',
          url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          title: 'Big Buck Bunny (Cinema 4K Showcase)'
        };
      }

      if (isPrivate) {
        if (!roomCode || roomCode.length !== 5 || !/^\d{5}$/.test(roomCode)) {
          setErrorMessage(isAr ? 'رمز الغرفة يجب أن يتكون من 5 أرقام فقط (أرقام فقط)' : 'The room code must be exactly 5 numeric digits (numbers only)');
          setIsSubmitting(false);
          return;
        }
      }

      await onCreateRoom({
        name: finalName,
        isPrivate,
        roomCode: isPrivate ? roomCode : undefined,
        allowedParticipants: isPrivate ? selectedParticipantIds : [],
        videoSource: finalSource,
        hangoutMode
      });

      onClose();
    } catch (err: any) {
      console.error('Error creating Popcorn room:', err);
      setErrorMessage(err.message || (isAr ? 'فشل إنشاء الغرفة' : 'Failed to create room'));
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  const filteredContacts = (contacts || [])
    .filter((c): c is UserProfile => Boolean(c && typeof c === 'object' && c.uid))
    .filter(c => {
      const name = (c.displayName || '').toLowerCase();
      const email = (c.email || '').toLowerCase();
      const search = contactSearch.toLowerCase();
      return name.includes(search) || email.includes(search);
    });

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-xl flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto custom-scrollbar select-none">
      <div className="w-full max-w-xl bg-gradient-to-b from-[#180a29] to-[#0c0414] border border-amber-500/30 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_0_60px_rgba(147,51,234,0.35)] text-white relative overflow-hidden animate-scale-up max-h-[94vh] flex flex-col">
        {/* Top ambient gold glow */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-purple-600 via-amber-400 to-yellow-500" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <PopcornLogo size={32} variant="image" />
            <div>
              <h3 className="text-sm sm:text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500">
                {isAr ? 'إنشاء غرفة سينما Popcorn' : 'Create Popcorn Movie Room'}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-zinc-400 truncate max-w-[220px] sm:max-w-none">
                {isAr ? 'شارك فيلمك مع الأصدقاء بمزامنة فورية وشات حي' : 'Share your movie in perfect real-time sync with chosen friends'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-3 p-2.5 sm:p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4 mt-3 overflow-y-auto custom-scrollbar flex-1 pr-0.5">
          {/* Room Name Input */}
          <div>
            <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
              {isAr ? 'اسم غرفة الفيلم' : 'Movie Room Name'}
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder={isAr ? 'مثال: سهرة فيلم الخيال العلمي...' : 'e.g., Friday Sci-Fi Marathon...'}
              className="w-full px-3.5 py-2 sm:py-2.5 rounded-xl bg-white/5 border border-purple-500/30 focus:border-amber-400 focus:ring-1 focus:ring-amber-400 text-white placeholder-zinc-500 text-xs sm:text-sm outline-none transition-all"
            />
          </div>

          {/* Video Source Tabs */}
          <div>
            <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
              {isAr ? 'مصدر الفيلم أو البث' : 'Movie Source / Media Input'}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setSourceType('youtube')}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  sourceType === 'youtube'
                    ? 'bg-gradient-to-b from-rose-950/80 to-amber-950/50 border-rose-500 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                }`}
              >
                <div className="w-4 h-4 rounded bg-rose-600 flex items-center justify-center text-white font-black text-[8px] shadow-sm">
                  ▶
                </div>
                <span className="text-[10px] sm:text-[11px] font-bold">YouTube</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('upload')}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  sourceType === 'upload'
                    ? 'bg-gradient-to-b from-purple-800/60 to-amber-950/40 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                }`}
              >
                <Upload className="w-4 h-4 text-amber-400" />
                <span className="text-[10px] sm:text-[11px] font-bold">{isAr ? 'رفع فيلم' : 'Upload'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('screenshare')}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  sourceType === 'screenshare'
                    ? 'bg-gradient-to-b from-purple-800/60 to-amber-950/40 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                }`}
              >
                <Tv className="w-4 h-4 text-purple-400" />
                <span className="text-[10px] sm:text-[11px] font-bold">{isAr ? 'شاشة حية' : 'Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('url')}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                  sourceType === 'url'
                    ? 'bg-gradient-to-b from-purple-800/60 to-amber-950/40 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                }`}
              >
                <LinkIcon className="w-4 h-4 text-cyan-400" />
                <span className="text-[10px] sm:text-[11px] font-bold">{isAr ? 'رابط مباشر' : 'Video URL'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSourceType('demo')}
                className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 col-span-2 sm:col-span-1 ${
                  sourceType === 'demo'
                    ? 'bg-gradient-to-b from-purple-800/60 to-amber-950/40 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
                }`}
              >
                <Film className="w-4 h-4 text-yellow-400" />
                <span className="text-[10px] sm:text-[11px] font-bold">{isAr ? 'عرض تجريبي' : 'Demo Reel'}</span>
              </button>
            </div>
          </div>

          {/* Conditional Media Input Panel */}
          {sourceType === 'youtube' && (
            <div className="p-4 rounded-2xl bg-gradient-to-b from-rose-950/30 to-black/40 border border-rose-500/30 space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-rose-300 mb-1.5">
                  {isAr ? 'رابط فيديو يوتيوب أو معرف المقطع' : 'YouTube Video URL or ID'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-rose-500/30 focus:border-rose-400 focus:ring-1 focus:ring-rose-400 text-white placeholder-zinc-500 text-xs outline-none transition-all"
                  />
                  {extractYouTubeId(videoUrl) && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      {isAr ? 'تم التعرف' : 'Valid'}
                    </span>
                  )}
                </div>
              </div>

              {/* YouTube Live Thumbnail Preview if detected */}
              {extractYouTubeId(videoUrl) && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/60 border border-white/10">
                  <img
                    src={getYouTubeThumbnail(extractYouTubeId(videoUrl)!)}
                    alt="YouTube Preview"
                    className="w-24 h-14 rounded-lg object-cover border border-white/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {roomName || 'YouTube Synchronized Video'}
                    </p>
                    <p className="text-[10px] text-zinc-400 font-mono">
                      ID: {extractYouTubeId(videoUrl)}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[9px] text-rose-400 font-bold mt-1">
                      <span>●</span> {isAr ? 'جاهز للمشاهدة الجماعية المتزامنة' : 'Ready for synchronized watch party'}
                    </span>
                  </div>
                </div>
              )}

              {/* Popular Watch Party Presets */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {isAr ? 'أو اختر مقطعاً جاهزاً لسهرة اليوم:' : 'Or pick a popular watch party trailer:'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                  {POPULAR_YOUTUBE_PRESETS.map((preset) => {
                    const isSelected = extractYouTubeId(videoUrl) === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setVideoUrl(`https://www.youtube.com/watch?v=${preset.id}`);
                          if (!roomName) setRoomName(preset.title.slice(0, 35));
                        }}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          isSelected
                            ? 'bg-rose-900/40 border-rose-400 text-white shadow-md'
                            : 'bg-white/5 border-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        <img
                          src={getYouTubeThumbnail(preset.id)}
                          alt={preset.title}
                          className="w-10 h-7 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold truncate leading-tight">{preset.title}</p>
                          <p className="text-[9px] text-zinc-400">{preset.category}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Conditional Media Input Panel */}
          {sourceType === 'upload' && (
            <div className="p-4 rounded-2xl bg-white/5 border border-dashed border-amber-500/40 text-center space-y-2">
              <input
                type="file"
                id="movie-file-input"
                accept="video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <label 
                htmlFor="movie-file-input"
                className="cursor-pointer flex flex-col items-center justify-center p-3 hover:bg-white/5 rounded-xl transition-colors"
              >
                <Upload className="w-8 h-8 text-amber-400 mb-1.5" />
                <p className="text-xs font-bold text-white">
                  {selectedFile ? selectedFile.name : (isAr ? 'انقر لاختيار ملف فيلم من جهازك' : 'Click to select movie file from your storage')}
                </p>
                <p className="text-[10px] text-zinc-400 mt-1">
                  {selectedFile 
                    ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • جاهز للرفع على Supabase` 
                    : 'Supports MP4, WebM, MKV, MOV (Supabase Cloud Storage)'}
                </p>
              </label>

              {isUploading && (
                <div className="space-y-1 pt-2">
                  <div className="flex justify-between text-[11px] text-amber-300 font-bold">
                    <span>{isAr ? 'جاري الرفع على Supabase...' : 'Uploading to Supabase Storage...'}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {sourceType === 'screenshare' && (
            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 text-xs text-zinc-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <Tv className="w-4 h-4 text-purple-400" />
                <span>{isAr ? 'مشاركة شاشة التلفزيون أو منصات البث' : 'Streaming Service Screen Sharing'}</span>
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-400">
                {isAr 
                  ? 'ستتمكن من بث شاشتك وصوت النظام مباشرة للمتواجدين في الغرفة بجودة عالية لمشاهدة نتفلكس، يوتيوب، أو أي موقع تفتحه.' 
                  : 'You will be prompted to select a window or tab (e.g. Netflix, YouTube, Prime Video) with system audio so your friends can watch along in real-time.'}
              </p>
            </div>
          )}

          {sourceType === 'url' && (
            <div>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://example.com/movie.mp4"
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-purple-500/30 focus:border-amber-400 text-white placeholder-zinc-500 text-xs outline-none"
              />
            </div>
          )}

          {sourceType === 'demo' && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{isAr ? 'سيتم تحميل مقطع تجريبي سينمائي بجودة فائقة لتجربة المزامنة الفورية مباشرة.' : 'A high-definition sample movie reel will be loaded for instant testing.'}</span>
            </div>
          )}

          {/* Private Room (5-Digit Code & Host Only Share) */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  isPrivate ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' : 'bg-white/5 text-zinc-400 border border-white/10'
                }`}>
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-300">
                      {isAr ? 'غرفة خاصة برمز سري (5 أرقام)' : 'Private Room (5-Digit Code)'}
                    </span>
                    {isPrivate && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[9px] font-mono font-bold text-amber-300">
                        {isAr ? 'مخفية عن الردهة' : 'Hidden from Lobby'}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {isPrivate 
                      ? (isAr ? 'الغرفة لن تظهر في الغرف العامة، والمضيف فقط يمكنه مشاركتها بالرمز' : 'Hidden from live rooms. Only the host can share with 5-digit code') 
                      : (isAr ? 'غرفة عامة تظهر في ردهة السينما للجميع' : 'Public room available in live cinema lobby')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !isPrivate;
                  setIsPrivate(next);
                  if (next && (!roomCode || roomCode.length !== 5)) {
                    setRoomCode(Math.floor(10000 + Math.random() * 90000).toString());
                  }
                }}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                  isPrivate ? 'bg-amber-500' : 'bg-white/20'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                  isPrivate ? 'translate-x-6' : 'translate-x-0.5'
                }`} />
              </button>
            </div>

            {/* 5-Digit Code Generator & Display if Private */}
            {isPrivate && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-900/20 to-amber-500/10 border-2 border-amber-400/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isAr ? 'رمز الدخول (5 أرقام فقط):' : 'Room Access Code (5 Numbers Only):'}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const newCode = Math.floor(10000 + Math.random() * 90000).toString();
                        setRoomCode(newCode);
                      }}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white transition-colors cursor-pointer text-[10px] font-bold flex items-center gap-1"
                      title={isAr ? 'توليد رمز جديد' : 'Generate new code'}
                    >
                      <RefreshCw className="w-3 h-3 text-amber-400" />
                      <span>{isAr ? 'تغيير' : 'Randomize'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(roomCode);
                        setCodeCopied(true);
                        setTimeout(() => setCodeCopied(false), 2000);
                      }}
                      className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 transition-colors cursor-pointer text-[10px] font-bold flex items-center gap-1 border border-amber-400/30"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{codeCopied ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'نسخ' : 'Copy')}</span>
                    </button>
                  </div>
                </div>

                {/* 5 Distinct Number Boxes */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-1">
                  {roomCode.padEnd(5, '0').slice(0, 5).split('').map((digit, idx) => (
                    <div 
                      key={idx}
                      className="w-8 h-10 sm:w-10 sm:h-12 rounded-lg sm:rounded-xl bg-zinc-950 border-2 border-yellow-400/70 text-yellow-300 font-mono text-xl sm:text-2xl font-black flex items-center justify-center shadow-[0_0_12px_rgba(250,204,21,0.3)] select-all"
                    >
                      {digit}
                    </div>
                  ))}
                </div>

                {/* Direct Number Input */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-zinc-400 shrink-0">
                    {isAr ? 'تعديل الرمز يدوياً:' : 'Manual Code:'}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={5}
                    value={roomCode}
                    onChange={(e) => {
                      const numericOnly = e.target.value.replace(/\D/g, '').slice(0, 5);
                      setRoomCode(numericOnly);
                    }}
                    placeholder="12345"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-black/60 border border-amber-400/30 text-amber-300 font-mono font-bold text-center tracking-widest text-xs outline-none focus:border-amber-400"
                  />
                </div>

                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  {isAr 
                    ? '• لن تظهر هذه الغرفة في ردهة الغرف المباشرة. أنت فقط من تستطيع مشاركة هذا الرمز أو الرابط.' 
                    : '• This room will NOT appear in the live rooms lobby. Only you as host can share this code or link.'}
                </p>
              </div>
            )}

            {/* Optional Contact Picker */}
            {isPrivate && (
              <div className="space-y-2 mt-2 pt-2 border-t border-white/5">
                <span className="text-[11px] font-bold text-zinc-400">
                  {isAr ? 'أو اختر أصدقاء من جهات الاتصال للدعوة المباشرة:' : 'Or pick friends from contacts to invite directly:'}
                </span>
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder={isAr ? 'بحث في جهات الاتصال...' : 'Search contacts to invite...'}
                  className="w-full px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-zinc-500 outline-none"
                />

                <div className="max-h-32 overflow-y-auto custom-scrollbar space-y-1.5 pr-1">
                  {filteredContacts.map(contact => {
                    if (!contact) return null;
                    const isSelected = selectedParticipantIds.includes(contact.uid);
                    const contactName = contact.displayName || 'Friend';
                    return (
                      <div
                        key={contact.uid}
                        onClick={() => toggleParticipant(contact.uid)}
                        className={`flex items-center justify-between p-2 rounded-xl border transition-all cursor-pointer ${
                          isSelected 
                            ? 'bg-purple-950/60 border-amber-400 text-white shadow-xs' 
                            : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <img 
                            src={contact.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.uid}`} 
                            alt={contactName} 
                            className="w-6 h-6 rounded-full object-cover border border-white/10"
                          />
                          <span className="text-xs font-bold text-white">{contactName}</span>
                        </div>
                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center ${
                          isSelected ? 'bg-amber-500 border-amber-400 text-black' : 'border-white/30'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>
                    );
                  })}
                  {filteredContacts.length === 0 && (
                    <p className="text-center text-[10px] text-zinc-500 py-2">
                      {isAr ? 'لا توجد جهات اتصال مطابقة' : 'No matching contacts found'}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Movie Hangout Mode Toggle */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-purple-500/20">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <div>
                <p className="text-xs font-bold text-white">{isAr ? 'وضع الجلسة السينمائية (Hangout Mode)' : 'Movie Hangout Mode'}</p>
                <p className="text-[10px] text-zinc-400">{isAr ? 'إضاءة المسرح المحيطية وتفاعل الوجوه' : 'Ambient theater illumination and live participant presence'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHangoutMode(!hangoutMode)}
              className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                hangoutMode ? 'bg-amber-500' : 'bg-white/20'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white transition-transform transform ${
                hangoutMode ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-amber-500 to-yellow-500 hover:opacity-95 text-black font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/25 active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              {isSubmitting ? (
                <span>{isAr ? 'جاري التجهيز...' : 'Preparing Room...'}</span>
              ) : (
                <>
                  <PopcornLogo size={18} variant="vector" showGlow={false} />
                  <span>{isAr ? 'بدء السينما الآن' : 'Launch Popcorn Room'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

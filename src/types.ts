export type BannerLookStyle = 'cinematic' | 'frost' | 'aurora' | 'vivid';
export type BannerOverlayStrength = 'light' | 'balanced' | 'deep';
export type BannerBorderAccent = 'gold' | 'ice' | 'minimal' | 'none';

export interface BannerCustomization {
  look?: BannerLookStyle;
  dim?: BannerOverlayStrength;
  accent?: BannerBorderAccent;
  nameColor?: string;
  focusY?: number;
  showBadge?: boolean;
  showInChats?: boolean;
  showInProfile?: boolean;
  showInHeader?: boolean;
  showInCalls?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  bannerURL?: string;
  status?: string;
  publicKey?: string;
  isOnline?: boolean;
  lastSeen?: string;
  isAdmin?: boolean;
  role?: string;
  email?: string;
  currentPeerId?: string | null;
  preferences?: {
    theme?: string;
    themeMode?: 'dark' | 'light';
    stopAllAnimations?: boolean;
    disableAllAnimations?: boolean;
    animatedTheme?: boolean;
    animationLook?: string;
    starsSpeed?: number;
    chatBackground?: string;
    customChatBg?: string;
    blockedUsers?: string[];
    mutedChats?: string[];
    pinnedChats?: string[];
    hasSeenDemo?: boolean;
    unlockedEgypt?: boolean;
    ringtone?: string;
    customRingtone?: string;
    customRingtoneName?: string;
    notificationSound?: string;
    customNotificationSound?: string;
    customNotificationName?: string;
    soundVolume?: number;
    ringtoneVolume?: number;
    soundEffectsEnabled?: boolean;
    cursorFollowStars?: boolean;
    touchSparkles?: boolean;
    sendOnEnter?: boolean;
    directMessagePermission?: 'everyone' | 'contacts';
    privacyLastSeen?: 'everyone' | 'contacts' | 'nobody';
    privacyOnlineStatus?: 'everyone' | 'contacts' | 'nobody';
    privacyReadReceipts?: boolean;
    appLockPin?: string;
    autoLockTimer?: 'immediately' | 'after_1m' | 'after_5m' | 'never';
    liquidGlassEnabled?: boolean;
    liquidGlassBendStrength?: number;
    reduceGlassEffects?: boolean;
    noBubbleGlass?: boolean;
    enableGyroTilt?: boolean;
    glassBlur?: 'subtle' | 'balanced' | 'deep';
    bubbleCornerRadius?: 'modern' | 'pill' | 'technical';
    uiGlowEffect?: 'subtle' | 'vibrant' | 'none';
    liteMode?: boolean;
    enableCyberStars?: boolean;
    unlockedEgyptTheme?: boolean;
    equipDropBanner?: boolean;
    bannerCustomization?: BannerCustomization;
    claimedWinterGift?: boolean;
    winterGiftClaimedAt?: string;
  };
  bannedUntil?: string;
  isHiddenFromDirectory?: boolean;
  canMessageAnyone?: boolean;
}

export interface LimitedDropsConfig {
  winterThemeUserIds?: string[];
  earlyBannerUserIds?: string[];
  bannerDropPublic?: boolean;
  bannerTitle?: string;
  bannerSubtitle?: string;
  defaultBannerLook?: BannerLookStyle;
  defaultBannerAccent?: BannerBorderAccent;
  defaultBannerDim?: BannerOverlayStrength;
  defaultBannerNameColor?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ActiveCallData {
  callId: string;
  callerId: string;
  callerName: string;
  callerPhoto?: string;
  type: 'voice' | 'video';
  status: 'active' | 'ended';
  createdAt: string;
  declinedBy?: Record<string, { name: string; declinedAt: string }>;
  joinedUsers?: Record<string, { name: string; joinedAt: string; photoURL?: string; peerId?: string; isMuted?: boolean; isVideoOff?: boolean }>;
  allParticipants?: string[];
}

export interface ChatSession {
  id: string;
  name?: string;
  type: 'direct' | 'group' | 'saved';
  participants: string[];
  participantKeys?: Record<string, string>;
  createdAt?: any;
  updatedAt?: any;
  lastMessage?: string;
  lastMessageAt?: any;
  typing?: Record<string, boolean>;
  archivedBy?: string[];
  activeCall?: ActiveCallData | null | any;
  disappearingDuration?: number; // 0 = off, 86400 = 24h, 604800 = 7d, 2592000 = 30d
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageSender?: string;
}

export interface CallMetadata {
  callType: 'voice' | 'video';
  status: 'answered' | 'declined' | 'missed' | 'cancelled' | 'busy' | 'ended';
  duration?: number; // duration in seconds
  callerId: string;
  callerName: string;
  callerPhoto?: string;
  receiverId?: string;
  receiverName?: string;
  receiverPhoto?: string;
  isGroup?: boolean;
  groupName?: string;
  declinedByNames?: string[];
  participantCount?: number;
}

export interface CallLog {
  id: string;
  chatId: string;
  type: 'voice' | 'video';
  status: 'answered' | 'declined' | 'missed' | 'cancelled' | 'busy' | 'ended';
  callerId: string;
  callerName: string;
  callerPhoto?: string;
  receiverId?: string;
  receiverName?: string;
  receiverPhoto?: string;
  isIncoming: boolean;
  isGroup?: boolean;
  groupName?: string;
  duration?: number;
  createdAt: any;
  declinedByNames?: string[];
}

export interface PollOption {
  id: string;
  text: string;
  votes: string[];
}

export interface PollData {
  question: string;
  options: PollOption[];
  isMultiple?: boolean;
}

export interface ReplyMetadata {
  id: string;
  senderName: string;
  content: string;
  type?: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  nonce: string;
  type: 'text' | 'file' | 'call' | 'audio' | 'poll';
  duration?: number;
  callMetadata?: CallMetadata;
  fileMetadata?: {
    name: string;
    size: number;
    mimeType: string;
    storagePath: string;
    quality?: 'hd' | 'standard';
  };
  reactions?: Record<string, string[]>;
  read?: boolean;
  isRead?: boolean;
  isEdited?: boolean;
  editedAt?: any;
  isDeleted?: boolean;
  deletedAt?: any;
  deletedFor?: string[];
  isPinned?: boolean;
  pinnedAt?: any;
  pinnedBy?: string;
  replyTo?: ReplyMetadata;
  isSilent?: boolean;
  isViewOnce?: boolean;
  viewedBy?: string[];
  expiresAt?: any;
  pollData?: PollData;
  createdAt: any;
}

export interface FriendRequest {
  id: string;
  from: string;
  to: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: any;
  senderProfile?: UserProfile;
}

export interface MonthlyUpdateAnnouncement {
  active: boolean;
  title: string;
  status: 'loading' | 'ready';
  subtitle?: string;
  monthKey?: string;
  version?: string;
  createdAt: number;
  createdBy?: string;
  features?: string[];
}

export interface MonthlyUpdateReminder {
  lastPromptedMonth?: string;
  status?: 'dismissed' | 'announced' | 'pending';
  updatedAt?: string;
}

export interface TesterBroadcast {
  id?: string;
  active: boolean;
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  quoteEn: string;
  quoteAr: string;
  quoteAuthorEn?: string;
  quoteAuthorAr?: string;
  targetUserIds: string[];
  targetUserEmails: string[];
  sentAt?: string;
  sentBy?: string;
  updatedAt?: string;
}

export interface TesterSuggestion {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhoto?: string;
  category: 'feature' | 'ui' | 'performance' | 'bug' | 'general';
  title: string;
  suggestion: string;
  createdAt: any;
  status: 'new' | 'reviewed' | 'planned' | 'completed';
  adminNotes?: string;
}

// ==========================================
// POPCORN WATCH PARTY & MOVIE ROOMS TYPES
// ==========================================
export interface PopcornVideoSource {
  type: 'upload' | 'screenshare' | 'url' | 'youtube';
  url?: string;
  youtubeId?: string;
  title?: string;
  filename?: string;
  size?: number;
  mimeType?: string;
}

export interface PopcornPlaybackState {
  isPlaying: boolean;
  currentTime: number; // in seconds
  updatedAt: number; // timestamp ms
  playbackRate: number;
  lastActionBy?: string;
  lastActionByName?: string;
}

export interface PopcornControlRequest {
  id: string;
  userId: string;
  userName: string;
  userPhoto?: string | null;
  type: 'pause' | 'rewind_10' | 'rewind_30' | 'play';
  createdAt: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PopcornParticipant {
  uid: string;
  displayName: string;
  photoURL?: string | null;
  joinedAt: number;
  isHost: boolean;
  isMuted?: boolean;
  hasCam?: boolean;
  reaction?: {
    type: 'popcorn' | 'applause' | 'hype' | 'heart' | 'flame';
    timestamp: number;
  };
}

export interface PopcornMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string | null;
  text: string;
  videoTimestamp?: number;
  createdAt: number;
  isHost?: boolean;
}

export interface PopcornRoom {
  id: string;
  name: string;
  leaderId: string;
  leaderName: string;
  leaderPhoto?: string | null;
  createdAt: number;
  isPrivate: boolean;
  roomCode?: string; // 5-digit numeric PIN e.g. "84920"
  kickedUserIds?: string[]; // Array of user IDs banned/kicked by host
  allowedParticipants: string[]; // empty if open, or list of UIDs
  videoSource?: PopcornVideoSource | null;
  playbackState: PopcornPlaybackState;
  hangoutMode: boolean; // Cinema hangout mode with ambient backlight
  pendingRequests?: PopcornControlRequest[];
  participants?: Record<string, PopcornParticipant>;
  activeStreamPeerId?: string | null;
}



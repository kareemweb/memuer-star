export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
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
  };
  bannedUntil?: string;
  isHiddenFromDirectory?: boolean;
  canMessageAnyone?: boolean;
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
  type: 'direct' | 'group';
  participants: string[];
  participantKeys?: Record<string, string>;
  createdAt?: any;
  updatedAt?: any;
  lastMessage?: string;
  lastMessageAt?: any;
  typing?: Record<string, boolean>;
  archivedBy?: string[];
  activeCall?: ActiveCallData | null | any;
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

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  nonce: string;
  type: 'text' | 'file' | 'call' | 'audio';
  duration?: number;
  callMetadata?: CallMetadata;
  fileMetadata?: {
    name: string;
    size: number;
    mimeType: string;
    storagePath: string;
  };
  reactions?: Record<string, string[]>;
  isRead?: boolean;
  isEdited?: boolean;
  editedAt?: any;
  isDeleted?: boolean;
  deletedAt?: any;
  isPinned?: boolean;
  pinnedAt?: any;
  pinnedBy?: string;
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


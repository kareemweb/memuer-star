import { doc, getDoc, setDoc, updateDoc, collection, addDoc, Firestore } from 'firebase/firestore';
import { UserProfile, ChatSession } from '../types';

export const MEMUER_SUPPORT_UID = 'memuer-support';

export const MEMUER_SUPPORT_PROFILE: UserProfile = {
  uid: MEMUER_SUPPORT_UID,
  displayName: 'memuer-support',
  email: 'support@memuer.com',
  role: 'callcenter',
  photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=memuer-support',
  publicKey: 'memuer-support-key-identity',
  status: 'Official Memuer Call Center Support',
  isOnline: true,
  lastSeen: new Date().toISOString()
};

/**
 * Ensures the 'memuer-support' profile document exists in Firestore with callcenter role.
 */
export async function ensureMemuerSupportProfile(db: Firestore): Promise<UserProfile> {
  if (!db) return MEMUER_SUPPORT_PROFILE;
  try {
    const ref = doc(db, 'users', MEMUER_SUPPORT_UID);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, MEMUER_SUPPORT_PROFILE, { merge: true });
    } else {
      const data = snap.data();
      if (data.role !== 'callcenter' || data.displayName !== 'memuer-support') {
        await updateDoc(ref, {
          role: 'callcenter',
          displayName: 'memuer-support',
          isOnline: true,
          lastSeen: new Date().toISOString()
        });
      }
    }
  } catch (err) {
    console.warn("Could not sync memuer-support profile doc:", err);
  }
  return MEMUER_SUPPORT_PROFILE;
}

/**
 * Deterministic DM ID for conversations between memuer-support and a caller.
 */
export function getUndercoverDmId(callerUid: string): string {
  const parts = [MEMUER_SUPPORT_UID, callerUid].sort();
  return `dm_${parts[0]}_${parts[1]}`;
}

/**
 * Creates or retrieves the direct chat between memuer-support and the caller.
 */
export async function ensureUndercoverChat(
  db: Firestore, 
  callerUid: string, 
  callerPublicKey?: string
): Promise<{ id: string; chatData: Partial<ChatSession> }> {
  const dmId = getUndercoverDmId(callerUid);
  const chatRef = doc(db, 'chats', dmId);
  const chatSnap = await getDoc(chatRef);

  const participants = [MEMUER_SUPPORT_UID, callerUid].sort();
  const participantKeys: Record<string, string> = {
    [MEMUER_SUPPORT_UID]: 'memuer-support-key-identity',
    [callerUid]: callerPublicKey || 'caller-public-key'
  };

  if (!chatSnap.exists()) {
    const newChat: Partial<ChatSession> = {
      id: dmId,
      type: 'direct',
      participants,
      participantKeys,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastMessage: '',
      lastMessageAt: new Date().toISOString()
    };
    await setDoc(chatRef, newChat);
    return { id: dmId, chatData: newChat };
  }

  return { id: dmId, chatData: chatSnap.data() as Partial<ChatSession> };
}

/**
 * Sends a message as the undercover 'memuer-support' account to a user who called the call center.
 */
export async function sendUndercoverMessage(
  db: Firestore,
  callerUid: string,
  content: string,
  callerPublicKey?: string
): Promise<string> {
  const { id: dmId } = await ensureUndercoverChat(db, callerUid, callerPublicKey);
  const messagesCol = collection(db, 'chats', dmId, 'messages');
  const nowIso = new Date().toISOString();

  const msgDoc = await addDoc(messagesCol, {
    chatId: dmId,
    senderId: MEMUER_SUPPORT_UID,
    content: content.trim(),
    type: 'text',
    createdAt: nowIso,
    isRead: false
  });

  const chatRef = doc(db, 'chats', dmId);
  await updateDoc(chatRef, {
    lastMessage: content.trim(),
    lastMessageAt: nowIso,
    updatedAt: nowIso
  });

  return msgDoc.id;
}

/**
 * Official quick response templates for Call Center Support staff.
 * Fully localized in Arabic and English.
 */
export function getOfficialSupportTemplates(isAr: boolean) {
  return [
    {
      id: 'abuse',
      label: isAr ? '🚨 متابعة بلاغ إساءة' : '🚨 Abuse Follow-up',
      badge: isAr ? 'أولوية قصوى' : 'High Priority',
      text: isAr
        ? 'مرحباً بك، نتواصل معك من حساب الدعم الرسمي memuer-support لمتابعة بلاغ الإساءة في اتصالك الأخير بمركز الاتصال. يرجى تزويدنا بالتفاصيل لنقوم بالإجراءات الرادعة وحظر الطرف المسيء فوراً.'
        : 'Hello, this is official memuer-support following up on the abuse report from your recent call to our Call Center. Please share the details so we can take immediate protective action.'
    },
    {
      id: 'technical',
      label: isAr ? '🔧 متابعة مشكلة بالتطبيق' : '🔧 App Issue Follow-up',
      badge: isAr ? 'دعم فني' : 'Tech Support',
      text: isAr
        ? 'مرحباً بك، نتواصل معك من الدعم الرسمي memuer-support بخصوص المشكلة التقنية التي ذكرتها أثناء اتصالك. هل يمكنك تزويدنا بتفاصيل المشكلة أو لقطة شاشة لمساعدتك؟'
        : 'Hello, this is memuer-support regarding the app issue reported during your call. Could you provide additional details or a screenshot to assist you?'
    },
    {
      id: 'general',
      label: isAr ? '📞 متابعة اتصال' : '📞 General Follow-up',
      badge: isAr ? 'استفسار' : 'Inquiry',
      text: isAr
        ? 'مرحباً، نتواصل معك لمتابعة اتصالك الأخير بمركز الاتصال. كيف يمكننا مساعدتك والإجابة على أي استفسار لديك؟'
        : 'Hello, we are following up on your call to our Call Center. How may we assist you and answer any questions you have today?'
    },
    {
      id: 'rating',
      label: isAr ? '⭐ طلب تقييم الخدمة' : '⭐ Rating Request',
      badge: isAr ? 'تقييم' : 'Feedback',
      text: isAr
        ? '⭐ تقييم كفاءة طاقم الدعم: كيف تقيّم تجربتك مع ممثل خدمة مركز اتصال ميمور؟ يُرجى تقييم الخدمة من 1 إلى 5 نجوم (⭐⭐⭐⭐⭐). ملاحظاتك تهمنا لتطوير مستوى الخدمة دائماً.'
        : '⭐ Staff Performance Rating: How would you rate your experience with our Memuer Call Center support agent? Please rate from 1 to 5 stars (⭐⭐⭐⭐⭐). Your feedback helps us continuously improve our service.'
    },
    {
      id: 'temporary_notice',
      label: isAr ? '🔒 تنبيه محادثة مؤقتة' : '🔒 Temporary Notice',
      badge: isAr ? 'إشعار أمني' : 'Security Notice',
      text: isAr
        ? '🔒 إشعار أمني رسمي: نود التذكير بأن هذه المحادثة مع حساب الدعم (memuer-support) هي محادثة مؤقتة لغرض معالجة اتصالكم الأخير، ولا يمكن فتحها أو طلب المساعدة مجدداً إلا عند الاتصال المباشر بمركز الاتصال عند الحاجة. © 2026 ميمور - جميع الحقوق محفوظة.'
        : '🔒 Official Notice: Please note that this support chat is temporary. It is only accessible when requesting assistance and can only be accessed by calling the Call Center whenever needed. All rights reserved © 2026 Memuer.'
    },
    {
      id: 'farewell',
      label: isAr ? '👋 إنهاء الدعم والشكر' : '👋 Farewell & Close',
      badge: isAr ? 'إنهاء' : 'Closing',
      text: isAr
        ? 'نشكرك على تواصلك مع مركز اتصال ميمور. تم الانتهاء من متابعة طلبك بنجاح ويسعدنا دائماً خدمتك. نتمنى لك تجربة ممتعة وآمنة دائماً على منصة ميمور.'
        : 'Thank you for contacting Memuer Call Center. Your inquiry has been resolved and we are always delighted to serve you. Wishing you a safe and great experience on Memuer.'
    }
  ];
}

/**
 * Ends a chat session with memuer-support.
 * Automatically sends:
 * 1. Rating message for the staff.
 * 2. Temporary chat notice explaining it can only be accessed by calling when needed.
 * Both messages adhere to the user's selected language (Arabic or English).
 */
export async function endSupportChatSession(
  db: Firestore,
  callerUid: string,
  isAr: boolean,
  callerPublicKey?: string
): Promise<{ ratingMsgId: string; noticeMsgId: string }> {
  // 1. Staff rating message
  const ratingText = isAr
    ? '⭐ تقييم كفاءة طاقم الدعم: كيف تقيّم تجربتك مع ممثل خدمة مركز اتصال ميمور؟ يُرجى تقييم الخدمة من 1 إلى 5 نجوم (⭐⭐⭐⭐⭐). ملاحظاتك تساهم في تحسين جودة خدمتنا دائماً.'
    : '⭐ Staff Performance Rating: How would you rate your experience with our Memuer Call Center support agent? Please rate from 1 to 5 stars (⭐⭐⭐⭐⭐). Your feedback helps us continuously improve our service.';

  // 2. Temporary chat notice message
  const noticeText = isAr
    ? '🔒 إشعار أمني رسمي: نود التأكيد على أن هذه المحادثة مع حساب الدعم (memuer-support) هي محادثة مؤقتة ومغلقة حالياً، ولا يمكن فتحها أو الوصول إليها إلا عند الاتصال المباشر بمركز الاتصال عند الحاجة. جميع الحقوق محفوظة © 2026 ميمور.'
    : '🔒 Official Notice: Please note that this support chat is temporary and is now concluded. It is only accessible when requesting assistance and can only be accessed by placing a call to the Call Center whenever needed. All rights reserved © 2026 Memuer.';

  // Send rating message first
  const ratingMsgId = await sendUndercoverMessage(db, callerUid, ratingText, callerPublicKey);

  // Slight delay to ensure sequential timestamps and ordering
  await new Promise(resolve => setTimeout(resolve, 350));

  // Send notice message second
  const noticeMsgId = await sendUndercoverMessage(db, callerUid, noticeText, callerPublicKey);

  // Update chat session to mark support status
  const dmId = getUndercoverDmId(callerUid);
  try {
    const chatRef = doc(db, 'chats', dmId);
    await updateDoc(chatRef, {
      supportEndedAt: new Date().toISOString(),
      supportStatus: 'concluded',
      lastMessage: noticeText,
      lastMessageAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn("Could not update chat supportStatus metadata:", err);
  }

  return { ratingMsgId, noticeMsgId };
}

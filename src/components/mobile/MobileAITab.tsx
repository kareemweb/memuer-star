import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BrainCircuit,
  ArrowUp,
  Lock,
  Sparkles,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { askAI } from '../../lib/gemini';
import { Message as MessageType, UserProfile } from '../../types';
import { isArabicDominant } from './types';

interface MobileAITabProps {
  currentUser: UserProfile | null;
  isAr: boolean;
  isAIDisabled: boolean;
}

const STARTER_PROMPTS_EN = [
  "What's new in the Memuer 5.0 update?",
  'How does Memuer end-to-end encryption work?',
  'Summarize tips for keeping my vault secure',
  'Help me draft a polite message',
];

const STARTER_PROMPTS_AR = [
  'ما الجديد في تحديث Memuer 5.0؟',
  'كيف يعمل التشفير التام في ميمور؟',
  'أعطني نصائح لحماية خصوصية حسابي',
  'ساعدني في صياغة رسالة مهذبة',
];

export const MobileAITab: React.FC<MobileAITabProps> = ({
  currentUser,
  isAr,
  isAIDisabled,
}) => {
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const aiChatId = currentUser?.uid ? `ai_${currentUser.uid}` : '';

  useEffect(() => {
    if (!aiChatId) return;
    const q = query(
      collection(db, `chats/${aiChatId}/messages`),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as MessageType));
      setMessages(list);
    });
    return unsub;
  }, [aiChatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, thinking]);

  const ensureAiSession = async () => {
    if (!currentUser?.uid || !aiChatId) return;
    const chatRef = doc(db, 'chats', aiChatId);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) {
      await setDoc(chatRef, {
        type: 'direct',
        participants: [currentUser.uid, 'memuer-ai'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessage: 'Memuer AI Ready',
      });
    }
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || !currentUser?.uid || !aiChatId || thinking) return;

    if (!promptText) setInput('');
    setThinking(true);

    try {
      await ensureAiSession();
      const chatRef = doc(db, 'chats', aiChatId);

      await addDoc(collection(db, `chats/${aiChatId}/messages`), {
        chatId: aiChatId,
        senderId: currentUser.uid,
        content: text,
        nonce: 'plain',
        type: 'text',
        createdAt: new Date().toISOString(),
      });

      const historyStr = messages
        .slice(-6)
        .map((m) => `${m.senderId === 'memuer-ai' ? 'Memuer AI' : 'User'}: ${m.content}`)
        .join('\n');

      const reply = isAIDisabled
        ? isAr
          ? '⚠️ تم إيقاف خدمة الذكاء الاصطناعي مؤقتاً للصيانة من قبل الإدارة.'
          : '⚠️ Memuer AI is temporarily paused by administrators for maintenance.'
        : await askAI(text, historyStr);

      await addDoc(collection(db, `chats/${aiChatId}/messages`), {
        chatId: aiChatId,
        senderId: 'memuer-ai',
        content: reply,
        nonce: 'plain',
        type: 'text',
        createdAt: new Date().toISOString(),
      });

      await updateDoc(chatRef, {
        lastMessage: reply.slice(0, 60),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // ignore
    } finally {
      setThinking(false);
    }
  };

  const handleClearAiHistory = async () => {
    if (!aiChatId) return;
    setConfirmClear(false);
    await Promise.allSettled(
      messages.map((m) => deleteDoc(doc(db, `chats/${aiChatId}/messages`, m.id)))
    );
  };

  const prompts = isAr ? STARTER_PROMPTS_AR : STARTER_PROMPTS_EN;

  return (
    <div className="flex-1 flex flex-col min-h-0 font-montserrat">
      {/* Compact AI Header Card */}
      <div className="px-4 pt-2 pb-2 shrink-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl liquid-privacy-gradient flex items-center justify-center text-white shrink-0 shadow-[0_4px_14px_rgba(94,200,255,0.28)]">
            <BrainCircuit className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#dae2fd] truncate">Memuer AI</p>
            <p className="text-[11px] font-medium text-[#5EC8FF] flex items-center gap-1">
              <Lock className="w-3 h-3" />
              <span>{isAr ? 'مساعد خصوصية فوري' : 'Private Intelligent Companion'}</span>
            </p>
          </div>
        </div>

        {messages.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="h-9 px-3 rounded-full bg-[#171f33] border border-white/[0.06] text-[11px] font-semibold text-[#94A3B8] hover:text-rose-400 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'مسح' : 'Clear'}</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {confirmClear && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mx-4 mb-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-2 shrink-0"
          >
            <span className="text-xs font-semibold text-rose-200">
              {isAr ? 'حذف محادثة الذكاء الاصطناعي؟' : 'Clear AI conversation history?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 h-8 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleClearAiHistory}
                className="px-3 h-8 rounded-full bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                {isAr ? 'حذف' : 'Clear'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isAIDisabled && (
        <div className="mx-4 mb-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-amber-200 text-xs shrink-0">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isAr
              ? 'الذكاء الاصطناعي متوقف مؤقتاً للصيانة'
              : 'AI Subsystem is temporarily offline for maintenance.'}
          </span>
        </div>
      )}

      {/* Conversation Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3 pb-6 no-scrollbar">
        {messages.length === 0 ? (
          <div className="py-8 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="p-5 rounded-[22px] liquid-privacy-card text-center space-y-3"
            >
              <div className="w-12 h-12 mx-auto rounded-2xl liquid-privacy-gradient flex items-center justify-center text-white">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#dae2fd]">
                {isAr ? 'مرحباً بك في مساعد ميمور الذكي' : 'Welcome to Memuer AI'}
              </h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {isAr
                  ? 'اسأل أي شيء حول التشفير، صياغة الرسائل، أو ميزات التطبيق بالعربية أو الإنجليزية.'
                  : 'Ask anything about cryptography, privacy settings, drafting messages, or Memuer features.'}
              </p>
            </motion.div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#94A3B8] px-1">
                {isAr ? 'اقتراحات سريعة' : 'Quick Starters'}
              </p>
              {prompts.map((p, idx) => (
                <motion.button
                  key={p}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleSend(p)}
                  className="w-full p-3.5 rounded-2xl bg-[#131b2e] border border-white/[0.06] hover:border-[#5EC8FF]/40 text-left text-xs font-medium text-[#dae2fd] transition-colors cursor-pointer"
                >
                  {p}
                </motion.button>
              ))}
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isMe = msg.senderId !== 'memuer-ai';
              const rtl = isArabicDominant(msg.content);
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[84%] px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap break-words ${
                      isMe
                        ? 'liquid-privacy-gradient text-white rounded-[20px] rounded-br-[6px] shadow-[0_4px_16px_rgba(59,130,246,0.28)]'
                        : 'bg-[#131b2e] border border-white/[0.06] text-[#dae2fd] rounded-[20px] rounded-bl-[6px]'
                    }`}
                  >
                    <p dir={rtl ? 'rtl' : 'ltr'}>{msg.content}</p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        <AnimatePresence>
          {thinking && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              className="flex justify-start"
            >
              <div className="px-4 py-3 rounded-[20px] rounded-bl-[6px] bg-[#131b2e] border border-white/[0.06] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[#5EC8FF] lp-typing-dot" />
                <span className="w-2 h-2 rounded-full bg-[#5EC8FF] lp-typing-dot" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Composer Docked Above Bottom Navigation Bar */}
      <div className="shrink-0 px-4 pt-2 pb-24 lg:px-8 lg:pb-5 max-w-4xl mx-auto w-full">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 bg-[#131b2e]/95 border border-white/[0.08] rounded-full p-1.5 shadow-lg focus-within:border-[#5EC8FF]/45 transition-colors"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAr ? 'اسأل Memuer AI...' : 'Ask Memuer AI anything...'}
            className="flex-1 bg-transparent px-3.5 text-[14px] text-[#dae2fd] placeholder-[#64748B] focus:outline-none min-w-0"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.9 }}
            disabled={!input.trim() || thinking}
            aria-label="Send to AI"
            className="w-10 h-10 rounded-full liquid-privacy-gradient disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.button>
        </form>
      </div>
    </div>
  );
};

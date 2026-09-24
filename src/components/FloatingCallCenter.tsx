import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Minus, X, Maximize2 } from 'lucide-react';
import { CallCenterAdminPanel } from './CallCenterAdminPanel';
import { UserProfile } from '../types';

interface Props {
  currentUser: UserProfile;
  isAr: boolean;
  onClose: () => void;
}

export function FloatingCallCenter({ currentUser, isAr, onClose }: Props) {
  const [isMinimized, setIsMinimized] = useState(false);
  const isDraggingRef = useRef(false);

  const themeName = currentUser?.preferences?.theme || localStorage.getItem('memuer_theme') || 'liquidglass';

  const getThemeStyles = () => {
    switch (themeName) {
      case 'egypt':
        return {
          container: 'border-amber-400/40 bg-[#0f0a05] shadow-[0_10px_40px_rgba(212,175,55,0.3)]',
          headerBg: 'bg-[#181108]/90 border-amber-500/30',
          dot: 'bg-amber-400',
          title: 'text-amber-300',
          buttonText: 'text-amber-300 hover:bg-amber-500/20',
          contentBg: 'from-[#0f0a05] to-[#1c1206]'
        };
      case 'luxury':
        return {
          container: 'border-amber-500/30 bg-[#0a0a0a] shadow-[0_10px_40px_rgba(212,175,55,0.2)]',
          headerBg: 'bg-[#141414]/90 border-amber-500/20',
          dot: 'bg-amber-400',
          title: 'text-amber-200',
          buttonText: 'text-amber-200 hover:bg-amber-500/10',
          contentBg: 'from-[#0a0a0a] to-[#141414]'
        };
      case 'midnight':
        return {
          container: 'border-blue-500/30 bg-[#030614] shadow-[0_10px_40px_rgba(37,99,235,0.25)]',
          headerBg: 'bg-blue-950/60 border-blue-500/20',
          dot: 'bg-sky-400',
          title: 'text-sky-300',
          buttonText: 'text-sky-300 hover:bg-blue-500/20',
          contentBg: 'from-[#030614] to-blue-950/40'
        };
      case 'forest':
        return {
          container: 'border-emerald-500/30 bg-[#02100a] shadow-[0_10px_40px_rgba(16,185,129,0.25)]',
          headerBg: 'bg-emerald-950/60 border-emerald-500/20',
          dot: 'bg-emerald-400',
          title: 'text-emerald-300',
          buttonText: 'text-emerald-300 hover:bg-emerald-500/20',
          contentBg: 'from-[#02100a] to-emerald-950/40'
        };
      case 'crimson':
        return {
          container: 'border-rose-500/30 bg-[#140207] shadow-[0_10px_40px_rgba(244,63,94,0.25)]',
          headerBg: 'bg-rose-950/60 border-rose-500/20',
          dot: 'bg-rose-400',
          title: 'text-rose-300',
          buttonText: 'text-rose-300 hover:bg-rose-500/20',
          contentBg: 'from-[#140207] to-rose-950/40'
        };
      case 'vibrant':
        return {
          container: 'border-purple-500/30 bg-[#0d031c] shadow-[0_10px_40px_rgba(168,85,247,0.25)]',
          headerBg: 'bg-purple-950/60 border-purple-500/20',
          dot: 'bg-purple-400',
          title: 'text-purple-300',
          buttonText: 'text-purple-300 hover:bg-purple-500/20',
          contentBg: 'from-[#0d031c] to-purple-950/40'
        };
      case 'liquidglass':
      default:
        return {
          container: 'liquid-glass-card border-cyan-500/30 text-cyan-50 shadow-[0_10px_40px_rgba(6,182,212,0.25)]',
          headerBg: 'bg-cyan-950/40 border-cyan-500/20',
          dot: 'bg-cyan-400',
          title: 'text-cyan-300',
          buttonText: 'text-cyan-300 hover:bg-cyan-500/20',
          contentBg: 'from-[#020712]/60 to-cyan-950/30'
        };
    }
  };

  const currentT = getThemeStyles();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      drag
      dragMomentum={false}
      dragElastic={0.08}
      onDragStart={() => { isDraggingRef.current = true; }}
      onDragEnd={() => { setTimeout(() => { isDraggingRef.current = false; }, 150); }}
      dragConstraints={{ top: -200, bottom: 200, left: -200, right: 200 }}
      className={`fixed z-[200] bottom-2 sm:bottom-4 right-2 sm:right-4 left-2 sm:left-auto flex flex-col overflow-hidden border rounded-2xl transition-all shadow-2xl ${currentT.container} ${
        isMinimized ? 'w-64 h-14' : 'w-[calc(100vw-1rem)] sm:w-[750px] max-w-full h-[85vh] sm:h-[80vh] max-h-[800px]'
      }`}
    >
      {/* Header (Drag Handle) */}
      <div 
        className={`${currentT.headerBg} border-b p-3 flex items-center justify-between cursor-move shrink-0 touch-none select-none`}
        onClick={(e) => {
          if (isDraggingRef.current) return;
        }}
      >
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${currentT.dot} animate-pulse`} />
          <span className={`text-xs font-black tracking-widest ${currentT.title} uppercase`}>
            {isAr ? 'مساحة مركز الاتصال' : 'Call Center Workspace'}
          </span>
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button 
            onClick={() => setIsMinimized(!isMinimized)} 
            className={`p-1 rounded-lg transition-colors ${currentT.buttonText}`}
            title={isMinimized ? (isAr ? 'تكبير' : 'Maximize') : (isAr ? 'تصغير' : 'Minimize')}
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
          </button>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors"
            title={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <AnimatePresence>
        {!isMinimized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`flex-1 overflow-hidden relative bg-gradient-to-b ${currentT.contentBg} flex flex-col`}
          >
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <CallCenterAdminPanel currentUser={currentUser} isAr={isAr} isFloating={true} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

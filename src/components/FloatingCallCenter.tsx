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

  const currentT = {
    container: 'bg-[#0b1326]/95 backdrop-blur-2xl border-white/10 text-[#dae2fd] shadow-[0_18px_50px_rgba(0,0,0,0.65)]',
    headerBg: 'bg-[#131b2e]/95 border-white/[0.08]',
    dot: 'bg-[#5EC8FF]',
    title: 'text-[#5EC8FF]',
    buttonText: 'text-[#94A3B8] hover:text-white hover:bg-white/10',
    contentBg: 'from-[#0b1326] to-[#131b2e]'
  };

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

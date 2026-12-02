import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// Import assets so Vite bundles them with correct paths/hashes in production
import thinkingImg from '../assets/mentor/thinking.png';
import talkingImg from '../assets/mentor/talking.png';
import idle1Img from '../assets/mentor/idle1.png';
import idle2Img from '../assets/mentor/idle2.png';

interface MentorCharacterProps {
  isThinking: boolean;
  isSpeaking: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
  xl: 'w-48 h-48'
};

export const MentorCharacter: React.FC<MentorCharacterProps> = ({ isThinking, isSpeaking, size = 'lg' }) => {
  const [idleFrame, setIdleFrame] = useState(1);

  // Alternate idle frames every 800ms
  useEffect(() => {
    if (isThinking || isSpeaking) return;

    const interval = setInterval(() => {
      setIdleFrame(prev => (prev === 1 ? 2 : 1));
    }, 800);

    return () => clearInterval(interval);
  }, [isThinking, isSpeaking]);

  const getImagePath = () => {
    if (isThinking) return thinkingImg;
    if (isSpeaking) return talkingImg;
    return idleFrame === 1 ? idle1Img : idle2Img;
  };

  return (
    <div className={`relative ${sizeClasses[size]} pointer-events-auto cursor-grab active:cursor-grabbing group`}>
      {/* Dynamic Glow based on state */}
      <div className={`absolute inset-0 blur-2xl rounded-full transition-all duration-500 ${
        isSpeaking ? 'bg-amber-400/40' : isThinking ? 'bg-blue-400/30' : 'bg-amber-600/20 group-hover:bg-amber-500/40'
      }`}></div>
      
      {/* Character Image */}
      <motion.div
        key={getImagePath()}
        initial={{ scale: 0.95, opacity: 0.8 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative w-full h-full flex items-center justify-center"
      >
        <img 
          src={getImagePath()} 
          alt="VibeRoss Mentor"
          className="w-full h-full object-contain drop-shadow-2xl select-none -scale-x-100"
          draggable="false"
        />
      </motion.div>

      {/* State Indicators */}
      <AnimatePresence>
        {isThinking && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-500 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded-full shadow-lg"
          >
            Thinking...
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

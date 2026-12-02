import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Brain, MousePointer2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { MentorCharacter } from '../components/MentorCharacter';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-[#FDFCF9] dark:bg-[#0a0a0a] text-zinc-800 dark:text-zinc-100 font-sans selection:bg-amber-100 selection:text-amber-900 transition-colors duration-500">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-32 pb-10 px-8">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1 text-center lg:text-left">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-700 text-xs font-bold uppercase tracking-widest mb-6"
            >
              <Sparkles size={14} />
              The Future of Art Education
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tighter leading-[0.9] mb-8 break-words"
            >
              Meet <span className="text-amber-600 italic">VibeRoss</span>,<br />
              the Chill Art Sensei.
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-xl text-zinc-500 dark:text-zinc-400 leading-relaxed mb-10 max-w-xl mx-auto lg:mx-0"
            >
              A multimodal AI mentor that guides children through the joy of coloring. 
              Using spatial awareness and collaborative feedback, VibeRoss turns 
              every stroke into a learning moment.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-4"
            >
              <Link 
                to={user ? '/studio' : '/auth'} 
                className="group flex items-center gap-2 px-10 py-5 bg-amber-600 text-white font-bold rounded-2xl hover:bg-amber-700 transition-all shadow-xl shadow-amber-600/20 active:scale-95"
              >
                Start Creating
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </motion.div>
          </div>

          <div className="flex-1 relative">
             {/* Abstract digital watercolor blob background */}
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(217,119,6,0.1)_0%,transparent_70%)] blur-3xl"></div>
             
             <motion.div 
               initial={{ opacity: 0, rotate: 5, scale: 0.9 }}
               animate={{ opacity: 1, rotate: 0, scale: 1 }}
               transition={{ duration: 1, ease: "easeOut" }}
               className="relative z-10 bg-white dark:bg-zinc-900 p-4 rounded-[2rem] shadow-2xl border border-zinc-100 dark:border-zinc-800 rotate-2 hover:rotate-0 transition-transform duration-700 max-w-md mx-auto"
             >
                <div className="aspect-square bg-zinc-50 dark:bg-zinc-800/50 rounded-[1.5rem] overflow-hidden relative flex items-center justify-center">
                   <div className="text-center p-4 sm:p-8">
                      <div className="flex justify-center mb-6">
                         {/* Scale character based on screen size */}
                         <div className="hidden sm:block">
                           <MentorCharacter isThinking={false} isSpeaking={false} size="xl" />
                         </div>
                         <div className="block sm:hidden">
                           <MentorCharacter isThinking={false} isSpeaking={false} size="lg" />
                         </div>
                      </div>
                      <h3 className="text-2xl font-black tracking-tight mb-2 italic">"Let's paint a world."</h3>
                      <p className="text-sm text-zinc-400">VibeRoss, Chill Art Sensei</p>
                   </div>
                </div>
             </motion.div>
          </div>
        </div>
      </section>

      {/* Intro Section */}
      <section className="py-16 bg-white dark:bg-[#111] border-y border-zinc-100 dark:border-zinc-800 transition-colors duration-500">
        <div className="max-w-4xl mx-auto px-8 text-center">
           <h2 className="text-4xl font-black tracking-tighter mb-8 italic text-zinc-400 opacity-50">Goodbye, Blank Page Syndrome.</h2>
           <p className="text-2xl text-zinc-600 dark:text-zinc-300 leading-snug mb-12">
            Most students get stuck before they even start. VibeRoss helps them move past the fear of 
            the first stroke with gentle, multimodal prompts and real-time encouragement.
           </p>
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              <div className="p-6 rounded-3xl bg-zinc-50 dark:bg-zinc-900/50">
                 <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mb-4">
                    <Brain size={20} />
                 </div>
                 <h4 className="font-bold mb-2">Cognitive Growth</h4>
                 <p className="text-sm text-zinc-500 dark:text-zinc-400">Developing spatial awareness through interactive coloring exercises.</p>
              </div>
              <div className="p-6 rounded-3xl bg-zinc-50 dark:bg-zinc-900/50">
                 <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center mb-4">
                    <MousePointer2 size={20} />
                 </div>
                 <h4 className="font-bold mb-2">Guided Feedback</h4>
                 <p className="text-sm text-zinc-500 dark:text-zinc-400">Real-time collaborative analysis that guides, never dictates.</p>
              </div>
              <div className="p-6 rounded-3xl bg-zinc-50 dark:bg-zinc-900/50">
                 <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl flex items-center justify-center mb-4">
                    <Sparkles size={20} />
                 </div>
                 <h4 className="font-bold mb-2">Safe Creative Space</h4>
                 <p className="text-sm text-zinc-500 dark:text-zinc-400">A Zen-inspired environment designed for focus and artistic joy.</p>
              </div>
           </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-8 border-t border-zinc-100 text-center">
         <p className="text-sm text-zinc-400">© 2026 VibeRoss Thesis Project. Built for the future of digital art education.</p>
      </footer>
    </div>
  );
};

export default LandingPage;

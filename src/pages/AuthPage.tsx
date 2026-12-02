import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, ArrowRight, Chrome, User } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { MentorCharacter } from '../components/MentorCharacter';

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebaseClient';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Basic Validation
    if (!email || !password || (!isLogin && !nickname)) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: nickname });
      }
      
      // Redirect to studio on success (login or signup)
      navigate('/studio');
    } catch (err: any) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      navigate('/studio');
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF9] dark:bg-[#0a0a0a] font-sans selection:bg-amber-100 selection:text-amber-900 relative overflow-hidden transition-colors duration-500">
      <Navbar />
      
      {/* Background blobs for watercolor feel */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-amber-200/20 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-200/10 blur-[120px] rounded-full pointer-events-none"></div>

      <div className="pt-28 pb-12 px-4 sm:px-8 flex items-center justify-center min-h-screen">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md relative z-10"
        >
          {/* Glassmorphism Card */}
          <div className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-2xl border border-white/50 dark:border-zinc-800 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 overflow-hidden relative">
            
            {/* VibeRoss Quote Section */}
            <div className="flex flex-col items-center mb-10 text-center">
               <div className="mb-4">
                  <MentorCharacter isThinking={false} isSpeaking={false} size="sm" />
               </div>
               <p className="text-xs font-medium text-amber-700 italic max-w-[220px] leading-relaxed">
                "Every journey starts with a single step. Let's create something beautiful today."
               </p>
            </div>

            {/* Tabs */}
            <div className="flex bg-zinc-100/50 dark:bg-zinc-800/50 p-1 rounded-2xl mb-8">
              <button 
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${isLogin ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${!isLogin ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300'}`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-5">
              <AnimatePresence>
                {!isLogin && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2 overflow-hidden"
                  >
                    <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">Nickname</label>
                    <div className="relative group">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-amber-600 transition-colors" size={18} />
                      <input 
                        type="text" 
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="What should we call you?"
                        className="w-full bg-white/50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-amber-400 focus:bg-white dark:focus:bg-zinc-800 transition-all dark:text-white"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-amber-600 transition-colors" size={18} />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-white/50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-amber-400 focus:bg-white dark:focus:bg-zinc-800 transition-all dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-amber-600 transition-colors" size={18} />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white/50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:border-amber-400 focus:bg-white dark:focus:bg-zinc-800 transition-all dark:text-white"
                  />
                </div>
              </div>

              <AnimatePresence mode="wait">
                {error && (
                  <motion.p 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-[11px] text-red-500 font-bold tracking-tight text-center"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-amber-600 text-white font-bold rounded-2xl shadow-xl shadow-amber-600/20 hover:bg-amber-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    {isLogin ? 'Sign In' : 'Join the Community'}
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="relative my-10">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-100"></div></div>
              <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest text-zinc-300">
                <span className="bg-white/70 px-4">Or continue with</span>
              </div>
            </div>

            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-4 bg-white dark:bg-zinc-800 border-2 border-zinc-50 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold rounded-2xl hover:border-amber-100 dark:hover:border-amber-900/30 hover:bg-amber-50 dark:hover:bg-amber-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-sm disabled:opacity-70"
            >
              <Chrome size={18} />
              Google Account
            </button>
          </div>
          
          <p className="mt-8 text-center text-xs text-zinc-400">
            By continuing, you agree to our <span className="text-zinc-600 font-bold cursor-pointer hover:text-amber-600">Terms of Service</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;

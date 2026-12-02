import React from 'react';
import { Palette, LogIn, LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Navbar = () => {
  const { user } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-100 dark:border-zinc-800 px-4 sm:px-8 py-3 sm:py-4 flex justify-between items-center shadow-sm transition-colors duration-500">
      <Link to={user ? "/studio" : "/"} className="flex items-center gap-3 group">
        <div className="w-10 h-10 bg-amber-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:rotate-12 transition-transform duration-300">
          <Palette size={24} />
        </div>
        <span className="text-xl font-black tracking-tight text-zinc-800 dark:text-white">
          Vibe<span className="text-amber-600 italic">Ross</span>
        </span>
      </Link>

      <div className="flex items-center gap-6">
        {user ? (
          <Link 
            to="/studio"
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 text-white text-sm font-semibold rounded-full hover:bg-amber-700 transition-all active:scale-95 shadow-md"
          >
            <LayoutDashboard size={16} />
            Go to Studio
          </Link>
        ) : (
          <Link 
            to="/auth"
            className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-semibold rounded-full hover:bg-zinc-800 dark:hover:bg-white transition-all active:scale-95 shadow-md"
          >
            <LogIn size={16} />
            Login / Sign Up
          </Link>
        )}
      </div>
    </nav>
  );
};

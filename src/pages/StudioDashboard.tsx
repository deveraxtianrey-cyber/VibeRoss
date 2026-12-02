import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  GalleryHorizontal as Gallery, 
  Settings, 
  LogOut, 
  Paintbrush, 
  Calendar,
  User as UserIcon,
  Volume2,
  VolumeX,
  Palette,
  LayoutDashboard,
  Sun,
  Moon,
  MoreVertical,
  Trash2,
  Edit2,
  Menu,
  X
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { auth, db } from '../firebaseClient';

// Types
interface Drawing {
  id: string;
  title: string;
  created_at: string;
  image_url: string;
}

const StudioDashboard = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'gallery' | 'settings'>('gallery');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [loading, setLoading] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [volume, setVolume] = useState<number>(() => {
    const saved = localStorage.getItem('vibeross_volume');
    return saved !== null ? parseFloat(saved) : 0.5;
  });
  
  useEffect(() => {
    localStorage.setItem('vibeross_volume', volume.toString());
  }, [volume]);
  
  // Modal States
  const [editingDrawing, setEditingDrawing] = useState<Drawing | null>(null);
  const [deletingDrawing, setDeletingDrawing] = useState<Drawing | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [isActionLoading, setIsActionLoading] = useState(false);
  
  const artistName = user?.displayName || user?.email?.split('@')[0] || 'Artist';

  useEffect(() => {
    if (user?.uid) {
      fetchDrawings();
    }
  }, [user?.uid]);

  const fetchDrawings = async () => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      const q = query(
        collection(db, 'drawings'),
        where('user_id', '==', user.uid)
      );
      const snapshot = await getDocs(q);
      const items: Drawing[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const createdAt =
          typeof data.created_at === 'string'
            ? data.created_at
            : data.created_at?.toDate?.()?.toISOString?.() || new Date().toISOString();
        return {
          id: docSnap.id,
          title: data.title || 'Untitled Masterpiece',
          created_at: createdAt,
          image_url: data.image_url || '',
        };
      });
      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setDrawings(items);
    } catch (error) {
      console.error('Error fetching drawings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  const handleRename = async () => {
    if (!editingDrawing || !newTitle || newTitle === editingDrawing.title) {
      setEditingDrawing(null);
      return;
    }

    try {
      setIsActionLoading(true);
      await updateDoc(doc(db, 'drawings', editingDrawing.id), { title: newTitle });
      setDrawings(prev => prev.map(d => d.id === editingDrawing.id ? { ...d, title: newTitle } : d));
      setEditingDrawing(null);
    } catch (error) {
      console.error('Error renaming drawing:', error);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingDrawing) return;

    try {
      setIsActionLoading(true);
      await deleteDoc(doc(db, 'drawings', deletingDrawing.id));
      setDrawings(prev => prev.filter(d => d.id !== deletingDrawing.id));
      setDeletingDrawing(null);
    } catch (error) {
      console.error('Error deleting drawing:', error);
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#FDFCF9] dark:bg-[#0a0a0a] text-zinc-800 dark:text-zinc-100 font-sans selection:bg-amber-100 selection:text-amber-900 overflow-hidden transition-colors duration-500 relative">
      
      {/* Backdrop for Mobile Sidebar */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300"
        />
      )}

      {/* Sidebar */}
      <aside className={`w-72 h-full bg-white dark:bg-[#121212] border-r border-zinc-100 dark:border-zinc-800 flex flex-col p-8 z-50 shadow-2xl transition-all duration-300 fixed inset-y-0 left-0 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        
        {/* Mobile Close Button */}
        <button 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden absolute top-6 right-6 p-2 text-zinc-400 hover:text-zinc-600 rounded-full active:scale-95 transition-transform"
          title="Close Menu"
        >
          <X size={18} />
        </button>
        
        {/* Logo / Branding */}
        <div className="flex items-center gap-3 mb-12 group cursor-pointer" onClick={() => navigate('/studio')}>
          <div className="w-10 h-10 bg-amber-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:rotate-12 transition-transform duration-300">
            <Palette size={24} />
          </div>
          <span className="text-xl font-black tracking-tight text-zinc-800 dark:text-white">
            Vibe<span className="text-amber-600 italic">Ross</span>
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2">
          <button 
            onClick={() => { setActiveTab('gallery'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${
              activeTab === 'gallery' ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400' : 'text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-600 dark:hover:text-zinc-300'
            }`}
          >
            <LayoutDashboard size={20} />
            My Gallery
          </button>
          
          <button 
            onClick={() => { setActiveTab('settings'); setIsSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${
              activeTab === 'settings' ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400' : 'text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-600 dark:hover:text-zinc-300'
            }`}
          >
            <Settings size={20} />
            Studio Settings
          </button>
          
          <Link 
            to="/canvas"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-600 dark:hover:text-zinc-300 transition-all"
          >
            <Paintbrush size={20} />
            Drawing Canvas
          </Link>
        </nav>

        {/* Sidebar Footer */}
        <div className="mt-auto pt-8 border-t border-zinc-50 dark:border-zinc-800 space-y-6">
           {/* Profile Summary */}
           <div className="flex items-center gap-3 px-2">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-700 rounded-full flex items-center justify-center text-white font-black text-xs shadow-md">
                 {artistName.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                 <p className="text-sm font-black truncate dark:text-white">{artistName}</p>
                 <p className="text-[10px] text-zinc-400 font-medium truncate italic">Artist in Studio</p>
              </div>
           </div>

           <button 
            onClick={handleLogout}
            className="w-full py-3.5 bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-zinc-800 dark:hover:bg-white transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-zinc-200 dark:shadow-none"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-y-auto overflow-x-hidden pt-8 md:pt-16 px-4 sm:px-8 md:px-12 pb-20 relative">
        
        {/* Mobile Top Header Bar */}
        <div className="md:hidden flex justify-between items-center mb-8 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-600 rounded-lg flex items-center justify-center text-white shadow-md">
              <Palette size={18} />
            </div>
            <span className="text-sm font-black tracking-tight text-zinc-800 dark:text-white">
              Vibe<span className="text-amber-600 italic">Ross</span>
            </span>
          </div>
          
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl active:scale-95 transition-transform"
            title="Open Menu"
          >
            <Menu size={20} />
          </button>
        </div>
        
        {/* Background Blobs for Zen Vibe */}
        <div className="absolute top-[20%] right-[-5%] w-[40%] h-[40%] bg-amber-200/10 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="max-w-5xl mx-auto">
          {activeTab === 'gallery' ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-12"
            >
              {/* Header / Greeting */}
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter mb-2 italic">
                    Welcome back, <span className="text-amber-600">{artistName}</span>.
                  </h1>
                  <p className="text-base sm:text-lg md:text-xl text-zinc-400 font-medium">Ready to create another masterpiece?</p>
                </div>

                <Link 
                  to="/canvas"
                  className="flex items-center gap-3 px-8 py-4 bg-amber-600 text-white font-black rounded-2xl hover:bg-amber-700 transition-all shadow-xl shadow-amber-600/20 active:scale-95 group"
                >
                  <Plus size={22} className="group-hover:rotate-90 transition-transform duration-300" />
                  Create New Canvas
                </Link>
              </header>

              {/* Gallery Section */}
              <section>
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-8 h-8 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                    <Gallery size={18} />
                  </div>
                  <h2 className="text-xl font-black tracking-tight uppercase italic text-zinc-300">My Collection</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {loading ? (
                    // Loading skeletons
                    [...Array(3)].map((_, i) => (
                      <div key={i} className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-800 animate-pulse rounded-[2.5rem]"></div>
                    ))
                  ) : drawings.length > 0 ? (
                    drawings.map((project) => (
                      <motion.div 
                        key={project.id}
                        whileHover={{ y: -8 }}
                        className="bg-white dark:bg-[#1a1a1a] border border-zinc-100 dark:border-zinc-800 rounded-[2.5rem] overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-amber-900/5 transition-all group"
                      >
                        <div className="aspect-[4/3] bg-zinc-50 relative overflow-hidden">
                          <img 
                            src={project.image_url} 
                            alt={project.title} 
                            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-center justify-center backdrop-blur-[4px]">
                             <Link 
                              to={`/canvas/${project.id}`} 
                              className="px-8 py-3 bg-white text-zinc-900 font-black rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
                             >
                               <Paintbrush size={18} />
                               Continue
                             </Link>
                          </div>
                        </div>
                        <div className="p-8 relative">
                          <div className="flex justify-between items-start mb-1">
                            <h3 className="font-black text-xl tracking-tight truncate flex-1">{project.title}</h3>
                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => {
                                  setEditingDrawing(project);
                                  setNewTitle(project.title);
                                }}
                                className="p-1.5 text-zinc-300 hover:text-amber-600 transition-colors"
                                title="Rename"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button 
                                onClick={() => setDeletingDrawing(project)}
                                className="p-1.5 text-zinc-300 hover:text-red-500 transition-colors"
                                title="Delete"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-widest">
                            <Calendar size={14} />
                            {new Date(project.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="col-span-full py-20 text-center">
                       <p className="text-zinc-400 font-medium italic">No masterpieces yet. Let's paint something!</p>
                    </div>
                  )}
                </div>
              </section>

              {/* Inspiration Card */}
              <div className="bg-amber-600 dark:bg-amber-750 rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-12 text-white relative overflow-hidden shadow-2xl shadow-amber-600/20 flex flex-col md:flex-row items-center gap-8">
                 <div className="relative z-10 flex-1">
                    <h4 className="text-3xl font-black italic mb-4 tracking-tighter">Ross's Studio Wisdom</h4>
                    <p className="text-xl text-amber-100 leading-relaxed italic opacity-90 max-w-xl">
                      "There are no mistakes, just happy accidents. We don't make mistakes, we have happy accidents."
                    </p>
                 </div>
                 <div className="relative z-10 w-24 h-24 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                    <Palette size={40} className="text-white" />
                 </div>
                 <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-amber-500/50 rounded-full blur-3xl"></div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-2xl"
            >
              <div className="flex items-center gap-3 mb-12">
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <Settings size={22} />
                </div>
                <h2 className="text-4xl font-black tracking-tighter italic">Studio Settings</h2>
              </div>

              <div className="bg-white dark:bg-[#121212] border border-zinc-100 dark:border-zinc-800 rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-10 shadow-xl shadow-zinc-200/20 dark:shadow-none space-y-8">
                <div className="space-y-3">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">Artist Name</label>
                  <div className="relative group">
                    <UserIcon className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-amber-600 transition-colors" size={20} />
                    <input 
                      type="text" 
                      readOnly
                      value={artistName}
                      className="w-full bg-zinc-50 dark:bg-zinc-900 border border-transparent rounded-[1.5rem] py-4 pl-14 pr-6 text-sm font-bold text-zinc-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">Studio Email</label>
                  <input 
                    type="email" 
                    readOnly
                    value={user?.email || ''}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-transparent rounded-[1.5rem] py-4 px-6 text-sm font-bold text-zinc-400 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-3 pt-4">
                  <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1 flex justify-between">
                    <span>VibeRoss Master Volume</span>
                    <span className="text-amber-600">{Math.round(volume * 100)}%</span>
                  </label>
                  <div className="px-2">
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05"
                      value={volume}
                      onChange={(e) => setVolume(parseFloat(e.target.value))}
                      className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-600"
                    />
                  </div>
                </div>

                <div className="pt-8 border-t border-zinc-50 dark:border-zinc-800 space-y-4">
                   {/* Voice Toggle */}
                   <div className="flex items-center justify-between p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-[2rem]">
                      <div className="flex items-center gap-4">
                         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${voiceEnabled ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 'bg-white dark:bg-zinc-800 text-zinc-300'}`}>
                            {voiceEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
                         </div>
                         <div>
                            <p className="font-black text-sm dark:text-white">VibeRoss Audio Feedback</p>
                            <p className="text-xs text-zinc-400 font-medium">Toggles real-time AI speech</p>
                         </div>
                      </div>
                      <button 
                        onClick={() => setVoiceEnabled(!voiceEnabled)}
                        className={`w-14 h-7 rounded-full transition-all relative ${voiceEnabled ? 'bg-amber-600 shadow-lg shadow-amber-600/30' : 'bg-zinc-200 dark:bg-zinc-700'}`}
                      >
                         <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all shadow-md ${voiceEnabled ? 'left-8' : 'left-1'}`}></div>
                      </button>
                   </div>

                   {/* Theme Toggle */}
                   <div className="flex items-center justify-between p-6 bg-zinc-50 dark:bg-zinc-900/50 rounded-[2rem]">
                      <div className="flex items-center gap-4">
                         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${theme === 'dark' ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'bg-white text-zinc-300'}`}>
                            {theme === 'dark' ? <Moon size={24} /> : <Sun size={24} />}
                         </div>
                         <div>
                            <p className="font-black text-sm dark:text-white">Studio Theme</p>
                            <p className="text-xs text-zinc-400 font-medium">Switch between Light and Dark mode</p>
                         </div>
                      </div>
                      <button 
                        onClick={toggleTheme}
                        className={`w-14 h-7 rounded-full transition-all relative ${theme === 'dark' ? 'bg-indigo-600 shadow-lg shadow-indigo-600/30' : 'bg-zinc-200'}`}
                      >
                         <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all shadow-md ${theme === 'dark' ? 'left-8' : 'left-1'}`}></div>
                      </button>
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Custom Modals */}
        <AnimatePresence>
          {/* Rename Modal */}
          {editingDrawing && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-white/40 dark:bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] shadow-2xl max-w-md w-full"
              >
                <h3 className="text-2xl font-black italic mb-6 tracking-tight">Rename Masterpiece</h3>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-zinc-400 uppercase tracking-widest ml-1">New Title</label>
                    <input 
                      type="text" 
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      autoFocus
                      className="w-full bg-zinc-50 dark:bg-zinc-800/50 border border-transparent rounded-2xl py-4 px-6 text-sm font-bold focus:outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-amber-100 dark:focus:border-amber-900/30 transition-all dark:text-white"
                    />
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setEditingDrawing(null)}
                      className="flex-1 py-4 text-zinc-400 font-bold hover:text-zinc-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleRename}
                      disabled={isActionLoading}
                      className="flex-1 py-4 bg-amber-600 text-white font-black rounded-2xl shadow-xl shadow-amber-600/20 hover:bg-amber-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isActionLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Save Title'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Delete Modal */}
          {deletingDrawing && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-white/40 dark:bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 p-10 rounded-[3rem] shadow-2xl max-w-md w-full"
              >
                <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-3xl flex items-center justify-center mb-6">
                  <Trash2 size={32} />
                </div>
                <h3 className="text-2xl font-black italic mb-2 tracking-tight">Delete Drawing?</h3>
                <p className="text-zinc-400 font-medium mb-8">This happy accident will be gone forever. Are you sure you want to proceed?</p>
                
                <div className="flex gap-4">
                  <button 
                    onClick={() => setDeletingDrawing(null)}
                    className="flex-1 py-4 text-zinc-400 font-bold hover:text-zinc-600 transition-colors"
                  >
                    Keep it
                  </button>
                  <button 
                    onClick={handleDelete}
                    disabled={isActionLoading}
                    className="flex-1 py-4 bg-red-500 text-white font-black rounded-2xl shadow-xl shadow-red-500/20 hover:bg-red-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isActionLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Delete Forever'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default StudioDashboard;

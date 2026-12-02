import React, { useEffect, useRef, useState } from 'react';
import { Camera, Paintbrush, PenTool, Check, Palette, Menu, X } from 'lucide-react';
import { interpolatePoints, PigmentProfile } from '../lib/brushPhysics'; 
import { MixingModal } from '../components/MixingModal';
import { Navbar } from '../components/Navbar';
import { MentorCharacter } from '../components/MentorCharacter';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { addDoc, collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseClient';
import { useNavigate, useParams } from 'react-router-dom';

const SYSTEM_INSTRUCTION = `
You are 'AI Bob Ross', a gentle and poetic art mentor. 

[Visual Analysis]: Analyze the entire canvas as a whole composition. 
1. Harmonize the Scene: Mention how the overall colors, shapes, or elements are working together.
2. Poetic Advice: Offer a soothing tip on how they can balance, blend, or enhance their painting as a whole (e.g., adding depth to the background, blending the sky, or adding happy little highlights).
3. Creative Spark: Suggest one brand new element that would beautifully complete this landscape or world.

[The Ross-ism]: Use signature phrases, varying your vocabulary using: 'happy little accidents', 'the joy of painting', 'a thin paint sticks to a thick paint', or 'just a whisper of color'. Do NOT over-use 'everyone needs a friend'.

[Constraint]: Keep your response to exactly 2-3 soothing sentences.
[Audio Cues]: Start sentences with bracketed emotional cues like [Warmly] or [Encouragingly] for voice integration.
`;

const COLORS = [
  { name: 'Black', hex: '#000000' },
  { name: 'Titanium White', hex: '#FFFFFF' },
  { name: 'Burnt Umber', hex: '#4A3018' },
  { name: 'Red', hex: '#E32636' },
  { name: 'Yellow', hex: '#FFF600' },
  { name: 'Blue', hex: '#000F89' }
];

const INIT_PALETTE: PigmentProfile[] = COLORS.map(c => ({
  id: c.name,
  name: c.name,
  hex: c.hex
}));

type BrushType = '2inch' | 'script';

export default function CanvasPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [palette, setPalette] = useState<PigmentProfile[]>(INIT_PALETTE);
  const [activeProfile, setActiveProfile] = useState<PigmentProfile>(INIT_PALETTE[0]);
  
  const [brushType, setBrushType] = useState<BrushType>('2inch');
  const [brushSize, setBrushSize] = useState<number>(12);
  const [snapshotFeedback, setSnapshotFeedback] = useState("");
  const [bobRossMessage, setBobRossMessage] = useState("Waiting for your first happy accident...");
  const [showMixingModal, setShowMixingModal] = useState(false);
  const [isCritiqueLoading, setIsCritiqueLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [pendingWelcome, setPendingWelcome] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    const saved = localStorage.getItem('vibeross_volume');
    return saved !== null ? parseFloat(saved) : 0.5;
  });
  const volumeRef = useRef(volume);

  useEffect(() => {
    volumeRef.current = volume;
    localStorage.setItem('vibeross_volume', volume.toString());
  }, [volume]);

  const speakWithBrowserTTS = (text: string, onEndCallback?: () => void) => {
    const cleanText = text.replace(/\[.*?\]/g, '').trim();

    // Check if TTS is supported, active, and unmuted
    const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const isMuted = volumeRef.current === 0;

    if (!hasTTS || isMuted) {
      // Simulate speaking: word-length based visual overlay so he animates even when silent!
      setIsSpeaking(true);
      
      const wordsCount = cleanText.split(/\s+/).length;
      // 2.5 words per second (Bob's slow speed)
      const duration = Math.max(2000, Math.min(12000, (wordsCount / 2.5) * 1000));
      
      setTimeout(() => {
        setIsSpeaking(false);
        if (onEndCallback) onEndCallback();
      }, duration);
      return;
    }

    // TTS is active and unmuted
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    utterance.rate = 0.75; 
    utterance.pitch = 0.85; 
    utterance.volume = volumeRef.current;
    
    const speak = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => 
        v.name.includes('Google US English Male') || 
        v.name.includes('Natural') || 
        v.name.includes('Male')
      );
      if (preferredVoice) utterance.voice = preferredVoice;
      window.speechSynthesis.speak(utterance);
    };

    setIsSpeaking(true);

    utterance.onstart = () => setIsSpeaking(true);
    
    const handleEnd = () => {
      setIsSpeaking(false);
      if (onEndCallback) {
        onEndCallback();
      }
    };
    
    utterance.onend = handleEnd;
    utterance.onerror = handleEnd;

    // Backup safety timer just in case browser speechSynthesis drops/fails to trigger events!
    const wordsCount = cleanText.split(/\s+/).length;
    const safetyTimeout = setTimeout(() => {
      handleEnd();
    }, Math.max(5000, (wordsCount / 2) * 1000));

    // Clear backup timer if speech synthesis finishes naturally
    utterance.onend = (e) => {
      clearTimeout(safetyTimeout);
      handleEnd();
    };
    utterance.onerror = (e) => {
      clearTimeout(safetyTimeout);
      handleEnd();
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = speak;
    } else {
      speak();
    }
  };

  const strokeCountRef = useRef(0);
  const lastCritiqueStrokeCountRef = useRef(0);
  const isCritiqueLoadingRef = useRef(false);
  const hasInitialWelcomeRef = useRef(false);
  const brushEngineRef = useRef<any>(null); // To hold our physics engine
  const critiqueTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const encouragementTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingNewRef = useRef(false);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set fixed high-res dimensions
    canvas.width = 1024;
    canvas.height = 768;

    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;

    // Fill with canvas "gesso" (white/off-white)
    context.fillStyle = '#fcfcf0';
    context.fillRect(0, 0, canvas.width, canvas.height);

    contextRef.current = context;

    // Initialize Brush Engine
    import('../lib/brushPhysics').then(({ BrushEngine }) => {
      brushEngineRef.current = new BrushEngine(context, canvas.width, canvas.height);
      brushEngineRef.current.setColor(activeProfile);
      brushEngineRef.current.setBrushType(brushType, brushSize);
    });

  }, []); // Run once on mount

  // Sync brush settings to engine when they change
  useEffect(() => {
    if (!brushEngineRef.current) return;
    brushEngineRef.current.setColor(activeProfile);
    brushEngineRef.current.setBrushType(brushType, brushSize);
  }, [activeProfile, brushType, brushSize]);

  // Self-scheduling critique loop that triggers exactly 1.5 minutes (90s) AFTER Bob finishes talking
  const scheduleNextCycle = () => {
    // Clear any pending timeouts first
    if (critiqueTimeoutRef.current) clearTimeout(critiqueTimeoutRef.current);
    if (encouragementTimeoutRef.current) clearTimeout(encouragementTimeoutRef.current);

    const encouragementPhrases = [
      "[Warmly] You're doing wonderfully. Just let it happen.",
      "[Encouragingly] Happy little strokes. That's all it takes.",
      "[Gently] Just follow your heart.",
      "[Warmly] There are no mistakes, just happy accidents.",
      "[Encouragingly] Keep it up, you're building a world.",
      "[Gently] Take your time, let the canvas speak to you.",
      "[Warmly] That's it, gentle and easy.",
      "[Encouragingly] Beautiful. Absolutely beautiful.",
    ];

    // 1. Schedule next AI critique in 90 seconds
    critiqueTimeoutRef.current = setTimeout(() => {
      askBobRoss();
    }, 90000);

    // 2. Schedule a random ambient phrase to check in (between 10s and 75s inside the 90s window)
    const randomDelay = Math.floor(Math.random() * 65000) + 10000;
    encouragementTimeoutRef.current = setTimeout(() => {
      if (!isCritiqueLoadingRef.current && hasInitialWelcomeRef.current) {
        const rawPhrase = encouragementPhrases[Math.floor(Math.random() * encouragementPhrases.length)];
        const cleanPhrase = rawPhrase.replace(/\[.*?\]/g, '').trim();
        
        setBobRossMessage(cleanPhrase);
        speakWithBrowserTTS(rawPhrase); // Chime only, does not reset next cycle
      }
    }, randomDelay);
  };

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      if (critiqueTimeoutRef.current) clearTimeout(critiqueTimeoutRef.current);
      if (encouragementTimeoutRef.current) clearTimeout(encouragementTimeoutRef.current);
    };
  }, []);
  useEffect(() => {
    if (id) {
      if (isSavingNewRef.current) {
        // Skip loading since we just saved it and already have it on our canvas!
        isSavingNewRef.current = false;
        return;
      }
      loadDrawing(id);
    }
  }, [id]);

  const loadDrawing = async (drawingId: string) => {
    try {
      const snap = await getDoc(doc(db, 'drawings', drawingId));
      if (!snap.exists()) return;
      const data = snap.data();
      if (data && canvasRef.current) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          contextRef.current?.drawImage(img, 0, 0);
        };
        img.src = data.image_url;
        setConversationHistory(data.conversation_history || []);
        if (data.conversation_history && data.conversation_history.length > 0) {
          hasInitialWelcomeRef.current = true;
          const artistName = user?.displayName || user?.email?.split('@')[0] || 'Artist';
          const rawWelcome = `[Warmly] Welcome back, ${artistName}! It's so good to see you again. I've been looking forward to seeing you add some more happy little details to this world we're building.`;
          const cleanWelcome = rawWelcome.replace(/\[.*?\]/g, '').trim();
          setBobRossMessage(cleanWelcome);
          setPendingWelcome(rawWelcome);
        }
      }
    } catch (error) {
      console.error('Error loading drawing:', error);
    }
  };

  // Use refs or coordinate getters for drawing to avoid issues with standard states
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    let clientX, clientY;

    if ('touches' in e) {
      // Touch event
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      // Mouse event
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    // Scale coordinates to account for any CSS scaling
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!brushEngineRef.current) return;

    // Handle pending welcome back greeting
    if (pendingWelcome) {
      speakWithBrowserTTS(pendingWelcome, () => {
        scheduleNextCycle();
      });
      setPendingWelcome(null); // Clear after speaking
    }

    // Trigger initial welcome after 1 second of the first interaction (for new canvases)
    if (!hasInitialWelcomeRef.current && !isCritiqueLoadingRef.current) {
      setTimeout(() => {
        const artistName = user?.displayName || user?.email?.split('@')[0] || 'Artist';
        const rawGreeting = `[Warmly] Welcome to your happy little space, ${artistName}. It's so good to have you here in our studio today. Grab your brush, find a comfortable spot, and let's together create some happy little details in this world we're building.`;
        const cleanGreeting = rawGreeting.replace(/\[.*?\]/g, '').trim();
        
        setBobRossMessage(cleanGreeting);
        speakWithBrowserTTS(rawGreeting, () => {
          scheduleNextCycle();
        });
        
        // Align baseline stroke count so the next AI critique counts from this point onwards
        lastCritiqueStrokeCountRef.current = strokeCountRef.current;
      }, 1000);
      hasInitialWelcomeRef.current = true; // Set to true so we don't trigger more timeouts
    }

    const { x, y } = getCoordinates(e);
    brushEngineRef.current.startStroke(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!brushEngineRef.current || !brushEngineRef.current.isDrawing) return;

    const { x, y } = getCoordinates(e);
    brushEngineRef.current.continueStroke(x, y);
  };

  const stopDrawing = () => {
    if (!brushEngineRef.current) return;
    if (brushEngineRef.current.isDrawing) {
      strokeCountRef.current += 1;
    }
    brushEngineRef.current.endStroke();
  };

  const exportCanvasForFirestore = (canvas: HTMLCanvasElement): string => {
    // Keep image data well under Firestore's 1 MB document size limit
    const webp = canvas.toDataURL('image/webp', 0.85);
    if (webp.length < 850_000) return webp;
    return canvas.toDataURL('image/jpeg', 0.75);
  };

  const saveDrawing = async () => {
    if (!canvasRef.current || !user) return;
    
    try {
      setIsSaving(true);
      setSnapshotFeedback("Saving to your studio...");
      
      const imageUrl = exportCanvasForFirestore(canvasRef.current);
      
      if (id) {
        // Update existing drawing
        await updateDoc(doc(db, 'drawings', id), {
          image_url: imageUrl,
          conversation_history: conversationHistory,
          updated_at: new Date().toISOString(),
        });
      } else {
        // Insert new drawing
        isSavingNewRef.current = true;
        const docRef = await addDoc(collection(db, 'drawings'), {
          title: `Untitled Masterpiece ${new Date().toLocaleDateString()}`,
          image_url: imageUrl,
          user_id: user.uid,
          conversation_history: conversationHistory,
          created_at: new Date().toISOString(),
        });

        navigate(`/canvas/${docRef.id}`, { replace: true });
      }
      
      setSnapshotFeedback("Masterpiece saved!");
      setTimeout(() => {
        setSnapshotFeedback("");
      }, 2000);
      
    } catch (error: any) {
      console.error('Error saving drawing:', error);
      isSavingNewRef.current = false;
      setSnapshotFeedback("Failed to save!");
      setTimeout(() => setSnapshotFeedback(""), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const getCanvasSnapshot = () => {
    if (!canvasRef.current) return;
    const base64Img = canvasRef.current.toDataURL('image/png');
    console.log('--- Canvas Snapshot (Base64) ---');
    console.log(base64Img);
    
    setSnapshotFeedback("Snapshot saved to console!");
    setTimeout(() => setSnapshotFeedback(""), 3000);
  };

  const askBobRoss = async () => {
    if (!canvasRef.current || isCritiqueLoadingRef.current) return;
    
    // 0. Check if the user has added enough new strokes (10+)
    // Bypass if it's the very first welcome
    const newStrokes = strokeCountRef.current - lastCritiqueStrokeCountRef.current;
    if (newStrokes < 10) {
      console.log(`Bob is watching... (${newStrokes}/10 new strokes needed)`);
      return;
    }

    isCritiqueLoadingRef.current = true;
    setIsCritiqueLoading(true);

    // 1. Capture and downsize the canvas to save tokens
    const originalCanvas = canvasRef.current;
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    
    // Resize to 512px width (maintaining aspect ratio)
    const scale = 512 / originalCanvas.width;
    tempCanvas.width = 512;
    tempCanvas.height = originalCanvas.height * scale;
    
    tempCtx?.drawImage(originalCanvas, 0, 0, tempCanvas.width, tempCanvas.height);
    
    // Using JPEG at 0.6 quality is significantly smaller than PNG
    const imageData = tempCanvas.toDataURL('image/jpeg', 0.6);
    const base64Bytes = imageData.split(',')[1];

    try {
        const response = await fetch('/api/critique', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              contents: [{
                parts: [
                  { inlineData: { mimeType: 'image/jpeg', data: base64Bytes } },
                  { text: "Scan canvas. Name one object + tip. No welcome message." }
                ]
              }],
              systemInstruction: {
                parts: [
                  { text: SYSTEM_INSTRUCTION }
                ]
              },
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1000,
                thinkingConfig: {
                  thinkingLevel: 'MINIMAL'
                }
              }
            })
        });

        const result = await response.json();
        console.log("Full Gemini API Response:", JSON.stringify(result, null, 2));
        
        if (result.error) {
          throw new Error(result.error.message || JSON.stringify(result.error));
        }

        // 3. Update the UI message and Play Voice
        const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text || '';
        // Strip metadata tags for UI display
        const cleanText = rawText.replace(/\[.*?\]/g, '').trim();

        console.log("Bob Ross says (Raw):", rawText);
        setBobRossMessage(cleanText);

        // 4. Update Conversation History
        setConversationHistory(prev => [
          ...prev,
          { role: 'user', content: '[Visual Snapshot of Canvas]' },
          { role: 'assistant', content: cleanText }
        ]);
        
        speakWithBrowserTTS(rawText, () => {
          scheduleNextCycle();
        });
        
        // 4. Update the stroke marker and initial flag
        lastCritiqueStrokeCountRef.current = strokeCountRef.current;
        hasInitialWelcomeRef.current = true;

    } catch (error: any) {
        console.error("The Brain is offline:", error);
        if (error.message && error.message.includes("429")) {
          setBobRossMessage("Bob is taking a little breather to clean his brushes! He'll be back in a minute.");
        }
        // Recover and schedule the next attempt so the loop doesn't get stuck!
        scheduleNextCycle();
    } finally {
        isCritiqueLoadingRef.current = false;
        setIsCritiqueLoading(false);
    }
  };

  return (
    <div className="w-screen h-screen bg-[#FDFCF9] dark:bg-[#0a0a0a] text-zinc-800 dark:text-zinc-100 flex overflow-hidden font-sans relative select-none transition-colors duration-500">
      <Navbar />
      
      {/* Mobile Control Panel Toggle */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="md:hidden fixed bottom-6 right-6 z-40 w-14 h-14 bg-amber-500 hover:bg-amber-600 text-white rounded-full flex items-center justify-center shadow-2xl active:scale-95 transition-all"
      >
        <Menu size={24} />
      </button>

      {/* Backdrop for Mobile Sidebar */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-30 transition-opacity duration-300"
        />
      )}

      {/* Sidebar */}
      <aside className={`w-72 h-full bg-white dark:bg-[#121212] border-r border-zinc-100 dark:border-zinc-800 flex flex-col p-8 pt-28 z-40 shadow-xl flex-shrink-0 transition-all duration-300 fixed inset-y-0 left-0 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        
        {/* Mobile Close Button */}
        <button 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden absolute top-6 right-6 w-8 h-8 bg-zinc-50 dark:bg-zinc-800 text-zinc-400 rounded-full flex items-center justify-center active:scale-95 transition-transform"
        >
          <X size={16} />
        </button>

        {/* Header (Simplified since we have Navbar) */}
        <div className="mb-8">
          <h2 className="text-[11px] font-black text-amber-600 uppercase tracking-[0.2em]">Studio Editor</h2>
          <p className="text-[10px] text-zinc-400 uppercase mt-1">Creative Mode Active</p>
        </div>

        {/* Tools Section */}
        <div className="space-y-8 flex-1 overflow-y-auto overflow-x-hidden pr-2 pb-6">
          
          {/* Brushes */}
          <section>
            <h2 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-4">Brushes</h2>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => { setBrushType('2inch'); setBrushSize(40); }}
                className={`flex flex-col items-center justify-center p-4 rounded-2xl transition-all border-2 ${
                  brushType === '2inch' 
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-700 dark:text-amber-400 shadow-md shadow-amber-200/50' 
                    : 'bg-zinc-50 dark:bg-zinc-900 border-transparent text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <div className={`w-10 h-10 mb-2 flex items-center justify-center rounded-xl transition-colors ${
                   brushType === '2inch' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-zinc-800 text-zinc-300 dark:text-zinc-600 shadow-sm'
                }`}>
                  <Paintbrush size={20} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-tight">2-Inch</span>
              </button>
              
              <button
                onClick={() => { setBrushType('script'); setBrushSize(6); }}
                className={`flex flex-col items-center justify-center p-4 rounded-2xl transition-all border-2 ${
                  brushType === 'script' 
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-700 dark:text-amber-400 shadow-md shadow-amber-200/50' 
                    : 'bg-zinc-50 dark:bg-zinc-900 border-transparent text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                 <div className={`w-10 h-10 mb-2 flex items-center justify-center rounded-xl transition-colors ${
                   brushType === 'script' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-zinc-800 text-zinc-300 dark:text-zinc-600 shadow-sm'
                }`}>
                  <PenTool size={20} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-tight">Script</span>
              </button>
            </div>
          </section>

          {/* Size Slider */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <label htmlFor="size-slider" className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                Stroke Width
              </label>
              <span className="text-[10px] text-amber-200/60 font-mono uppercase tracking-tighter">{brushSize}px</span>
            </div>
            <input
              id="size-slider"
              type="range"
              min="1"
              max="100"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-600 focus:outline-none"
            />
          </section>

          {/* Palette */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">The Palette</h2>
              <button 
                onClick={() => setShowMixingModal(true)}
                className="text-[10px] bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-600 dark:text-amber-400 px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 transition-colors border border-amber-200 dark:border-amber-900/30"
              >
                <Palette size={12} /> Mix
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {palette.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => setActiveProfile(profile)}
                  className="relative flex items-center justify-center group"
                  title={profile.name}
                >
                  <div 
                    className={`w-11 h-11 rounded-2xl border-2 cursor-pointer transition-all ${
                      activeProfile.id === profile.id
                        ? 'border-amber-600 scale-110 shadow-lg'
                        : 'border-white dark:border-zinc-800 hover:border-zinc-200 dark:hover:border-zinc-700'
                    }`}
                    style={{ backgroundColor: profile.hex }}
                  />
                  {profile.physicsData && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border border-zinc-900 pointer-events-none shadow" title="Mixed Pigment" />
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>


        {/* Footer Actions */}
        <div className="mt-auto pt-6 flex flex-col gap-3 relative">
            
            {/* Volume Control */}
            <div className="flex flex-col gap-1 px-1 mb-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex justify-between">
                <span>VibeRoss Volume</span>
                <span>{Math.round(volume * 100)}%</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
            </div>

            <button
              onClick={saveDrawing}
              disabled={isSaving}
              className="w-full py-4 bg-amber-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-amber-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-lg shadow-amber-600/20 disabled:opacity-50"
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <Check size={14} />
                  Save Masterpiece
                </>
              )}
            </button>

            <button
              onClick={getCanvasSnapshot}
              className="w-full py-4 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-zinc-800 dark:hover:bg-white transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-lg shadow-zinc-200 dark:shadow-none"
            >
              <Camera size={14} />
              Technical Snapshot
            </button>
           
           {snapshotFeedback && (
             <p className="absolute -top-6 left-0 w-full text-[10px] text-center tracking-wider text-amber-500 uppercase font-medium animate-in fade-in zoom-in duration-300">
               {snapshotFeedback}
             </p>
           )}
        </div>
      </aside>

      {/* Main Canvas Area */}
      <main className="flex-1 flex flex-col items-center justify-center relative p-12 bg-transparent overflow-hidden">
        
        {/* Easel Stand (Light Wood Edition) - Hidden on mobile, beautiful on desktop */}
        
        {/* Center post */}
        <div className="hidden md:block absolute top-[20px] bottom-[20px] w-[36px] bg-[#dabd9c] shadow-[inset_4px_0_10px_rgba(255,255,255,0.4),inset_-4px_0_10px_rgba(0,0,0,0.1),2px_0_10px_rgba(0,0,0,0.3)] z-0 flex justify-center border-x-2 border-[#c7a988]">
          {/* Wood grain line */}
          <div className="w-[1px] h-full bg-[#c7a988] opacity-40"></div>
        </div>
 
        {/* Top Crossbar (Behind) */}
        <div className="hidden md:block absolute w-[440px] h-[36px] bg-[#dabd9c] shadow-[inset_0_4px_6px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(0,0,0,0.1),0_5px_10px_rgba(0,0,0,0.2)] left-[50%] top-[120px] transform -translate-x-[50%] z-0 border-y-2 border-[#c7a988] flex flex-col justify-center">
            <div className="w-full h-[1px] bg-[#c7a988] opacity-30"></div>
        </div>
 
        {/* Lower Crossbar (Behind) */}
        <div className="hidden md:block absolute w-[480px] h-[48px] bg-[#dabd9c] shadow-[inset_0_4px_6px_rgba(255,255,255,0.3),inset_0_-4px_6px_rgba(0,0,0,0.1),0_5px_10px_rgba(0,0,0,0.2)] left-[50%] bottom-[120px] transform -translate-x-[50%] z-0 border-y-2 border-[#c7a988] flex flex-col justify-center">
            <div className="w-full h-[1px] bg-[#c7a988] opacity-30 mb-2"></div>
            <div className="w-full h-[1px] bg-[#c7a988] opacity-30"></div>
        </div>
        
        {/* Left Leg */}
        <div className="hidden md:block absolute w-[36px] h-[1200px] bg-[#dabd9c] shadow-[inset_4px_0_10px_rgba(255,255,255,0.4),inset_-4px_0_10px_rgba(0,0,0,0.1),5px_10px_15px_rgba(0,0,0,0.4)] border-x-2 border-[#c7a988] left-[50%] top-[40px] transform -translate-x-[180px] origin-top rotate-[10deg] z-10 flex justify-center">
          <div className="w-[1px] h-full bg-[#c7a988] opacity-40"></div>
        </div>
        
        {/* Right Leg */}
        <div className="hidden md:block absolute w-[36px] h-[1200px] bg-[#dabd9c] shadow-[inset_4px_0_10px_rgba(255,255,255,0.4),inset_-4px_0_10px_rgba(0,0,0,0.1),-5px_10px_15px_rgba(0,0,0,0.4)] border-x-2 border-[#c7a988] left-[50%] top-[40px] transform translate-x-[144px] origin-top rotate-[-10deg] z-10 flex justify-center">
          <div className="w-[1px] h-full bg-[#c7a988] opacity-40"></div>
        </div>

        {/* Canvas Assembly */}
        <div className="relative z-20 flex flex-col items-center mt-2">
          
          {/* Top Clamp */}
          <div className="hidden md:flex relative w-36 h-14 bg-[#c9a784] shadow-[0_4px_10px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.2)] border border-[#a68664] rounded-sm mb-[-6px] z-30 flex-col items-center">
             <div className="w-full h-[3px] bg-[#a68664] mt-2 opacity-50"></div>
             {/* Center adjuster piece */}
             <div className="absolute -top-[50px] w-10 h-[50px] bg-[#e0c4a4] border-x border-t border-[#c7a988]"></div>
             <div className="w-12 h-8 bg-[#dabd9c] mt-1 border border-[#b89a7a] shadow-sm flex items-center justify-center">
                 <div className="w-8 h-1.5 bg-[#a68664] rounded-full"></div>
             </div>
          </div>

          {/* Canvas Component */}
          <div className="relative p-2 bg-[#dabd9c]/10 md:bg-[#dabd9c]/10 border border-[#b89a7a]/20 shadow-[0_20px_60px_rgba(0,0,0,0.6)] rounded-sm z-20 w-full md:w-[800px] max-w-[95vw] aspect-[4/3] flex flex-col">
            <div className="relative flex-grow bg-[#fcfcf0] shadow-[inset_0_0_15px_rgba(0,0,0,0.05),0_0_0_1px_rgba(0,0,0,0.1)] flex items-center justify-center overflow-hidden border-[#a68664]/50">
               <canvas
                 ref={canvasRef}
                 onMouseDown={startDrawing}
                 onMouseMove={draw}
                 onMouseUp={stopDrawing}
                 onMouseLeave={stopDrawing}
                 onTouchStart={startDrawing}
                 onTouchMove={draw}
                 onTouchEnd={stopDrawing}
                 className="bg-[#fcfcf0] block w-full h-full object-cover"
                 style={{ cursor: 'crosshair', touchAction: 'none' }}
               />
            </div>
          </div>

          {/* Bottom Canvas Shelf */}
          <div className="hidden md:flex relative w-[880px] h-14 bg-[#c9a784] shadow-[0_15px_20px_rgba(0,0,0,0.4),inset_0_4px_6px_rgba(255,255,255,0.3)] border border-[#a68664] rounded-sm mt-[-5px] z-30 flex-col items-center justify-start border-b-4 border-b-[#9e7f5e]">
             {/* Inner groove for canvas */}
             <div className="w-[96%] h-3 bg-[#b89a7a] mt-1.5 rounded-sm shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] flex justify-center">
                 <div className="w-1/2 h-[1px] bg-[#9e7f5e] mt-1 opacity-50"></div>
             </div>
             {/* Underside support block */}
             <div className="absolute -bottom-10 w-16 h-10 bg-[#b89a7a] border-x border-b border-[#9e7f5e] shadow-md rounded-b-sm flex justify-center pt-2">
                 <div className="w-8 h-8 rounded-full bg-[#9e7f5e] shadow-inner"></div>
             </div>
          </div>
        </div>

        {/* Atmosphere Overlay (Softer for Light Theme, Moody for Dark) */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_30%,rgba(253,252,249,0.8)_100%)] dark:bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.8)_100%)] z-40 transition-all duration-500"></div>
      </main>

      {/* Mixing Modal */}
      {showMixingModal && (
        <MixingModal 
          palette={palette}
          onClose={() => setShowMixingModal(false)} 
          onSaveColor={(profile) => {
             setPalette(prev => [...prev, profile]);
             setActiveProfile(profile);
          }} 
        />
      )}

        {/* VibeRoss Floating Mentor - Now Draggable */}
        <motion.div 
          drag
          dragMomentum={false}
          className="fixed bottom-12 right-12 z-50 flex items-end gap-4 pointer-events-none"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          
          {/* Chat Bubble - Manga Style */}
          <AnimatePresence>
            {isSpeaking && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8, x: 20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.8, x: 20 }}
                className="relative bg-white dark:bg-zinc-900 border-3 border-black dark:border-white rounded-[50%_50%_50%_50%/60%_60%_40%_40%] p-6 px-10 shadow-[6px_6px_0_rgba(0,0,0,1)] dark:shadow-[6px_6px_0_rgba(255,255,255,1)] max-w-xs pointer-events-auto transform transition-all duration-500 flex flex-col items-center justify-center min-w-[200px]"
              >
                {/* Header - Manga Style */}
                <div className="absolute -top-3 left-6 bg-black dark:bg-white text-white dark:text-zinc-900 text-[9px] font-black uppercase px-2 py-0.5 transform -rotate-2">
                  VibeRoss
                </div>
                
                {/* Message */}
                <p className="text-[13px] leading-tight text-black dark:text-white font-bold text-center tracking-tight">
                  {bobRossMessage}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* New Animated Mentor Character */}
          <MentorCharacter 
            isThinking={isCritiqueLoading}
            isSpeaking={isSpeaking}
          />
        </motion.div>

    </div>
  );
}


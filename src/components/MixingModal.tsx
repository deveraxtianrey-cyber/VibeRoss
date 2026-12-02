import React, { useRef, useEffect, useState } from 'react';
import { Pipette, X } from 'lucide-react';
import { BrushEngine, PigmentProfile } from '../lib/brushPhysics';
import { sampleMixingWell } from '../lib/sampler';

interface MixingModalProps {
  palette: PigmentProfile[];
  onClose: () => void;
  onSaveColor: (profile: PigmentProfile) => void;
}

export function MixingModal({ palette, onClose, onSaveColor }: MixingModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<BrushEngine | null>(null);
  const [isSampling, setIsSampling] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = 600;
    canvas.height = 400;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Fill with canvas gesso
    ctx.fillStyle = '#fcfcf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    engineRef.current = new BrushEngine(ctx, canvas.width, canvas.height);
    engineRef.current.setColor(palette[0]);
    engineRef.current.setBrushType('2inch', 30);
  }, []);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    // If sampling mode is on or alt key is pressed, sample!
    if (isSampling || ('altKey' in e && e.altKey)) {
      handleSample(e);
      setIsSampling(false);
      return;
    }

    if (!engineRef.current) return;
    const { x, y } = getCoordinates(e);
    engineRef.current.startStroke(x, y);
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!engineRef.current || !engineRef.current.isDrawing) return;
    const { x, y } = getCoordinates(e);
    engineRef.current.continueStroke(x, y);
  };

  const handleEnd = () => {
    if (!engineRef.current) return;
    engineRef.current.endStroke();
  };

  const handleSample = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    const profile = sampleMixingWell(ctx, x, y, 15); // 15px radius

    if (profile) {
      onSaveColor(profile);
      setIsSampling(false);
    } else {
      // If sampling nothing, do nothing or show toast
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#1a1a1a] border border-[#333] rounded-xl shadow-2xl p-6 w-[648px] max-w-full">
        
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-amber-100/90 text-lg tracking-wider uppercase font-light">Mixing Palette</h2>
            <p className="text-zinc-500 text-xs mt-1">Blend colors here. Hold <kbd className="bg-zinc-800 px-1.5 rounded">Alt</kbd> and click to sample and save.</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400">
             <X size={20} />
          </button>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
           {palette.map(profile => (
             <button
               key={profile.id}
               onClick={() => {
                 engineRef.current?.setColor(profile);
                 setIsSampling(false);
               }}
               className="w-8 h-8 flex-shrink-0 rounded-full border border-zinc-700 hover:scale-110 shadow-sm transition-transform relative"
               style={{ backgroundColor: profile.hex }}
             >
                {profile.physicsData && <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full border border-zinc-900 pointer-events-none shadow" />}
             </button>
           ))}
           <div className="flex-1" />
           
           <button
             onClick={() => setIsSampling(!isSampling)}
             className={`flex gap-2 text-xs items-center justify-center px-4 py-1.5 rounded transition-all ${
               isSampling 
                 ? "bg-amber-500 text-amber-950 font-medium shadow-[0_0_12px_rgba(245,158,11,0.4)]" 
                 : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300 border border-zinc-700/50"
             }`}
           >
              <Pipette size={14} /> {isSampling ? "Click canvas to pick..." : "Sample Mix (Alt+Click)"}
           </button>
        </div>

        <div className={`relative border rounded-lg overflow-hidden bg-[#fcfcf0] ${isSampling ? 'border-amber-500/50 shadow-[0_0_0_1px_rgba(245,158,11,0.5)]' : 'border-zinc-800'}`}>
          <canvas
             ref={canvasRef}
             onMouseDown={handleStart}
             onMouseMove={handleMove}
             onMouseUp={handleEnd}
             onMouseLeave={handleEnd}
             onTouchStart={handleStart}
             onTouchMove={handleMove}
             onTouchEnd={handleEnd}
             className={`w-full aspect-[3/2] touch-none ${isSampling ? 'cursor-alias' : 'cursor-crosshair'}`}
          />
        </div>

      </div>
    </div>
  );
}

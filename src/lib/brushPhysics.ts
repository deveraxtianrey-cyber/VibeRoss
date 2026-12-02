export interface Point {
  x: number;
  y: number;
}

// 1. Kubelka-Munk Math (Optimized for real-time)
export function clampReflectance(val: number) {
  // Prevent division by zero and simulate spectral overlap
  // Increase base reflectance from 0.04 to 0.12. 
  // Pure RGB Red (255,0,0) mathematically absorbs 100% of Green/Blue, which makes it 
  // unnaturally dominant when mixed with Yellow. Real red paint reflects *some* warm/green light.
  return Math.max(0.12, val / 255.0);
}

export function getK(R: number) {
  return Math.pow(1.0 - R, 2.0) / (2.0 * R);
}

export function getR(K: number) {
  return 1.0 + K - Math.sqrt(Math.max(0, K * K + 2.0 * K));
}

// Simulates subtractive pigment mixing
export function mixSubtractive(color1: number[], color2: number[], ratio: number): number[] {
  // color arrays are [r, g, b] 0-255
  const K1 = [getK(clampReflectance(color1[0])), getK(clampReflectance(color1[1])), getK(clampReflectance(color1[2]))];
  const K2 = [getK(clampReflectance(color2[0])), getK(clampReflectance(color2[1])), getK(clampReflectance(color2[2]))];

  return mixSubtractiveK(K1, K2, ratio, color1, color2);
}

export function mixSubtractiveK(K1: number[], K2: number[], ratio: number, color1: number[], color2: number[]): number[] {
  const K_mix = [
    (1 - ratio) * K1[0] + ratio * K2[0],
    (1 - ratio) * K1[1] + ratio * K2[1],
    (1 - ratio) * K1[2] + ratio * K2[2],
  ];

  let r = getR(K_mix[0]);
  let g = getR(K_mix[1]);
  let b = getR(K_mix[2]);

  // Vibrancy Boost (compensates for true CMY spectral ranges absent in digital RGB)
  // Only boost when mixing complementary color pairs that naturally muddy in RGB
  const r1N = color1[0]/255;
  const g1N = color1[1]/255;
  const b1N = color1[2]/255;
  const r2N = color2[0]/255;
  const g2N = color2[1]/255;
  const b2N = color2[2]/255;

  // Yellow characteristic: high R, high G, low B
  const y1 = r1N * g1N * (1 - b1N);
  const y2 = r2N * g2N * (1 - b2N);
  // Blue characteristic: low R, high B
  const blue1 = (1 - r1N) * b1N;
  const blue2 = (1 - r2N) * b2N;
  // Red characteristic: high R, low G, low B
  const red1 = r1N * (1 - g1N) * (1 - b1N);
  const red2 = r2N * (1 - g2N) * (1 - b2N);

  const yellowBlueBoost = (y1 * blue2 + y2 * blue1) * 0.8;
  const redYellowBoost = (red1 * y2 + red2 * y1) * 0.6;

  const mixFactor = 1.0 - Math.abs(ratio - 0.5) * 2.0; // peak at 0.5 ratio
  const totalBoost = (yellowBlueBoost + redYellowBoost) * mixFactor;
  
  g = Math.min(1.0, g + totalBoost);

  return [Math.floor(r * 255), Math.floor(g * 255), Math.floor(b * 255)];
}

export class Bristle {
  offsetX: number;
  offsetY: number;
  tipX: number;
  tipY: number;
  vX: number = 0;
  vY: number = 0;
  stiffness: number;
  damping: number;
  load: number = 1.0;          // Paint volume remaining
  thickness: number;
  currentColor: number[];      // [r,g,b] The bristle's personal contaminated color
  currentK: number[];

  constructor(ox: number, oy: number, x: number, y: number, type: '2inch' | 'script', baseColor: number[], basePhysics: {kR: number, kG: number, kB: number} | null) {
    this.offsetX = ox;
    this.offsetY = oy;
    this.tipX = x + ox;
    this.tipY = y + oy;
    this.currentColor = [...baseColor]; // Initialize with brush reservoir color
    
    if (basePhysics) {
      this.currentK = [basePhysics.kR, basePhysics.kG, basePhysics.kB];
    } else {
      this.currentK = [getK(clampReflectance(baseColor[0])), getK(clampReflectance(baseColor[1])), getK(clampReflectance(baseColor[2]))];
    }
    
    // Vary stiffness and damping for organic feel
    if (type === '2inch') {
      this.stiffness = 0.2 + Math.random() * 0.2; 
      this.damping = 0.6 + Math.random() * 0.15;
      this.thickness = 0.5 + Math.random() * 1.5;
    } else {
      // Script liner is longer, more flexible, lower stiffness, higher damping
      this.stiffness = 0.05 + Math.random() * 0.1;
      this.damping = 0.8 + Math.random() * 0.1;
      this.thickness = 0.5 + Math.random() * 1.0;
    }
  }

  update(cursorX: number, cursorY: number, dt: number, decayRate: number) {
    // Target base position
    const targetX = cursorX + this.offsetX;
    const targetY = cursorY + this.offsetY;

    // Spring force proportional to distance from tip to base
    const ax = (targetX - this.tipX) * this.stiffness;
    const ay = (targetY - this.tipY) * this.stiffness;

    // Update velocity with damping
    this.vX = (this.vX + ax) * this.damping;
    this.vY = (this.vY + ay) * this.damping;

    // Update tip position
    this.tipX += this.vX;
    this.tipY += this.vY;

    // Deplete load based on velocity (distance traveled)
    const speed = Math.sqrt(this.vX * this.vX + this.vY * this.vY);
    this.load = Math.max(0, this.load - speed * decayRate);
  }

  // Pick up color from the canvas based on wetness/smear logic
  contaminate(canvasColor: number[], pickupRatio: number) {
    const canvasK = [getK(clampReflectance(canvasColor[0])), getK(clampReflectance(canvasColor[1])), getK(clampReflectance(canvasColor[2]))];
    this.currentColor = mixSubtractiveK(this.currentK, canvasK, pickupRatio, this.currentColor, canvasColor);
    
    // Update internal K
    this.currentK = [
      (1 - pickupRatio) * this.currentK[0] + pickupRatio * canvasK[0],
      (1 - pickupRatio) * this.currentK[1] + pickupRatio * canvasK[1],
      (1 - pickupRatio) * this.currentK[2] + pickupRatio * canvasK[2]
    ];
  }
}

export interface PigmentProfile {
  id?: string;
  name: string;
  hex: string;
  physicsData?: {
    kR: number;
    kG: number;
    kB: number;
  };
}

export class BrushEngine {
  bristles: Bristle[] = [];
  ctx: CanvasRenderingContext2D;
  canvasWidth: number;
  canvasHeight: number;
  
  baseColorRgb: number[] = [255, 255, 255]; // Reservoir Visual RGB
  basePhysics: { kR: number, kG: number, kB: number } | null = null; // Reservoir Physics

  brushType: '2inch' | 'script' = '2inch';
  brushSize: number = 12;

  
  isDrawing: boolean = false;
  lastX: number = 0;
  lastY: number = 0;

  // Track old tips for drawing continuous lines
  oldTips: { x: number, y: number }[] = [];

  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.canvasWidth = width;
    this.canvasHeight = height;
  }

  hexToRgbArr(hex: string): number[] {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
    ] : [255, 255, 255];
  }

  setColor(profile: PigmentProfile) {
    this.baseColorRgb = this.hexToRgbArr(profile.hex);
    this.basePhysics = profile.physicsData || null;

    // Reload bristles with fresh paint
    this.bristles.forEach(b => {
      b.load = 1.0;
      b.currentColor = [...this.baseColorRgb];
      if (this.basePhysics) {
        b.currentK = [this.basePhysics.kR, this.basePhysics.kG, this.basePhysics.kB];
      } else {
        b.currentK = [
          getK(clampReflectance(this.baseColorRgb[0])), 
          getK(clampReflectance(this.baseColorRgb[1])), 
          getK(clampReflectance(this.baseColorRgb[2]))
        ];
      }
    });
  }

  setBrushType(type: '2inch' | 'script', size: number) {
    this.brushType = type;
    this.brushSize = size;
  }

  startStroke(x: number, y: number) {
    this.isDrawing = true;
    this.lastX = x;
    this.lastY = y;
    
    // Generate bristles
    this.bristles = [];
    this.oldTips = [];
    
    const numBristles = this.brushType === '2inch' ? Math.floor(this.brushSize * 3) : Math.floor(this.brushSize * 2);
    
    for (let i = 0; i < numBristles; i++) {
      let ox = 0, oy = 0;
      
      if (this.brushType === '2inch') {
        // Square spread
        ox = (Math.random() - 0.5) * this.brushSize;
        oy = (Math.random() - 0.5) * (this.brushSize * 0.2); // Flatter profile
      } else {
        // Script liner: circular tight spread
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * (this.brushSize / 2);
        ox = Math.cos(angle) * radius;
        oy = Math.sin(angle) * radius;
      }
      
      this.bristles.push(new Bristle(ox, oy, x, y, this.brushType, this.baseColorRgb, this.basePhysics));
      this.oldTips.push({ x: x + ox, y: y + oy });
    }
  }

  getCanvasColorCenter(x: number, y: number): number[] | null {
    // Bounds check
    if (x < 0 || y < 0 || x >= this.canvasWidth || y >= this.canvasHeight) return null;
    
    // Reading 1 pixel from canvas is relatively safe per-frame compared to large buffers
    const imgData = this.ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    // Assuming off-white backgrounds are basically "empty"/dry in this context
    // If it's mostly bright, we don't contaminate as much to preserve vibrancy
    return [imgData[0], imgData[1], imgData[2]];
  }

  continueStroke(x: number, y: number) {
    if (!this.isDrawing) return;

    // Interpolation for continuity
    const dist = Math.hypot(x - this.lastX, y - this.lastY);
    const steps = Math.max(1, Math.floor(dist / 3)); // step every 3 pixels

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const currX = this.lastX + (x - this.lastX) * t;
      const currY = this.lastY + (y - this.lastY) * t;

      this.stepPhysics(currX, currY);
    }

    this.lastX = x;
    this.lastY = y;
  }

  stepPhysics(cursorX: number, cursorY: number) {
    const decayRate = this.brushType === '2inch' ? 0.0012 : 0.0006;

    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    // 2. Wetness & Smear Logic 
    // Sample the center of the brush once per frame to save performance rather than sampling per bristle
    const canvasColor = this.getCanvasColorCenter(cursorX, cursorY);

    for (let i = 0; i < this.bristles.length; i++) {
      const bristle = this.bristles[i];
      const oldTip = this.oldTips[i];

      // Update physics
      bristle.update(cursorX, cursorY, 1, decayRate);

      // If dragging over existing paint
      if (canvasColor && bristle.load > 0) {
        // Simple wetness sim: if canvas is non-white (ignoring the #fcfcf0 gesso background)
        const isNotBlank = !(canvasColor[0] > 250 && canvasColor[1] > 250 && canvasColor[2] > 235);
        if (isNotBlank) {
           // Pickup ratio dictated by brush load (low load = more susceptible to canvas color)
           // Boosted the base pickup to 0.02 and scaling pickup so Red over Yellow scrubs well.
           const pickupRatio = 0.02 + 0.1 * (1.0 - bristle.load); 
           bristle.contaminate(canvasColor, pickupRatio);
        }
      }

      if (bristle.load > 0) {
        // Modulate alpha by load and speed
        const speed = Math.hypot(bristle.vX, bristle.vY);
        
        // Simulate canvas "tooth": bristles with low load and high speed skip more
        // This causes the noticeable "dry brush" break apart effect
        const skipProbability = (speed * 0.02) / Math.max(0.1, bristle.load);
        const toothGrip = Math.random() > skipProbability ? 1 : 0.0;
        
        // Smooth exponential fade out curve rather than a harsh cutoff
        const loadAlpha = Math.pow(bristle.load, 1.2); 
        const alpha = loadAlpha * toothGrip * (this.brushType === '2inch' ? 0.2 : 0.5);

        if (alpha > 0.01) {
          this.ctx.beginPath();
          this.ctx.strokeStyle = `rgba(${bristle.currentColor[0]}, ${bristle.currentColor[1]}, ${bristle.currentColor[2]}, ${alpha})`;
          this.ctx.lineWidth = bristle.thickness;
          this.ctx.moveTo(oldTip.x, oldTip.y);
          this.ctx.lineTo(bristle.tipX, bristle.tipY);
          this.ctx.stroke();
        }
      }

      // Store new tip position
      oldTip.x = bristle.tipX;
      oldTip.y = bristle.tipY;
    }
  }

  endStroke() {
    this.isDrawing = false;
  }
}

// Dummy export for the App.tsx import
export function interpolatePoints() {}


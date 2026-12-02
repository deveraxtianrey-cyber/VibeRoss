import { clampReflectance, getK, getR } from './brushPhysics';

export interface PigmentProfile {
  id: string;
  name: string;
  hex: string;
  physicsData: {
    kR: number;
    kG: number;
    kB: number;
  };
}

export function sampleMixingWell(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number
): PigmentProfile | null {
  // Read an area of pixels
  const startX = Math.floor(Math.max(0, centerX - radius));
  const startY = Math.floor(Math.max(0, centerY - radius));
  const diam = Math.ceil(radius * 2);
  const endX = Math.floor(Math.min(ctx.canvas.width, centerX + radius));
  const endY = Math.floor(Math.min(ctx.canvas.height, centerY + radius));

  const width = endX - startX;
  const height = endY - startY;

  if (width <= 0 || height <= 0) return null;

  const imgData = ctx.getImageData(startX, startY, width, height);
  const data = imgData.data;

  let totalKR = 0;
  let totalKG = 0;
  let totalKB = 0;

  // Let's also keep track of average "vibrancy boost" or just calculate R from averaged K and then boost?
  // We'll just average K, then convert back to R.
  // We might want to keep track of average raw RGB just to see if we need vibrancy boost
  let totalRawR = 0;
  let totalRawG = 0;
  let totalRawB = 0;

  let sampledCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Check if inside circle
      const dx = x + startX - centerX;
      const dy = y + startY - centerY;
      if (dx * dx + dy * dy <= radius * radius) {
        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        // Ignore completely transparent pixels or the background "gesso" color
        // White/Off-white background: #fcfcf0 -> rgb(252, 252, 240)
        // Let's assume anything very bright and close to gesso is "dry" canvas and skipped
        if (a > 10 && (r < 250 || g < 250 || b < 240)) {
          totalKR += getK(clampReflectance(r));
          totalKG += getK(clampReflectance(g));
          totalKB += getK(clampReflectance(b));
          
          totalRawR += r;
          totalRawG += g;
          totalRawB += b;
          
          sampledCount++;
        }
      }
    }
  }

  if (sampledCount === 0) return null;

  const avgKR = totalKR / sampledCount;
  const avgKG = totalKG / sampledCount;
  const avgKB = totalKB / sampledCount;

  let finalR = getR(avgKR);
  let finalG = getR(avgKG);
  let finalB = getR(avgKB);

  // Re-apply a bit of vibrancy because K-M math naturally darkens
  // We'll approximate a vibrancy based on the raw averages
  const avgRawR = totalRawR / sampledCount;
  const avgRawG = totalRawG / sampledCount;
  
  // Just a slight boost to keep the mixed color vibrant when picking up
  const overlapBoost = Math.sqrt((avgRawG/255) * (finalG)) * 0.1;
  finalG = Math.min(1.0, finalG + overlapBoost);

  const rHex = Math.floor(finalR * 255).toString(16).padStart(2, '0');
  const gHex = Math.floor(finalG * 255).toString(16).padStart(2, '0');
  const bHex = Math.floor(finalB * 255).toString(16).padStart(2, '0');
  const hex = `#${rHex}${gHex}${bHex}`;

  return {
    id: `mix-${Date.now()}`,
    name: 'Custom Mix',
    hex: hex,
    physicsData: {
      kR: avgKR,
      kG: avgKG,
      kB: avgKB
    }
  };
}

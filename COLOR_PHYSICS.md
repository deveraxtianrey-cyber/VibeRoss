# Subtractive Color & Fluid Simulation Engine

This document outlines the theoretical foundation and optimized algorithms for a physically accurate, subtractive color blending and fluid dynamics system.

## 1. Kubelka-Munk Mixing (Subtractive Theory)

Standard digital painting relies on additive RGB interpolation, which results in muddy grays (e.g., $(R_{100}, G_0, B_0) + (R_0, G_{100}, B_0) \to (R_{50}, G_{50}, B_0)$ - a dark yellow/brown). To simulate physical pigment, we convert light reflectance into Absorption ($K$) and Scattering ($S$) coefficients.

### Mathematical Model
Based on the two-stream approximation of the radiative transfer equation:

Let $R_c$ be the reflectance for a given color channel (where $0 < R_{min} \le R_c \le 1$). 
Assuming a constant scattering coefficient $S = 1$ for simplicity, the absorption $K_c$ is determined by the inverse Kubelka-Munk equation:

$$ K_c = \frac{(1 - R_c)^2}{2R_c} $$

For a mixture of two pigments with concentrations $v_1$ and $v_2$ (where $v_1 + v_2 = 1$):

$$ K_{mix} = v_1 K_1 + v_2 K_2 $$
$$ S_{mix} = v_1 S_1 + v_2 S_2 $$

The resulting reflectance $R_{mix}$ is derived analytically:

$$ R_{mix} = 1 + \frac{K_{mix}}{S_{mix}} - \sqrt{\left(\frac{K_{mix}}{S_{mix}}\right)^2 + 2\frac{K_{mix}}{S_{mix}}} $$

### The "Vibrancy" Fix (Spectral Overlap)
If pure digital Blue (0, 0, 1) and Yellow (1, 1, 0) are mixed purely with K-M in RGB space, the result is black because they have zero shared reflectance. To achieve a vibrant green, we model a **Spectral Spread** where pigments "bleed" reflectance into adjacent wavelengths (e.g., Blue reflects some green, Yellow reflects some green).

*GLSL / Fast JS Pseudo-code:*
```js
// Ensures no pure 0s to prevent division by zero and simulate spectral overlap
function clampReflectance(val) {
    return Math.max(0.04, val); 
}

function K(R) {
    return Math.pow(1.0 - R, 2.0) / (2.0 * R);
}

function R(K) {
    return 1.0 + K - Math.sqrt(K * K + 2.0 * K);
}

// Mix two RGB colors subtractively
function mixSubtractive(c1, c2, ratio) {
    let r_mix = R((1-ratio) * K(clampReflectance(c1.r)) + ratio * K(clampReflectance(c2.r)));
    let g_mix = R((1-ratio) * K(clampReflectance(c1.g)) + ratio * K(clampReflectance(c2.g)));
    let b_mix = R((1-ratio) * K(clampReflectance(c1.b)) + ratio * K(clampReflectance(c2.b)));
    
    // Vibrancy Boost (Simulated spectral overlap compensation)
    let vibrancy = Math.sqrt(c1.g * c2.g) * 0.5 * (1.0 - Math.abs(ratio - 0.5));
    return { r: r_mix, g: g_mix + vibrancy, b: b_mix };
}
```

## 2. Wetness & Smear Logic (Reservoir Simulation)

The brush is not a stamp; it is a fluid reservoir. As it moves over the canvas, three things happen simultaneously: 
1. The brush deposits paint ($D$).
2. The brush picks up paint from the canvas ($P$).
3. The remaining paint inside the bristles blends with the picked-up paint.

### Pickup Ratio $\rho$
The "Pickup Ratio" determines how aggressively the canvas contaminates the brush.

$$ \rho = \left( \frac{W_{canvas}}{W_{canvas} + V_{brush}} \right) \cdot f(P) $$

Where:
- $W_{canvas}$ is the wetness of the canvas at the sample point.
- $V_{brush}$ is the current volume/load of paint in the bristle.
- $f(P)$ is a curve based on stylus pressure (high pressure = deep canvas scraping = more pickup).

As the brush traverses a wet area, its internal color state $C_{brush}$ updates via K-M mixing:
$$ C_{brush}(t+1) = \text{MixSubtractive}\left( C_{brush}(t), C_{canvas}(t), \rho \right) $$

## 3. Viscosity & Impasto Blending

Impasto layers possess physical thickness ($H$). When drawing, the dominant color is dictated by the relative height/volume of the pigments rather than a simple 2D linear blend.

$$ \text{MixRatio}_{impasto} = \frac{H_{new} \cdot V_{new}}{H_{new} \cdot V_{new} + H_{existing} \cdot V_{existing}} $$

If wet, heavy paint ($H_{new}$ is high) crosses thin wash ($H_{existing}$ is low), it simply overwrites it. If two dense, wet masses interact, they physically push each other, creating turbulent swirling that we approximate by applying the Subtractive K-M mix locally driven by a localized noise function (Perlin) scaled by standard deviation of brush speed.

## 4. Temporal Drying Simulation

Paint undergoes phase changes. We model this as an exponential decay function mapping Time $t$ to Wetness $W$.

$$ W(t) = W_0 \cdot e^{- \frac{t - t_0}{\tau}} $$

Where $\tau$ is the drying time constant.

**State Transitions:**
1. **Wet ($W > 0.6$):** High pickup ratio, physical impasto smudging allowed. Full K-M subtractive mixing.
2. **Tacky ($0.1 < W \le 0.6$):** Canvas paint resists pickup. Brush deposits paint mostly additively (glazing).
3. **Dry ($W \le 0.1$):** Zero pickup. The existing canvas acts as a solid unchangeable layer. Paint applies rigidly over the top.

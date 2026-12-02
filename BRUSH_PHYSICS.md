# Dynamic Bristle Brush Physics System

This document outlines the mathematical models and logic implemented for the Bob Ross Digital Studio brush engine.

## 1. Bristle Physics (Spring-Damper Model)

To avoid "stamp-based" rendering, each bristle is treated as an independent physical entity connected to the brush handle (cursor) via a spring-damper system.

### Mathematical Model
Let $N$ be the number of bristles. For a single bristle $i \in \{1 \dots N\}$:

- Let $\vec{C}(t)$ be the position of the cursor at time $t$.
- Let $\vec{O}_i$ be the geometric offset of the bristle's root relative to the center of the brush.
- The root position of the bristle is:
  $$ \vec{R}_i(t) = \vec{C}(t) + \vec{O}_i $$

The tip of the bristle $\vec{P}_i(t)$ experiences a restorative spring force pulling it towards the root, and a frictional/damping force resisting its movement across the canvas.

$$ \vec{F}_{spring} = k \cdot (\vec{R}_i(t) - \vec{P}_i(t)) $$
$$ \vec{F}_{damping} = -d \cdot \vec{V}_i(t) $$

where $k$ is the stiffness constant, $d$ is the damping (friction) constant, and $\vec{V}_i(t) = \frac{d\vec{P}_i}{dt}$ is the tip velocity.

Using Newton's Second Law ($\vec{F} = m\vec{A}$) and assuming unit mass $m=1$:
$$ \vec{A}_i(t) = k \cdot (\vec{R}_i(t) - \vec{P}_i(t)) - d \cdot \vec{V}_i(t) $$

### Numerical Integration (Euler Method)
For real-time performance inside the `requestAnimationFrame` loop:
$$ \vec{V}_i(t + \Delta t) = \vec{V}_i(t) + \vec{A}_i(t) \cdot \Delta t $$
$$ \vec{P}_i(t + \Delta t) = \vec{P}_i(t) + \vec{V}_i(t + \Delta t) \cdot \Delta t $$

By randomly varying $k$ and $d$ across the bristles, we achieve organic spreading and lagging effects.

## 2. Stroke Continuity (Interpolation)

Relying solely on `mousemove` events causes angular, jagged strokes when the mouse moves quickly. To solve this, we interpolate the cursor positions using a Catmull-Rom Spline or linear substeps, ensuring a continuous "ribbon" even at high velocities.

**Algorithm:**
1. Collect input points $(P_0, P_1, P_2, \dots)$.
2. When the cursor moves from $P_{prev}$ to $P_{curr}$, calculate the distance $D = \|\vec{P}_{curr} - \vec{P}_{prev}\|$.
3. If $D > \text{threshold}$, generate $M$ intermediate steps.
4. Update the physics simulation for *each* intermediate step, dragging the bristles smoothly across the gap.

## 3. State Management (Load and Contamination)

Each bristle carries its own pigment load ($L_i$) and color ($C_i$). 

- **Load Depletion:** As the bristle tip moves distance $\Delta s$, its load decreases proportionally to the canvas friction.
  $$ L_i(t + \Delta t) = \max(0, L_i(t) - \lambda \cdot \|\vec{V}_i\| \cdot \Delta t) $$
- **Opacity Mapping:** The alpha channel of the line drawn by the bristle is a function of its current load. As $L_i \to 0$, the bristle stops painting (dry brush effect).

## 4. Interaction Logic (Wetness and Height)

*Note: In the browser 2D Canvas API, true per-pixel wetness/height maps are extremely expensive to compute via JS arrays at 60FPS. The implementation uses global composite operations and opacity layers to simulate these interactions efficiently.*

- **Height Map Interaction (Simulated):** The canvas texture provides simulated "tooth." By modulating the bristle's effective damping coefficient $d$ based on a pre-generated noise function $N(x, y)$, bristles "catch" on the canvas texture, breaking up the stroke at low pressure/load to create a realistic dry-brush effect.

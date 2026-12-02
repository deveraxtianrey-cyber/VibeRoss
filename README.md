# VibeRoss 🎨🌲✨

> **"There are no mistakes, just happy accidents."** — A gentle, multimodal AI painting mentor designed to guide and inspire artists through the joy of coloring.

VibeRoss is an interactive digital painting application that pairs a clean, physics-based canvas with a friendly, conversational AI mentor inspired by the gentle philosophy of Bob Ross. Using real-time visual analysis, spatial awareness, and audio feedback, VibeRoss turns every stroke into a peaceful learning moment.

---

## 🌟 Features

### 🤖 Multimodal AI Mentor
*   **Whole-Canvas Composition Analysis:** Powered by Gemini's multimodal vision model, VibeRoss analyzes the composition, balance, and color harmony of your entire canvas rather than just isolated strokes.
*   **Signature Bob Ross Tone:** Gentle, poetic, and encouraging feedback written in a signature "Ross-ism" style (exactly 2-3 soothing sentences per check-in).
*   **Animated Avatar:** An interactive VibeRoss character that animates its mouth and glows dynamically depending on whether he is thinking, talking, or resting.

### ⏱️ Event-Driven Critique Engine
*   **Talking-Paced Pacing:** Instead of rigid background intervals, the 90-second critique countdown starts **only after VibeRoss finishes speaking**, giving you pure, unhurried time to focus.
*   **Ambient Encouragements:** Subtle, friendly check-ins occur randomly within the waiting window to keep the workspace feeling warm and supportive.
*   **Self-Healing Recovery:** Smart fail-safes catch network errors or speech synthesis freezes, ensuring the critique timer always recovers.

### 🔇 Mute & Silent Speaking Simulation
*   **Accessibility Fallback:** If your browser or device lacks Text-to-Speech (TTS), or if the volume is muted (0%), VibeRoss simulates speaking by computing a custom duration based on reading speed (2.5 words/sec).
*   **Tab-Mute Protection:** Decouples the avatar animation from the browser's audio execution thread. Even if you mute the browser tab, VibeRoss will animate and display his dialog seamlessly.
*   **Crash-Proof Safety Timers:** Employs defensive browser backstops to prevent SpeechSynthesis queue locks from freezing the application loop.

### 🖌️ Physics-Based Painting Sandbox
*   **Brushes & Strokes:** Supports a broad 2-inch blending brush and a delicate script liner pen with custom interpolation.
*   **Pigment Mixing Palette:** Open the Mixing Modal to combine primary pigment profiles to create custom colors. Built with full multi-touch support for iPad, tablets, and mobile screens.
*   **Flicker-Free Studio Saving:** Save your drawings directly to the database. The app updates your address bar with the database ID (`/canvas/:id`) with zero screen flicker and keeps you on the canvas so you don't lose your flow.

### 🌓 Premium Dynamic Interface
*   **Modern Zen Aesthetics:** A gorgeous, glassmorphism-based UI featuring HSL tailored colors, dark mode support, and smooth micro-animations.
*   **Fully Responsive:** Redesigned layout that scales from desktop setups down to mobile viewport widths, including a slide-out navigation sidebar drawer for small screens.

---

## 🚀 How to Use the App

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v18 or higher) installed on your computer.

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Environment Configuration
Create a `.env` or `.env.local` file in the root directory and add your credentials (see `.env.example`):
```env
# Gemini API Configuration (Server-side only)
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Configuration (Auth + Firestore)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

### 3. Running Locally
Start the local API proxy and development server in separate terminals:
```bash
# Terminal 1: Start the Gemini API proxy server
npm run server

# Terminal 2: Start the Vite dev server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to start painting!

### 4. Build and Deploy (Vercel)
Push your repository to GitHub and import it in [Vercel](https://vercel.com), configuring `GEMINI_API_KEY` and all `VITE_FIREBASE_*` environment variables in Vercel's Project Settings. Vercel automatically serves the Vite frontend and routes `/api/critique` to `api/critique.ts`.

---

## 🎨 Creative Guide
1.  **Register/Login:** Head to the studio to access your personal gallery.
2.  **Start a Canvas:** Select a brush type and choose your starting color profile.
3.  **Paint:** VibeRoss will welcome you warmly on your first stroke.
4.  **Recieve Feedback:** Keep painting. Every 10+ strokes and 90 seconds, VibeRoss will look at the whole canvas and offer gentle, poetic advice.
5.  **Mix Pigments:** Tap **"Mix"** in the sidebar palette to combine colors on the live touch-supported mixing board.
6.  **Save:** Hit **"Save Masterpiece"** at any point to save your image and history without leaving your canvas.

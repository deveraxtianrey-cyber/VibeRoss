<div align="center">

# 🎨 VIBEROSS 🎨

**A calming, AI-mentored digital painting studio with realistic color mixing and live voice feedback.**

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_API-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

</div>

---

## Links

* **Website:** https://vibeross.vercel.app/

## 🖌️ The Canvas Awaits

**VibeRoss** is a browser-based digital painting studio paired with an encouraging AI art mentor. Step up to a $1024 \times 768$ gesso canvas, swirl custom colors together on a virtual palette, and paint with responsive brushes while your mentor watches your progress and shares periodic spoken and visual feedback.

Built to feel like a real guided painting session, VibeRoss replaces flat digital color blending with realistic pigment mixing and bristle physics—turning every blank canvas into a relaxing creative session.

## 🛠️ The Studio Tools

* **Frontend & Routing:** React 19, TypeScript, React Router v7, Tailwind CSS v4, and Motion for a responsive studio workspace and animated mentor character.
* **Realistic Paint & Brush Engine:** Custom HTML5 engine simulating physical paint mixing (Kubelka-Munk color theory) and flexible brush bristles.
* **AI Mentor & Voice:** Google Gemini paired with the browser Web Speech API to review live canvas snapshots and speak encouraging critiques.
* **API Proxy & Security:** Vercel Serverless Function and local Express server keeping `GEMINI_API_KEY` strictly on the backend.
* **Auth & Cloud Gallery:** Firebase Authentication (Email/Password & Google OAuth), Cloud Firestore, and security rules for saving and managing artworks.
* **Build Tooling:** Vite 6 for fast bundling and local proxy routing.

## ✨ Studio Features

* **Physical Color Mixing Palette:** Swirl pigments together on an interactive mixing board—blending yellow and blue naturally into vibrant green instead of muddy gray—and sample exact colors straight onto your brush.
* **Two Expressive Brushes:** Switch between a wide, stiff **2-Inch Blending Brush** for sweeping backgrounds and a flexible **Script Liner** for fine details, with dynamic paint load across mouse and touch screens.
* **Live AI Art Mentor:** After your first brushstroke, your mentor periodically checks active canvas progress every 90 seconds, displaying clean speech bubbles and speaking critiques aloud (with mute/volume controls and automatic fallback timers).
* **Personal Art Gallery:** Sign in to save paintings to the cloud with automatic WebP/JPEG compression, resume unfinished canvases anytime, rename or delete works, and toggle between Light and Dark studio themes.

## 📖 How to Paint

1. **Enter the Studio:** Sign up with Email/Password or Google OAuth to unlock your personal gallery.
2. **Start a Canvas:** Open a fresh $1024 \times 768$ gesso canvas or resume a saved painting from your Studio Dashboard.
3. **Mix Your Palette:** Open the mixing board to blend custom colors or pick from preset pigments.
4. **Make Happy Little Strokes:** Choose your brush size and style, paint on the canvas, and listen as your AI mentor reacts to your artwork in real time.
5. **Save Your Masterpiece:** Click save to store your painting in your cloud gallery.

## 📸 Studio Snapshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="/screenshots/landing.PNG" alt="Landing Page" width="100%" />
      <br />
      <em>The Studio Landing Page</em>
    </td>
    <td align="center" width="50%">
      <img src="/screenshots/dashboard.PNG" alt="Studio Dashboard" width="100%" />
      <br />
      <em>Personal Gallery & Settings</em>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="/screenshots/mixing_board.PNG" alt="Pigment Mixing Palette" width="100%" />
      <br />
      <em>Physical Color Mixing Board</em>
    </td>
    <td align="center" width="50%">
      <img src="/screenshots/main_board.PNG" alt="Live Painting & AI Mentor" width="100%" />
      <br />
      <em>Live Canvas & Mentor Critique</em>
    </td>
  </tr>
</table>

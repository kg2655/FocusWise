# FocusWise

FocusWise is an intelligent anti-distraction productivity suite consisting of a browser extension and a web dashboard. It tracks your time spent on distracting websites, provides real-time AI-powered interventions when you stray from your tasks, and visualizes your productivity trends over time to help you build better focus habits.

## 🌟 Key Features

Feature | Description
---|---
⏱️ **Activity Tracking** | Automatically measures time spent on distracting websites (like YouTube, TikTok, Netflix) using a Chrome extension.
🧠 **AI "Mirror" Messages** | Uses Gemini 2.5 Flash to generate personalized, context-aware "roasts" or mirror messages when attempting to access distracting domains during a focus session.
📊 **Productivity Dashboard** | A comprehensive React-based dashboard visualizing daily and hourly distraction patterns using interactive charts.
🤝 **Focus Party** | Real-time social focus sessions, allowing you to focus alongside friends via Socket.io.
💾 **Local State Persistence** | Maintains your settings, tasks, and historical session data seamlessly.

## 🛠️ Technology Stack

* **Frontend:** React 19, Vite, TailwindCSS (v4), Framer Motion, Recharts
* **Backend:** Node.js, Express, Socket.io (for Focus Party)
* **AI Integration:** Google GenAI SDK (`gemini-2.5-flash`)
* **Browser Extension:** Chrome Extension Manifest V3

## 🚀 Getting Started

Follow these instructions to run the FocusWise dashboard and backend server locally.

### Prerequisites

* Node.js (v18 or higher recommended)
* Setting up a Gemini API Key 

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Create a `.env.local` file in the root directory (or update the existing one) and add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   The FocusWise dashboard will be accessible via **http://localhost:3000**, with the backend API running on the same port.

### Chrome Extension Setup

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** in the top right corner.
3. Click **Load unpacked** and select the `extension` directory located in this project's root folder.
4. The FocusWise extension is now active and will begin tracking/syncing with your local server!

## 🔧 Building for Production

To build the client dashboard for production:
```bash
npm run build
```
This generates the optimized production bundles into the `dist/` folder, which the Express server is configured to serve automatically when `NODE_ENV=production`.

## 📂 Project Structure

* `/src` - React frontend application and components.
* `/extension` - Chrome browser extension source files.
* `server.ts` - Express backend server handling extension syncing, Gemini API calls, and Focus Party sockets.
* `focus_data.json` - Local data store for your productivity stats and application settings.

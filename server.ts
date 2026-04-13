import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { createServer as createHttpServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from "@google/genai";

// Default distraction sites for server-side logic
const DEFAULT_SITES = [
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'youtube.com',
  'reddit.com',
  'netflix.com',
  'tiktok.com'
];

const DATA_FILE = path.join(process.cwd(), 'focus_data.json');

// --- Gemini SDK ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  const now = new Date();
  const formatDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  
  const today = formatDate(now);
  const yesterday = formatDate(new Date(Date.now() - 86400000));
  const twoDaysAgo = formatDate(new Date(Date.now() - 172800000));
  
  const mockData = {
    dailyData: {
      [yesterday]: {
        'youtube.com': 1800,
        'facebook.com': 1200,
        'instagram.com': 900
      },
      [twoDaysAgo]: {
        'youtube.com': 2400,
        'netflix.com': 3600,
        'tiktok.com': 1200
      }
    },
    hourlyData: {
      [yesterday]: {
        '10': 400, '11': 800, '15': 1500, '16': 1000, '21': 1200
      }
    },
    settings: {
      notificationTone: 'Gentle',
      distractionThreshold: 5,
      studyMode: false,
      distractingDomains: DEFAULT_SITES.join('\n')
    }
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(mockData, null, 2));
}

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- Focus Party State ---
  const activeFocusers = new Map();

  io.on('connection', (socket) => {
    console.log('User connected to Focus Party:', socket.id);

    socket.on('join-party', (userData) => {
      activeFocusers.set(socket.id, {
        id: socket.id,
        ...userData,
        lastUpdate: Date.now()
      });
      io.emit('party-update', Array.from(activeFocusers.values()));
    });

    socket.on('update-status', (statusData) => {
      if (activeFocusers.has(socket.id)) {
        activeFocusers.set(socket.id, {
          ...activeFocusers.get(socket.id),
          ...statusData,
          lastUpdate: Date.now()
        });
        io.emit('party-update', Array.from(activeFocusers.values()));
      }
    });

    socket.on('disconnect', () => {
      activeFocusers.delete(socket.id);
      io.emit('party-update', Array.from(activeFocusers.values()));
      console.log('User left Focus Party:', socket.id);
    });
  });

  // API Routes
  
  // Sync data from extension
  app.post('/api/sync', (req, res) => {
    const { dailyData, hourlyData, focusMode, pomodoroActive } = req.body;
    console.log(`Sync request received. FocusMode: ${focusMode}, Sites: ${Object.keys(dailyData || {}).length}`);
    if (!dailyData) return res.status(400).json({ error: 'Missing data' });
    
    try {
      const currentData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      
      // Merge daily data
      let mergedCount = 0;
      Object.keys(dailyData).forEach(date => {
        if (!currentData.dailyData[date]) {
          currentData.dailyData[date] = dailyData[date];
          mergedCount += Object.keys(dailyData[date]).length;
        } else {
          Object.keys(dailyData[date]).forEach(site => {
            if (dailyData[date][site] > (currentData.dailyData[date][site] || 0)) {
              currentData.dailyData[date][site] = dailyData[date][site];
              mergedCount++;
            }
          });
        }
      });
      
      if (mergedCount > 0) {
        console.log(`Merged ${mergedCount} data points from extension.`);
      }


      // Merge hourly data
      if (hourlyData) {
        if (!currentData.hourlyData) currentData.hourlyData = {};
        Object.keys(hourlyData).forEach(date => {
          if (!currentData.hourlyData[date]) {
            currentData.hourlyData[date] = hourlyData[date];
          } else {
            Object.keys(hourlyData[date]).forEach(hour => {
              currentData.hourlyData[date][hour] = Math.max(currentData.hourlyData[date][hour] || 0, hourlyData[date][hour]);
            });
          }
        });
      }

      // Update session status if provided
      if (focusMode !== undefined) {
        currentData.settings.studyMode = focusMode;
      }
      
      fs.writeFileSync(DATA_FILE, JSON.stringify(currentData, null, 2));
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to save data' });
    }
  });

  // Get stats and settings for dashboard
  app.get('/api/stats', (req, res) => {
    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: 'Failed to read data' });
    }
  });

  // Update settings
  app.post('/api/settings', (req, res) => {
    try {
      const currentData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      currentData.settings = { ...currentData.settings, ...req.body };
      fs.writeFileSync(DATA_FILE, JSON.stringify(currentData, null, 2));
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  // Reset data
  app.post('/api/reset', (req, res) => {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify({ dailyData: {}, hourlyData: {} }, null, 2));
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to reset data' });
    }
  });

  // AI Distraction Mirror Message
  app.post('/api/mirror-message', async (req, res) => {
    const { activeTask, domain } = req.body;
    
    try {
      let prompt = "";
      if (activeTask) {
        prompt = `The user is trying to visit "${domain}" but they are supposed to be working on: "${activeTask}". 
        Write a short, powerful "mirror message" (max 20 words) that makes them reflect on their choice. 
        Be firm but motivating. Use the task in the message.`;
      } else {
        prompt = `The user is trying to visit "${domain}" during focus mode. 
        Write a short, punchy roast (max 15 words) about their procrastination.`;
      }

      const result = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      res.json({ message: result.text || "Is this really what you want to do right now?" });
    } catch (e) {
      res.json({ message: "Focus on your goals, not your distractions." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FocusWise Dashboard running at http://localhost:${PORT}`);
  });
}

startServer();

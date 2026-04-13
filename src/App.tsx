import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { io, Socket } from 'socket.io-client';
import confetti from 'canvas-confetti';
import Markdown from 'react-markdown';
import {
  LayoutDashboard,
  Clock,
  Target,
  AlertTriangle,
  Settings,
  Download,
  TrendingUp,
  BarChart3,
  PieChart,
  Zap,
  Github,
  Monitor,
  ShieldCheck,
  RefreshCw,
  Bell,
  Trash2,
  Play,
  CheckCircle2,
  ChevronDown,
  Youtube,
  Info,
  Trophy,
  Flame,
  Brain,
  Music,
  Pause,
  SkipForward,
  Volume2,
  ListTodo,
  Check,
  Maximize2,
  Minimize2,
  Calendar,
  Coffee,
  Users,
  Sparkles,
  Smile,
  Frown,
  Send,
  Globe,
  Briefcase,
  Gamepad2,
  FileText
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  PieChart as RePieChart,
  Pie
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { format, subDays, parseISO } from 'date-fns';

// --- Types ---

declare global {
  interface Window {
    chrome: any;
  }
}
const chrome = typeof window !== 'undefined' ? (window as any).chrome : undefined;

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: any;
  unlocked: boolean;
}

interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

interface Task {
  id: string;
  text: string;
  questText?: string;
  completed: boolean;
  timeSpent: number; // seconds
  createdAt: number;
  xpReward: number;
  subTasks?: SubTask[];
  isArchitected?: boolean;
  isArchitecting?: boolean;
  isQuestifying?: boolean;
}

interface WeeklyReport {
  summary: string;
  kryptonite: string;
  topProductiveDay: string;
  advice: string;
}

type Language = 'en' | 'hi' | 'es' | 'fr' | 'de';

const translations: Record<Language, any> = {
  en: {
    dashboard: "Dashboard",
    deepWork: "Deep Work",
    focusParty: "Focus Party",
    aiCoach: "AI Coach",
    analytics: "Analytics",
    achievements: "Achievements",
    weeklyReport: "Weekly Report",
    extension: "Extension",
    settings: "Settings",
    focusTasks: "Focus Tasks",
    completed: "Completed",
    stats: "Stats",
    level: "Level",
    xp: "XP",
    streak: "Streak",
    activeTasks: "Active Tasks",
    mascotVoice: "Mascot Voice",
    language: "Language",
    testVoice: "Test Voice",
    studyMode: "Study Mode",
    zenMode: "Zen Mode",
    mascotVoiceDesc: "Let the mascot talk to you",
    studyModeDesc: "Auto-block all distractions",
    testVoiceMsg: "Hello! I can finally talk! Let's get some work done.",
    levelUp: "Level Up!",
    reachedLevel: "You reached Level",
    neutralMsg: "I'm watching your progress! Keep it up.",
    cleanTasks: "Clean Tasks",
    activeTask: "Active Task",
    questify: "Questify",
    epicQuest: "Epic Quest",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    deepWork: "गहन कार्य",
    focusParty: "फोकस पार्टी",
    aiCoach: "एआई कोच",
    analytics: "एनालिटिक्स",
    achievements: "उपलब्धियां",
    weeklyReport: "साप्ताहिक रिपोर्ट",
    extension: "एक्सटेंशन",
    settings: "सेटिंग्स",
    focusTasks: "फोकस कार्य",
    completed: "पूरा हुआ",
    stats: "आंकड़े",
    level: "स्तर",
    xp: "एक्सपी",
    streak: "लगातार",
    activeTasks: "सक्रिय कार्य",
    mascotVoice: "शुभंकर की आवाज़",
    language: "भाषा",
    testVoice: "आवाज़ परीक्षण",
    studyMode: "अध्ययन मोड",
    zenMode: "ज़ेन मोड",
    mascotVoiceDesc: "शुभंकर को आपसे बात करने दें",
    studyModeDesc: "सभी विकर्षणों को स्वतः ब्लॉक करें",
    testVoiceMsg: "नमस्ते! मैं आखिरकार बात कर सकता हूँ! चलो कुछ काम करते हैं।",
    levelUp: "स्तर बढ़ा!",
    reachedLevel: "आप स्तर पर पहुँच गए",
    neutralMsg: "मैं आपकी प्रगति देख रहा हूँ! जारी रखें।",
    cleanTasks: "कार्य साफ़ करें",
    activeTask: "सक्रिय कार्य",
    questify: "क्वेस्टिफाई",
    epicQuest: "महाकाव्य खोज",
  },
  es: {
    dashboard: "Tablero",
    deepWork: "Trabajo Profundo",
    focusParty: "Fiesta de Enfoque",
    aiCoach: "Entrenador IA",
    analytics: "Analítica",
    achievements: "Logros",
    weeklyReport: "Informe Semanal",
    extension: "Extensión",
    settings: "Ajustes",
    focusTasks: "Tareas de Enfoque",
    completed: "Completado",
    stats: "Estadísticas",
    level: "Nivel",
    xp: "XP",
    streak: "Racha",
    activeTasks: "Tareas Activas",
    mascotVoice: "Voz de Mascota",
    language: "Idioma",
    testVoice: "Probar Voz",
    studyMode: "Modo de Estudio",
    zenMode: "Modo Zen",
    mascotVoiceDesc: "Deja que la mascota te hable",
    studyModeDesc: "Bloquea distracciones automáticamente",
    testVoiceMsg: "¡Hola! ¡Finalmente puedo hablar! Vamos a trabajar.",
    levelUp: "¡Nivel Superior!",
    reachedLevel: "Llegaste al Nivel",
    neutralMsg: "¡Estoy observando tu progreso! Sigue así.",
    cleanTasks: "Limpiar Tareas",
    activeTask: "Tarea Activa",
    questify: "Misión",
    epicQuest: "Misión Épica",
  },
  fr: {
    dashboard: "Tableau de bord",
    deepWork: "Travail Profond",
    focusParty: "Fête de Focus",
    aiCoach: "Coach IA",
    analytics: "Analytique",
    achievements: "Succès",
    weeklyReport: "Rapport Hebdomaire",
    extension: "Extension",
    settings: "Paramètres",
    focusTasks: "Tâches de Focus",
    completed: "Terminé",
    stats: "Stats",
    level: "Niveau",
    xp: "XP",
    streak: "Série",
    activeTasks: "Tâches Actives",
    mascotVoice: "Voix de Mascotte",
    language: "Langue",
    testVoice: "Tester la Voix",
    studyMode: "Mode Étude",
    zenMode: "Mode Zen",
    mascotVoiceDesc: "Laissez la mascotte vous parler",
    studyModeDesc: "Bloquer les distractions",
    testVoiceMsg: "Bonjour ! Je peux enfin parler ! Allons travailler.",
    levelUp: "Niveau Supérieur !",
    reachedLevel: "Vous avez atteint le niveau",
    neutralMsg: "Je surveille vos progrès ! Continuez comme ça.",
    cleanTasks: "Nettoyer les Tâches",
    activeTask: "Tâche Active",
    questify: "Quête",
    epicQuest: "Quête Épique",
  },
  de: {
    dashboard: "Dashboard",
    deepWork: "Tiefenarbeit",
    focusParty: "Fokus-Party",
    aiCoach: "KI-Coach",
    analytics: "Analytik",
    achievements: "Erfolge",
    weeklyReport: "Wochenbericht",
    extension: "Erweiterung",
    settings: "Einstellungen",
    focusTasks: "Fokus-Aufgaben",
    completed: "Abgeschlossen",
    stats: "Statistiken",
    level: "Level",
    xp: "XP",
    streak: "Serie",
    activeTasks: "Aktive Aufgaben",
    mascotVoice: "Maskottchen-Stimme",
    language: "Sprache",
    testVoice: "Stimme testen",
    studyMode: "Lernmodus",
    zenMode: "Zen-Modus",
    mascotVoiceDesc: "Lass das Maskottchen sprechen",
    studyModeDesc: "Alle Ablenkungen blockieren",
    testVoiceMsg: "Hallo! Ich kann endlich sprechen! Lass uns arbeiten.",
    levelUp: "Level Aufstieg!",
    reachedLevel: "Du hast Level erreicht",
    neutralMsg: "Ich beobachte deine Fortschritte! Mach weiter so.",
    cleanTasks: "Aufgaben aufräumen",
    activeTask: "Aktive Aufgabe",
    questify: "Questify",
    epicQuest: "Epische Quest",
  }
};

interface PomodoroState {
  active: boolean;
  mode: 'work' | 'short-break' | 'long-break';
  timeLeft: number;
  totalWorkSessions: number;
}

interface DailyData {
  [date: string]: {
    [site: string]: number; // seconds
  };
}

interface YoutubeActivity {
  title: string;
  url: string;
  isProductive: boolean | null;
  reason: string | null;
  timestamp: number;
}

interface FocusData {
  dailyData: DailyData;
  hourlyData?: {
    [date: string]: {
      [hour: string]: number;
    };
  };
  youtubeActivity?: YoutubeActivity[];
}

// --- Components ---

type MascotMood = 'neutral' | 'happy' | 'angry' | 'celebrating' | 'encouraging' | 'worried' | 'sarcastic';

interface MascotState {
  mood: MascotMood;
  message: string;
  visible: boolean;
}

const FocusMascot = ({ mascot, level }: { mascot: MascotState, level: number }) => {
  const getMoodColors = () => {
    switch (mascot.mood) {
      case 'happy': return { primary: 'bg-yellow-400', secondary: 'bg-yellow-100', glow: 'shadow-yellow-400/40' };
      case 'angry': return { primary: 'bg-red-500', secondary: 'bg-red-100', glow: 'shadow-red-500/40' };
      case 'worried': return { primary: 'bg-slate-400', secondary: 'bg-slate-100', glow: 'shadow-slate-400/40' };
      case 'sarcastic': return { primary: 'bg-purple-500', secondary: 'bg-purple-100', glow: 'shadow-purple-500/40' };
      case 'celebrating': return { primary: 'bg-pink-500', secondary: 'bg-pink-100', glow: 'shadow-pink-500/40' };
      case 'encouraging': return { primary: 'bg-sky-400', secondary: 'bg-sky-100', glow: 'shadow-sky-400/40' };
      default: return { primary: 'bg-indigo-400', secondary: 'bg-indigo-100', glow: 'shadow-indigo-400/40' };
    }
  };

  const colors = getMoodColors();

  return (
    <AnimatePresence>
      {mascot.visible && (
        <motion.div
          initial={{ opacity: 0, x: 100, scale: 0.8 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, scale: 0.8 }}
          className="fixed bottom-8 right-8 z-[100] flex flex-col items-end gap-3 pointer-events-none"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="bg-white text-slate-800 border-slate-100 p-4 rounded-2xl rounded-br-none shadow-xl border max-w-[220px] relative pointer-events-auto"
          >
            <p className="text-xs font-bold leading-relaxed">{mascot.message}</p>
            <div className="absolute -bottom-2 right-0 w-4 h-4 bg-white border-r border-b border-slate-100 rotate-45"></div>
          </motion.div>

          <motion.div
            animate={mascot.mood === 'angry' || mascot.mood === 'worried' || mascot.mood === 'sarcastic' ? {
              y: [0, -4, 0],
              scale: [1, 1.05, 1]
            } : {
              y: [0, -10, 0],
              scale: [1, 1.02, 1]
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className={`w-20 h-20 ${colors.primary} rounded-full shadow-2xl flex flex-col items-center justify-center relative pointer-events-auto border-4 border-white ${colors.glow} shadow-lg overflow-hidden`}
          >
            {/* Hero Look Accessories */}
            {level >= 5 && (
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-12 h-4 bg-slate-800/90 rounded-full flex items-center justify-center gap-2 z-10">
                <div className="w-3 h-3 border-2 border-slate-400 rounded-full" />
                <div className="w-4 h-0.5 bg-slate-400" />
                <div className="w-3 h-3 border-2 border-slate-400 rounded-full" />
              </div>
            )}

            <>
              <div className="flex gap-4 mb-1">
                <motion.div
                  animate={mascot.mood === 'happy' || mascot.mood === 'celebrating' ? { scaleY: [1, 0.1, 1] } : (mascot.mood === 'worried' ? { y: [0, 1, 0] } : (mascot.mood === 'sarcastic' ? { x: [0, 2, 0] } : {}))}
                  transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 4 }}
                  className="w-2.5 h-2.5 bg-slate-800 rounded-full"
                />
                <motion.div
                  animate={mascot.mood === 'happy' || mascot.mood === 'celebrating' ? { scaleY: [1, 0.1, 1] } : (mascot.mood === 'worried' ? { y: [0, 1, 0] } : (mascot.mood === 'sarcastic' ? { x: [0, 2, 0] } : {}))}
                  transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 4 }}
                  className="w-2.5 h-2.5 bg-slate-800 rounded-full"
                />
              </div>
              <motion.div
                animate={mascot.mood === 'happy' || mascot.mood === 'celebrating' ? {
                  scale: [1, 1.1, 1],
                  y: [0, 1, 0]
                } : {}}
                className="flex items-center justify-center h-4"
              >
                {(mascot.mood === 'happy' || mascot.mood === 'celebrating') ? (
                  <svg width="16" height="8" viewBox="0 0 16 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 1C1 1 4 6 8 6C12 6 15 1 15 1" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <div className={`w-4 h-1.5 bg-slate-800/20 rounded-full ${mascot.mood === 'sarcastic' ? 'rotate-[10deg]' : ''}`} />
                )}
              </motion.div>
              {/* Blush */}
              <div className="absolute top-1/2 left-2 w-3 h-2 bg-rose-300/40 rounded-full blur-[2px]" />
              <div className="absolute top-1/2 right-2 w-3 h-2 bg-rose-300/40 rounded-full blur-[2px]" />
            </>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-3 w-full px-4 py-2.5 rounded-xl transition-all duration-200 ${active
      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
      : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
      }`}
  >
    <Icon size={18} />
    <span className="font-semibold text-sm">{label}</span>
  </button>
);

const StatCard = ({ title, value, icon: Icon, color, trend, subtext }: { title: string, value: string | number, icon: any, color: string, trend?: string, subtext?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-700/50"
  >
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-2xl ${color} bg-opacity-20`}>
        <Icon size={24} className={color.replace('bg-', 'text-')} />
      </div>
      {trend && (
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${trend.startsWith('+') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          {trend}
        </span>
      )}
    </div>
    <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
    <p className="text-3xl font-bold text-white mb-1">{value}</p>
    {subtext && <p className="text-xs text-slate-500">{subtext}</p>}
  </motion.div>
);

const FocusTimer = ({ distractionMinutes }: { distractionMinutes: number }) => {
  const [isActive, setIsActive] = useState(() => {
    try {
      const saved = localStorage.getItem('focus-timer-active');
      return saved && saved !== "undefined" ? JSON.parse(saved) : false;
    } catch { return false; }
  });
  
  const [seconds, setSeconds] = useState(() => {
    try {
      const saved = localStorage.getItem('focus-timer-seconds');
      return saved && saved !== "undefined" ? JSON.parse(saved) : 0;
    } catch { return 0; }
  });

  useEffect(() => {
    localStorage.setItem('focus-timer-active', JSON.stringify(isActive));
  }, [isActive]);

  useEffect(() => {
    let interval: any = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds((s) => {
          const newS = s + 1;
          localStorage.setItem('focus-timer-seconds', JSON.stringify(newS));
          return newS;
        });
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-8 mb-8"
    >
      <div className="flex items-center gap-6">
        <div className={`p-5 rounded-3xl transition-all duration-500 ${isActive ? 'bg-blue-600 shadow-xl shadow-blue-200' : 'bg-slate-100'}`}>
          <Clock size={32} className={isActive ? 'text-white' : 'text-slate-400'} />
        </div>
        <div>
          <h3 className="text-slate-500 font-medium mb-1 uppercase text-xs tracking-widest">Active Focus Session</h3>
          <p className="text-5xl font-bold tracking-tighter font-mono text-slate-900">{formatTime(seconds)}</p>
        </div>
      </div>

      <div className="h-16 w-px bg-slate-100 hidden md:block"></div>

      <div className="flex items-center gap-6">
        <div className="p-5 rounded-3xl bg-rose-50">
          <AlertTriangle size={32} className="text-rose-500" />
        </div>
        <div>
          <h3 className="text-slate-500 font-medium mb-1 uppercase text-xs tracking-widest">Today's Distractions</h3>
          <p className="text-5xl font-bold tracking-tighter text-rose-500">{distractionMinutes}m</p>
        </div>
      </div>

      <button
        onClick={() => setIsActive(!isActive)}
        className={`px-10 py-5 rounded-2xl font-bold transition-all duration-300 flex items-center gap-3 text-lg ${isActive
          ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
          : 'bg-blue-600 text-white shadow-xl shadow-blue-200 hover:bg-blue-700 hover:-translate-y-1'
          }`}
      >
        {isActive ? (
          <>
            <div className="w-4 h-4 bg-rose-600 rounded-sm animate-pulse"></div>
            Stop Session
          </>
        ) : (
          <>
            <Zap size={24} fill="currentColor" />
            Start Focusing
          </>
        )}
      </button>
    </motion.div>
  );
};

const App = () => {
  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('focus-active-tab');
    return saved ? JSON.parse(saved) : 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('focus-active-tab', JSON.stringify(activeTab));
  }, [activeTab]);
  const [data, setData] = useState<FocusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notificationTone, setNotificationTone] = useState('Classic');
  const [threshold, setThreshold] = useState(15);
  const [studyMode, setStudyMode] = useState(false);

  // --- Advanced Features State ---
  const [deepWorkActive, setDeepWorkActive] = useState(() => {
    try {
      const saved = localStorage.getItem('focus-deepWorkActive');
      return saved && saved !== "undefined" ? JSON.parse(saved) : false;
    } catch { return false; }
  });
  const [deepWorkTime, setDeepWorkTime] = useState(() => {
    try {
      const saved = localStorage.getItem('focus-deepWorkTime');
      return saved && saved !== "undefined" ? JSON.parse(saved) : 0;
    } catch { return 0; }
  });
  const [deepWorkScore, setDeepWorkScore] = useState(() => {
    try {
      const saved = localStorage.getItem('focus-deepWorkScore');
      return saved && saved !== "undefined" ? JSON.parse(saved) : 0;
    } catch { return 0; }
  });

  useEffect(() => {
    localStorage.setItem('focus-deepWorkActive', JSON.stringify(deepWorkActive));
    localStorage.setItem('focus-deepWorkTime', JSON.stringify(deepWorkTime));
    localStorage.setItem('focus-deepWorkScore', JSON.stringify(deepWorkScore));
  }, [deepWorkActive, deepWorkTime, deepWorkScore]);
  const [coachMessages, setCoachMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [isCoachTyping, setIsCoachTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [globalFocusCount, setGlobalFocusCount] = useState(0);
  const [partyFocusers, setPartyFocusers] = useState<any[]>([]);
  const [userName, setUserName] = useState(() => {
    const saved = localStorage.getItem('focus-party-name');
    if (saved) return saved;
    const newName = `Focuser #${Math.floor(Math.random() * 9000) + 1000}`;
    localStorage.setItem('focus-party-name', newName);
    return newName;
  });

  // --- New Features State ---
  const [pomodoro, setPomodoro] = useState<PomodoroState>(() => {
    const saved = localStorage.getItem('focus-pomodoro');
    return saved ? JSON.parse(saved) : {
      active: false,
      mode: 'work',
      timeLeft: 25 * 60,
      totalWorkSessions: 0
    };
  });
  const [streaks, setStreaks] = useState(() => {
    const saved = localStorage.getItem('focus-streaks');
    return saved ? JSON.parse(saved) : { current: 0, best: 0 };
  });

  useEffect(() => {
    localStorage.setItem('focus-pomodoro', JSON.stringify(pomodoro));
    localStorage.setItem('focus-streaks', JSON.stringify(streaks));
  }, [pomodoro, streaks]);
  const [badges, setBadges] = useState<Badge[]>([
    { id: '1', name: 'Deep Work Ninja', description: 'Complete 4 hours of focus in one day', icon: Trophy, unlocked: false },
    { id: '2', name: 'Distraction Slayer', description: 'Zero distractions for 3 days straight', icon: ShieldCheck, unlocked: false },
    { id: '3', name: 'Early Bird', description: 'Start a focus session before 8 AM', icon: Zap, unlocked: false },
    { id: '4', name: 'Consistency King', description: 'Maintain a 7-day streak', icon: Flame, unlocked: false },
  ]);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [zenMode, setZenMode] = useState({ active: false, sound: 'Rain', volume: 0.5 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mascotAudioRef = useRef<HTMLAudioElement | null>(null);
  const [mascotVoice, setMascotVoice] = useState(true);
  const [language, setLanguage] = useState<Language>('en');

  // --- Task & App State ---
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('focus-tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => {
    const saved = localStorage.getItem('focus-active-task-id');
    return saved ? JSON.parse(saved) : null;
  });
  const [immersiveMode, setImmersiveMode] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [breakAdvice, setBreakAdvice] = useState<string | null>(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [focusForecast, setFocusForecast] = useState<string | null>(null);
  const [isGeneratingForecast, setIsGeneratingForecast] = useState(false);
  const [currentYoutubeVideo, setCurrentYoutubeVideo] = useState<YoutubeActivity | null>(null);
  const [isAnalyzingVideo, setIsAnalyzingVideo] = useState(false);
  const [mascot, setMascot] = useState<MascotState>({
    mood: 'neutral',
    message: "Hi! I'm FocusBot. Ready to crush some goals today?",
    visible: true
  });
  const socketRef = useRef<Socket | null>(null);

  // --- Gamification Level/XP ---
  const [level, setLevel] = useState(() => {
    const saved = localStorage.getItem('focus-level');
    return saved ? JSON.parse(saved) : 1;
  });
  const [xp, setXp] = useState(() => {
    const saved = localStorage.getItem('focus-xp');
    return saved ? JSON.parse(saved) : 0;
  });
  const xpToNextLevel = level * 1000;
  const prevFocusScore = useRef(100);

  const checkAndUpdateStreak = (productiveAction = false) => {
    setStreaks((prev: any) => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      
      let { current, best, lastActive } = prev || { current: 0, best: 0, lastActive: today };
      let updated = false;

      if (lastActive && lastActive !== today) {
        const lastD = new Date(lastActive);
        lastD.setHours(0, 0, 0, 0);
        const todayD = new Date(now);
        todayD.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil(Math.abs(todayD.getTime() - lastD.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays > 1) {
          current = 0;
          lastActive = today;
          updated = true;
        }
      }

      if (productiveAction) {
        if (lastActive !== today || current === 0) {
          current = (current === 0 && lastActive === today) ? 1 : current + 1;
          if (current > best) best = current;
          lastActive = today;
          updated = true;
          if (typeof confetti !== 'undefined') {
            confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
          }
        }
      }

      if (updated || !prev?.lastActive) {
        if (!lastActive) lastActive = today;
        const newState = { current, best, lastActive };
        localStorage.setItem('focus-streaks', JSON.stringify(newState));
        if (typeof chrome !== 'undefined' && chrome.storage) {
          chrome.storage.local.set({ streaks: newState });
        }
        return newState;
      }
      return prev;
    });
  };

  useEffect(() => {
    checkAndUpdateStreak(false);
  }, []);

  useEffect(() => {
    localStorage.setItem('focus-tasks', JSON.stringify(tasks));
    localStorage.setItem('focus-active-task-id', JSON.stringify(activeTaskId));
    localStorage.setItem('focus-level', JSON.stringify(level));
    localStorage.setItem('focus-xp', JSON.stringify(xp));
  }, [tasks, activeTaskId, level, xp]);


  useEffect(() => {
    if (level > 1) {
      setShowLevelUp(true);
      triggerMascot('celebrating', `WOW! Level ${level}! You're becoming a productivity legend!`, 8000);

      // Celebration Confetti
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);

      const timer = setTimeout(() => setShowLevelUp(false), 3000);
      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    }
  }, [level]);

  const t = translations[language];

  const triggerMascot = async (mood: MascotMood, message: string, duration = 5000) => {
    let finalMessage = message;

    // If language is not English, translate the message using Gemini
    if (language !== 'en') {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: `Translate this short mascot message to ${language}: "${message}". Return ONLY the translated text.`,
        });
        finalMessage = response.text || message;
      } catch (e) {
        console.error("Translation failed", e);
      }
    }

    setMascot({ mood, message: finalMessage, visible: true });

    if (mascotVoice) {
      speakMascot(finalMessage, mood);
    }

    if (duration > 0) {
      setTimeout(() => {
        setMascot(prev => ({ ...prev, mood: 'neutral', message: t.neutralMsg }));
      }, duration);
    }
  };

  const analyzeYoutubeRelevance = async (videoTitle: string, taskText: string) => {
    if (!videoTitle || !taskText) return;
    setIsAnalyzingVideo(true);
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `Task: "${taskText}"
      YouTube Video Title: "${videoTitle}"
      
      Is this video relevant to completing the task? 
      Be strict. If it's entertainment or unrelated, it's a distraction.
      If it's a tutorial, documentation, or directly related research, it's productive.
      
      Return JSON: { "isProductive": boolean, "reason": "Short explanation (max 10 words)" }`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const analysis = JSON.parse(result.text || '{}');
      setCurrentYoutubeVideo(prev => prev ? { ...prev, ...analysis } : null);

      if (!analysis.isProductive) {
        triggerMascot('angry', `HEY! "${videoTitle}" is NOT helping with your quest! Back to work! 💢`, 6000);
        addNotification("Distraction Alert! 💢", `"${videoTitle}" is not related to your task: "${taskText}". Get back to work!`);
      } else {
        triggerMascot('happy', `Good research! "${videoTitle}" looks relevant to your quest. Carry on! 🛡️`, 4000);
      }
    } catch (e) {
      console.error('Video analysis failed', e);
    } finally {
      setIsAnalyzingVideo(false);
    }
  };

  useEffect(() => {
    const handleExtensionMessage = (event: MessageEvent) => {
      if (event.data?.type === 'YOUTUBE_UPDATE') {
        const { title, url } = event.data;
        const activeTask = tasks.find(t => t.id === activeTaskId);

        // Re-evaluate if it's a new video OR if the active task has changed
        const isNewVideoOrTask =
          currentYoutubeVideo?.url !== url ||
          (currentYoutubeVideo as any)?.taskId !== activeTaskId;

        if (activeTask && isNewVideoOrTask) {
          setCurrentYoutubeVideo({
            title,
            url,
            isProductive: null,
            reason: null,
            timestamp: Date.now(),
            taskId: activeTaskId
          } as any);
          analyzeYoutubeRelevance(title, activeTask.text);
        } else if (!activeTask) {
          // If no active task, it's definitely a distraction!
          setCurrentYoutubeVideo({
            title,
            url,
            isProductive: false,
            reason: "No active task selected.",
            timestamp: Date.now(),
            taskId: null
          } as any);
          window.postMessage({ type: 'YOUTUBE_ANALYSIS_RESULT', isProductive: false, url: title }, '*');
        } else if (!isNewVideoOrTask && currentYoutubeVideo?.isProductive !== undefined && currentYoutubeVideo?.isProductive !== null) {
          window.postMessage({ type: 'YOUTUBE_ANALYSIS_RESULT', isProductive: currentYoutubeVideo.isProductive, url: title }, '*');
        }
      }
    };

    window.addEventListener('message', handleExtensionMessage);
    return () => window.removeEventListener('message', handleExtensionMessage);
  }, [activeTaskId, tasks, currentYoutubeVideo]);

  const speakMascot = async (text: string, mood: MascotMood) => {
    console.log("Mascot speaking:", text);
    try {
      if (!window.speechSynthesis) {
        console.warn("Speech Synthesis not supported in this browser.");
        return;
      }
      
      // Cancel any ongoing speech so they don't overlap forever
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'en' ? 'en-US' : language;
      
      if (mood === 'angry') {
        utterance.pitch = 0.8;
        utterance.rate = 1.2;
      } else if (mood === 'sarcastic') {
        utterance.pitch = 0.9;
        utterance.rate = 0.9;
      } else if (mood === 'celebrating' || mood === 'happy') {
        utterance.pitch = 1.2;
        utterance.rate = 1.1;
      } else {
        utterance.pitch = 1;
        utterance.rate = 1.0;
      }
      
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        let selectedVoice = null;
        if (mood === 'angry' || mood === 'sarcastic') {
          // Deeper voice for Fenrir
          selectedVoice = voices.find(v => v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('guy'));
        } else {
          // Friendly voice for Kore
          selectedVoice = voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('samantha'));
        }
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error("TTS Error:", error);
    }
  };

  // --- Advanced Features Logic ---
  useEffect(() => {
    let interval: any = null;
    if (deepWorkActive) {
      interval = setInterval(() => {
        setDeepWorkTime(t => t + 1);
        // Increase score every 10 seconds
        if ((deepWorkTime + 1) % 10 === 0) {
          setDeepWorkScore(s => s + 1);
        }
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [deepWorkActive, deepWorkTime]);

  const startDeepWork = async () => {
    setDeepWorkActive(true);
    setDeepWorkTime(0);
    setDeepWorkScore(0);
    triggerMascot('encouraging', "Deep Work Session Started! I'll protect you from distractions. 🛡️", 5000);

    // Sync with server/extension
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studyMode: true })
      });
    } catch (e) {
      console.error('Failed to sync deep work status', e);
    }
  };

  const stopDeepWork = async () => {
    setDeepWorkActive(false);
    if (deepWorkScore < 5) {
      triggerMascot('sarcastic', `Session complete? That was more like a "Deep Nap". Only ${deepWorkScore} points? 😴`, 8000);
    } else {
      checkAndUpdateStreak(true);
      triggerMascot('celebrating', `Session Complete! You earned ${deepWorkScore} Deep Work Points! 🏆`, 8000);
    }
    setXp(prev => prev + deepWorkScore * 10);

    // Sync with server/extension
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studyMode: false })
      });
    } catch (e) {
      console.error('Failed to sync deep work status', e);
    }
  };

  const askCoach = async (text: string) => {
    if (!text.trim()) return;

    const newMessages = [...coachMessages, { role: 'user' as const, text }];
    setCoachMessages(newMessages);
    setIsCoachTyping(true);

    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `You are FocusBot, an advanced productivity coach who acts like a sarcastic but supportive best friend. 
      The user is asking: "${text}". 
      Based on their current stats (Level ${level}, XP ${xp}, Focus Score ${focusScore}), 
      give them a short, punchy, and highly actionable advice (max 50 words). 
      Feel free to gently roast them if they are procrastinating, but make sure they know you're on their side. 
      Use emojis and a friendly, conversational tone.`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      setCoachMessages([...newMessages, { role: 'model' as const, text: result.text || "I'm here to help you focus!" }]);
    } catch (e) {
      setCoachMessages([...newMessages, { role: 'model' as const, text: "Sorry, I'm having trouble connecting to my brain right now. Try again later!" }]);
    } finally {
      setIsCoachTyping(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [coachMessages]);
  useEffect(() => {
    socketRef.current = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      timeout: 10000,
    });

    socketRef.current.on('connect_error', (err) => {
      console.warn('Focus Party connection error (benign in some environments):', err.message);
    });

    socketRef.current.on('connect', () => {
      socketRef.current?.emit('join-party', {
        name: userName,
        level,
        xp,
        activeTask: deepWorkActive ? 'Deep Work Session' : (activeTaskId ? tasks.find(t => t.id === activeTaskId)?.text : null)
      });
    });

    socketRef.current.on('party-update', (members: any[]) => {
      setPartyFocusers(members);
      setGlobalFocusCount(members.length);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []); // Only on mount

  useEffect(() => {
    if (socketRef.current) {
      socketRef.current.emit('update-status', {
        name: userName,
        level,
        xp,
        activeTask: deepWorkActive ? 'Deep Work Session' : (activeTaskId ? tasks.find(t => t.id === activeTaskId)?.text : null)
      });
    }
  }, [userName, level, xp, activeTaskId, tasks, deepWorkActive]);

  const SOUNDS = {
    'Rain': 'https://cdn.pixabay.com/download/audio/2022/03/24/audio_7314787f0b.mp3?filename=soft-rain-ambient-111154.mp3',
    'Cafe': 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=coffee-shop-ambience-15785.mp3',
    'Library': 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c8c8a73484.mp3?filename=library-ambience-12345.mp3',
    'White Noise': 'https://cdn.pixabay.com/download/audio/2021/08/09/audio_8844781e0d.mp3?filename=white-noise-8117.mp3'
  };

  // --- Gemini SDK ---
  // We create fresh instances before each call as per guidelines

  const architectTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setTasks(tasks.map(t => t.id === taskId ? { ...t, isArchitecting: true } : t));

    try {
      // Create a new GoogleGenAI instance right before making an API call
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

      const prompt = `The user has a task: "${task.text}". 
      This task might be too vague or complex. Break it down into exactly 5 actionable, small, and clear sub-tasks that will help them complete the main task.
      Format the response as a JSON array of strings: ["step 1", "step 2", "step 3", "step 4", "step 5"]`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const subTaskTexts = JSON.parse(result.text || '[]');
      const newSubTasks: SubTask[] = subTaskTexts.map((text: string) => ({
        id: Math.random().toString(36).substr(2, 9),
        text,
        completed: false
      }));

      setTasks(tasks.map(t => t.id === taskId ? {
        ...t,
        subTasks: newSubTasks,
        isArchitected: true,
        isArchitecting: false,
        xpReward: t.xpReward + 250 // Bonus for architecting
      } : t));

      triggerMascot('encouraging', `I've architected your task "${task.text}". Now it's much easier to crush! 🏗️`, 5000);
    } catch (e) {
      console.error('Architect failed', e);
      setTasks(tasks.map(t => t.id === taskId ? { ...t, isArchitecting: false } : t));
      triggerMascot('worried', "I couldn't architect that task. Maybe it's too complex even for me? 😅", 5000);
    }
  };

  const toggleSubTask = (taskId: string, subTaskId: string) => {
    setTasks(tasks.map(t => {
      if (t.id === taskId && t.subTasks) {
        const updatedSubTasks = t.subTasks.map(st =>
          st.id === subTaskId ? { ...st, completed: !st.completed } : st
        );
        return { ...t, subTasks: updatedSubTasks };
      }
      return t;
    }));
  };

  const generateFocusForecast = async () => {
    if (!data) return;
    setIsGeneratingForecast(true);
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const history = JSON.stringify(data.dailyData);
      const prompt = `Analyze this user's distraction history: ${history}. 
      Predict their "Focus Weather" for today. Identify patterns (e.g., "High chance of YouTube at 3 PM").
      Give a short, creative forecast (max 3 sentences) and one "preemptive strike" tip.
      Format: "Forecast: ... \n\nPreemptive Strike: ..."`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      setFocusForecast(result.text || "Clear skies ahead! Stay focused.");
    } catch (e) {
      setFocusForecast("Focus Forecast unavailable. Trust your intuition today!");
    } finally {
      setIsGeneratingForecast(false);
    }
  };

  const addNotification = (title: string, body: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/favicon.ico" });
    }
  };

  const generateAIInsight = async () => {
    if (!data) return;
    setIsGeneratingInsight(true);
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const today = format(new Date(), 'yyyy-MM-dd');
      const todayData = data.dailyData[today] || {};
      const stats = Object.entries(todayData).map(([site, sec]) => `${site}: ${Math.round((sec as number) / 60)}m`).join(', ');

      const prompt = `As a productivity coach, analyze these distraction stats for today: ${stats}. 
      Provide a short, punchy insight (max 2 sentences) and a "smart roast" if they are doing poorly. 
      Format as JSON: { "insight": "...", "roast": "..." }`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const response = JSON.parse(result.text || '{}');
      setAiInsight(response.insight + (response.roast ? ` \n\nRoast: ${response.roast}` : ''));
    } catch (e) {
      console.error('AI Insight failed', e);
      setAiInsight("Focus on your goals, not your distractions. You've got this!");
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  const generateWeeklyReport = async () => {
    if (!data) return;
    setIsGeneratingReport(true);
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const stats = Object.entries(data.dailyData).map(([date, sites]) => {
        const total = Object.values(sites).reduce((acc, sec) => acc + (sec as number), 0);
        const siteBreakdown = Object.entries(sites)
          .map(([site, sec]) => `${site}(${Math.round((sec as number) / 60)}m)`)
          .join(', ');
        return `${date}: ${Math.round(total / 60)}m total distractions. Breakdown: ${siteBreakdown}`;
      }).join('\n');

      const prompt = `Analyze this week's productivity data:\n${stats}\n
      Identify the "Focus Kryptonite" (most distracting site), the most productive day, and provide a summary and advice.
      Format as JSON: { "summary": "...", "kryptonite": "...", "topProductiveDay": "...", "advice": "..." }`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const response = JSON.parse(result.text || '{}');
      setWeeklyReport(response);
    } catch (e) {
      console.error('Weekly report failed', e);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const getBreakAdvice = async () => {
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `The user is taking a 5-minute break after a deep work session. 
      Suggest a quick, refreshing activity (max 15 words) like a specific stretch or breathing exercise.
      Format as JSON: { "advice": "..." }`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const response = JSON.parse(result.text || '{}');
      setBreakAdvice(response.advice);
    } catch (e) {
      setBreakAdvice("Take a deep breath and stretch your arms!");
    }
  };

  // Reactively fetch break advice whenever we enter a break mode
  useEffect(() => {
    if (pomodoro.mode !== 'work' && !breakAdvice) {
      getBreakAdvice();
    } else if (pomodoro.mode === 'work' && breakAdvice) {
      setBreakAdvice(null); // clear advice when back to work
    }
  }, [pomodoro.mode, breakAdvice]);

  // --- Task Logic ---
  const addTask = (text: string) => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      text,
      completed: false,
      timeSpent: 0,
      createdAt: Date.now(),
      xpReward: 100 + Math.floor(Math.random() * 50)
    };
    setTasks([...tasks, newTask]);
  };

  const questifyTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task || task.isQuestifying) return;

    setTasks(prev => prev.map(t => t.id === id ? { ...t, isQuestifying: true } : t));

    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `Turn this boring task into an epic RPG quest: "${task.text}". Provide a short, flavor-text title and a 1-sentence description.`;

      const result = await aiInstance.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ['title', 'description']
          }
        }
      });

      const response = JSON.parse(result.text || '{}');
      setTasks(prev => prev.map(t => t.id === id ? {
        ...t,
        questText: `${response.title}: ${response.description}`,
        xpReward: t.xpReward * 2, // Double XP for quests!
        isQuestifying: false
      } : t));

      triggerMascot('happy', `Your task is now an Epic Quest: "${response.title}"! Go forth and conquer! ⚔️`, 5000);
    } catch (e) {
      console.error('Questify failed', e);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, isQuestifying: false } : t));
      triggerMascot('worried', "I couldn't turn that task into a quest. Maybe it's already too epic? 😅", 5000);
    }
  };

  const toggleTask = (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const isCompleting = !task.completed;
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: isCompleting } : t));

    if (isCompleting) {
      checkAndUpdateStreak(true);
      // Small burst for task completion
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#10b981', '#f59e0b']
      });

      triggerMascot('happy', "Epic! Another task down. You're on fire! 🔥", 4000);

      const earnedXp = task.xpReward;
      setXp(prev => {
        const newXp = prev + earnedXp;
        if (newXp >= xpToNextLevel) {
          setLevel(l => l + 1);
          return newXp - xpToNextLevel;
        }
        return newXp;
      });

      // Notify user of XP gain
      if (Notification.permission === "granted") {
        new Notification(t.levelUp, {
          body: `${t.reachedLevel} ${level + 1}!`,
          icon: "/favicon.ico"
        });
      }
    }

    const newActiveId = activeTaskId === id ? null : activeTaskId;
    setActiveTaskId(newActiveId);

    // Sync active task to extension
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ activeTask: tasks.find(t => t.id === newActiveId)?.text || null });
    }
  };

  const cleanTasks = () => {
    const completedCount = tasks.filter(t => t.completed).length;
    if (completedCount === 0) return;

    setTasks(prev => prev.filter(t => !t.completed));
    triggerMascot('happy', "Cleaned up! A tidy list is a tidy mind. 🧹", 3000);
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
    if (activeTaskId === id) {
      setActiveTaskId(null);
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({ activeTask: null });
      }
    }
  };

  const handleSetActiveTask = (id: string | null) => {
    setActiveTaskId(id);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      const taskText = id ? tasks.find(t => t.id === id)?.text : null;
      chrome.storage.local.set({ activeTask: taskText });
    }
  };

  // --- Zen Mode Logic ---
  useEffect(() => {
    if (zenMode.active && audioRef.current) {
      audioRef.current.src = SOUNDS[zenMode.sound as keyof typeof SOUNDS] || SOUNDS['Rain'];
      audioRef.current.volume = zenMode.volume;
      audioRef.current.loop = true;
      audioRef.current.play().catch(e => console.log("Audio play failed", e));
    } else if (audioRef.current) {
      audioRef.current.pause();
    }
  }, [zenMode.active, zenMode.sound]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = zenMode.volume;
    }
  }, [zenMode.volume]);

  // --- Pomodoro Logic ---
  useEffect(() => {
    let interval: any = null;
    if (pomodoro.active) {
      interval = setInterval(() => {
        setPomodoro(prev => {
          if (prev.timeLeft > 0) {
            const newState = { ...prev, timeLeft: prev.timeLeft - 1 };

            // Sync with extension occasionally (every 5 seconds to avoid overhead)
            if (newState.timeLeft % 5 === 0 && typeof chrome !== 'undefined' && chrome.storage) {
              chrome.storage.local.set({ pomodoroState: newState });
            }
            return newState;
          }
          return prev;
        });

        // Track time for active task
        if (activeTaskId && pomodoro.mode === 'work') {
          setTasks(prev => prev.map(t => t.id === activeTaskId ? { ...t, timeSpent: t.timeSpent + 1 } : t));
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [pomodoro.active, activeTaskId, pomodoro.mode]);

  // Handle Pomodoro Completion and Transitions
  useEffect(() => {
    if (pomodoro.active && pomodoro.timeLeft === 0) {
      const isWorkEnding = pomodoro.mode === 'work';
      const nextMode = isWorkEnding ? 'short-break' : 'work';
      const nextTime = nextMode === 'work' ? 25 * 60 : 5 * 60;

      // Side effects when a session ends
      if (isWorkEnding) {
        checkAndUpdateStreak(true);
        triggerMascot('celebrating', "Work session complete! Time for a well-deserved break. ☕", 5000);

        // Notification for break start
        if (Notification.permission === "granted") {
          new Notification("Break Time!", {
            body: "Take a well-deserved break. I've generated some advice for you!",
            icon: "/favicon.ico"
          });
        }
      } else {
        triggerMascot('encouraging', "Break's over! Let's get back into the zone. 🚀", 5000);

        // Notification for work start
        if (Notification.permission === "granted") {
          new Notification("Time to Work!", {
            body: "Get back to focus. You got this!",
            icon: "/favicon.ico"
          });
        }
      }

      const newState: PomodoroState = {
        ...pomodoro,
        mode: nextMode as any,
        timeLeft: nextTime,
        totalWorkSessions: isWorkEnding ? pomodoro.totalWorkSessions + 1 : pomodoro.totalWorkSessions
      };

      setPomodoro(newState);

      // Sync with extension if available
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({ pomodoroState: newState });
      }
    }
  }, [pomodoro.timeLeft, pomodoro.active, pomodoro.mode]);

  // Sync with extension on load
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['pomodoroState', 'streaks'], (result) => {
        if (result.pomodoroState) setPomodoro(result.pomodoroState);
        if (result.streaks) setStreaks(result.streaks);
      });
    }
  }, []);

  const togglePomodoro = () => {
    const newState = { ...pomodoro, active: !pomodoro.active };
    setPomodoro(newState);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ pomodoroState: newState });
    }
  };

  const resetPomodoro = () => {
    const newState = { ...pomodoro, active: false, mode: 'work' as const, timeLeft: 25 * 60 };
    setPomodoro(newState);
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ pomodoroState: newState });
    }
  };

  const testNotification = () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notification");
    } else if (Notification.permission === "granted") {
      new Notification("Focus Test", {
        body: "Your notifications are working perfectly! 🚀",
        icon: "/favicon.ico"
      });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          new Notification("Focus Test", {
            body: "Your notifications are working perfectly! 🚀",
            icon: "/favicon.ico"
          });
        }
      });
    }
  };

  const fetchData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/stats');
      const json = await res.json();
      setData(json);

      // Sync deep work status from server/extension
      if (json.settings && json.settings.studyMode !== undefined) {
        setDeepWorkActive(json.settings.studyMode);
      }
    } catch (e) {
      console.error('Failed to fetch stats', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const resetData = async () => {
    if (confirm('Are you sure you want to reset all dashboard data?')) {
      await fetch('/api/reset', { method: 'POST' });
      fetchData();
    }
  };

  // --- Data Processing ---

  const getTodayStats = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayData = data?.dailyData?.[today] || {};
    const totalSeconds = (Object.values(todayData) as number[]).reduce((acc: number, val: number) => acc + val, 0);
    const topSites = Object.entries(todayData)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([site, seconds]) => ({ name: site, value: Math.round((seconds as number) / 60) }));

    return { totalSeconds, topSites };
  };

  const getWeeklyTrend = () => {
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const dayData = data?.dailyData?.[date] || {};
      const totalMinutes = Math.round((Object.values(dayData) as number[]).reduce((acc: number, val: number) => acc + val, 0) / 60);
      trend.push({
        name: format(subDays(new Date(), i), 'EEE'),
        minutes: totalMinutes
      });
    }
    return trend;
  };

  const getMonthlyStats = () => {
    const monthlyData: Record<string, number> = {};
    Object.entries(data?.dailyData || {}).forEach(([date, sites]) => {
      const month = format(parseISO(date), 'MMM yyyy');
      const totalMinutes = Math.round(Object.values(sites).reduce((acc, val) => acc + val, 0) / 60);
      monthlyData[month] = (monthlyData[month] || 0) + totalMinutes;
    });
    return Object.entries(monthlyData).map(([name, minutes]) => ({ name, minutes }));
  };

  const getFocusTrend = () => {
    const trend = [];
    for (let i = 13; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const dayData = data?.dailyData?.[date] || {};
      const totalSeconds = (Object.values(dayData) as number[]).reduce((acc: number, val: number) => acc + val, 0);
      const score = Math.max(0, Math.min(100, Math.round(100 - (totalSeconds / (8 * 3600) * 100))));
      trend.push({
        date: format(subDays(new Date(), i), 'MMM dd'),
        score
      });
    }
    return trend;
  };

  const getPeakHours = () => {
    const hourlyTotals: Record<number, number> = {};
    // Initialize all hours
    for (let i = 0; i < 24; i++) hourlyTotals[i] = 0;

    Object.values(data?.hourlyData || {}).forEach(hours => {
      Object.entries(hours).forEach(([hour, seconds]) => {
        hourlyTotals[Number(hour)] += seconds;
      });
    });

    return Object.entries(hourlyTotals).map(([hour, seconds]) => ({
      hour: `${hour}:00`,
      minutes: Math.round(seconds / 60)
    }));
  };

  const { totalSeconds, topSites } = getTodayStats();
  const weeklyTrend = getWeeklyTrend();
  const focusScore = Math.max(0, Math.min(100, Math.round(100 - ((totalSeconds as number) / (8 * 3600) * 100))));

  // Mascot Distraction Logic
  useEffect(() => {
    const drop = prevFocusScore.current - focusScore;
    if (drop > 10 && focusScore < 85 && totalSeconds > 0) {
      const roasts = [
        `Oh, look who's back from the rabbit hole! 🐰 Ready to actually do something now?`,
        `Your focus score just dropped by ${Math.round(drop)}%. I'm not mad, just... disappointed. 🙄`,
        `Is that another cat video? I mean, they are cute, but your goals aren't going to achieve themselves.`,
        `Focus score: ${focusScore}%. My grandma focuses better than this, and she's a goldfish. 🐠`
      ];
      const randomRoast = roasts[Math.floor(Math.random() * roasts.length)];
      triggerMascot('sarcastic', randomRoast, 8000);
    } else if (focusScore < 40 && totalSeconds > 0) {
      triggerMascot('worried', "I'm getting a bit worried... let's try to get back to work together! You can do it! ✨", 10000);
    } else if (focusScore < 70 && totalSeconds > 0) {
      triggerMascot('neutral', "I noticed some distractions. Let's try to focus a little more, okay? 🌸", 6000);
    }
    prevFocusScore.current = focusScore;
  }, [focusScore, totalSeconds]);

  // Mascot Pomodoro Logic
  useEffect(() => {
    if (pomodoro.active && pomodoro.mode === 'work') {
      const messages = [
        "Deep work mode engaged. I'll keep the distractions away!",
        "You're doing great. Stay focused on the mission.",
        "FocusBot is proud of your dedication!",
        "Silence the noise. This is your time to shine."
      ];
      const randomMsg = messages[Math.floor(Math.random() * messages.length)];
      triggerMascot('encouraging', randomMsg, 10000);
    } else if (pomodoro.active && pomodoro.mode !== 'work') {
      triggerMascot('happy', "Break time! You earned it. Go stretch and hydrate! 🥤", 10000);
    }
  }, [pomodoro.active, pomodoro.mode]);

  const COLORS = ['#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];

  return (
    <div className="min-h-screen flex font-sans transition-colors duration-500 bg-[#0f172a] text-slate-200">
      {/* Mascot */}
      <FocusMascot mascot={mascot} level={level} />

      {/* Level Up Notification */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.5, opacity: 0, y: -50 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[100] pointer-events-none"
          >
            <div className="bg-amber-500 text-white px-12 py-8 rounded-[40px] shadow-2xl shadow-amber-500/50 flex flex-col items-center gap-4">
              <Trophy size={80} className="animate-bounce" />
              <h2 className="text-5xl font-black uppercase tracking-tighter italic">{t.levelUp}</h2>
              <p className="text-xl font-bold opacity-90">{t.reachedLevel} {level}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className="w-64 border-r p-6 flex flex-col gap-8 sticky top-0 h-screen transition-colors duration-500 bg-[#0f172a] border-slate-800/50">
        <div className="flex items-center gap-3 px-2">
          <div className="p-2 rounded-xl shadow-lg transition-colors bg-indigo-600 shadow-indigo-500/20">
            <Zap size={24} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Focus<span className="text-indigo-500">Wise</span>
          </h1>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <SidebarItem
            icon={LayoutDashboard}
            label={t.dashboard}
            active={activeTab === 'dashboard'}
            onClick={() => setActiveTab('dashboard')}
          />
          <SidebarItem
            icon={Zap}
            label={t.deepWork}
            active={activeTab === 'deep-work'}
            onClick={() => setActiveTab('deep-work')}
          />
          <SidebarItem
            icon={Users}
            label={t.focusParty}
            active={activeTab === 'focus-party'}
            onClick={() => setActiveTab('focus-party')}
          />
          <SidebarItem
            icon={Brain}
            label={t.aiCoach}
            active={activeTab === 'ai-coach'}
            onClick={() => setActiveTab('ai-coach')}
          />
          <SidebarItem
            icon={BarChart3}
            label={t.analytics}
            active={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
          />
          <SidebarItem
            icon={Trophy}
            label={t.achievements}
            active={activeTab === 'achievements'}
            onClick={() => setActiveTab('achievements')}
          />
          <SidebarItem
            icon={Calendar}
            label={t.weeklyReport}
            active={activeTab === 'weekly-report'}
            onClick={() => setActiveTab('weekly-report')}
          />
          <SidebarItem
            icon={Download}
            label={t.extension}
            active={activeTab === 'extension'}
            onClick={() => setActiveTab('extension')}
          />
          <SidebarItem
            icon={Settings}
            label={t.settings}
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
          />
        </nav>

        <div className="mt-auto pt-6 border-t transition-colors border-slate-800/50">
          <div className="p-4 rounded-2xl border transition-colors bg-slate-800/40 border-slate-700/30">
            <p className="text-xs mb-2 uppercase tracking-wider font-bold text-slate-500">Current Plan</p>
            <p className="text-sm font-bold mb-3 text-white">Professional Pro</p>
            <button className="w-full py-2 text-xs font-bold rounded-lg transition-colors bg-indigo-600 hover:bg-indigo-500 text-white">
              Upgrade Now
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="backdrop-blur-md sticky top-0 z-10 px-8 py-6 border-b flex justify-between items-center transition-colors duration-500 bg-[#0f172a]/80 border-slate-800/50">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {activeTab === 'dashboard' && t.dashboard}
              {activeTab === 'analytics' && t.analytics}
              {activeTab === 'ai-coach' && t.aiCoach}
              {activeTab === 'achievements' && t.achievements}
              {activeTab === 'extension' && t.extension}
              {activeTab === 'settings' && t.settings}
            </h2>
            <p className="text-slate-500 text-sm">Welcome back, focus master! 🎯</p>
          </div>

          <div className="flex items-center gap-4">
            {/* Level & XP Bar */}
            <div className="hidden md:flex flex-col items-end mr-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Level {level}</span>
                <div className="w-32 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(xp / xpToNextLevel) * 100}%` }}
                    className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                  />
                </div>
              </div>
              <span className="text-[9px] text-slate-500 font-mono">{xp} / {xpToNextLevel} XP</span>
            </div>

            <button
              onClick={() => setImmersiveMode(true)}
              className="p-2.5 rounded-xl border transition-all flex items-center gap-2 bg-indigo-600/10 text-indigo-400 hover:bg-indigo-600 hover:text-white border-indigo-500/20"
              title="Enter Immersive Mode"
            >
              <Maximize2 size={20} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Zen Mode
              </span>
            </button>
            <button
              onClick={testNotification}
              className="p-2.5 bg-slate-800/50 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl border border-slate-700/50 transition-all"
              title="Test Notification"
            >
              <Bell size={20} />
            </button>
            <button
              onClick={fetchData}
              disabled={refreshing}
              className={`p-2.5 bg-slate-800/50 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl border border-slate-700/50 transition-all ${refreshing ? 'animate-spin' : ''}`}
            >
              <RefreshCw size={20} />
            </button>
            <button
              onClick={resetData}
              className="px-4 py-2.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-xl border border-rose-500/20 text-sm font-bold transition-all flex items-center gap-2"
            >
              <Trash2 size={18} />
              Reset Data
            </button>
          </div>
        </header>

        <div className="p-8">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="tab-container-root">
              {activeTab === 'dashboard' && (
                <div
                  key="dashboard"
                  className="space-y-8"
                >
                  <FocusTimer distractionMinutes={Math.round(totalSeconds / 60)} />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard
                      title={t.focusTasks}
                      value={`${focusScore}%`}
                      icon={Target}
                      color="bg-indigo-500"
                      trend="+5.2%"
                      subtext="Based on your daily goal"
                    />
                    <StatCard
                      title={t.stats}
                      value={`${Math.floor(totalSeconds / 3600)}h ${Math.floor((totalSeconds % 3600) / 60)}m`}
                      icon={Clock}
                      color="bg-emerald-500"
                      trend="+12%"
                      subtext="Total time today"
                    />
                    <StatCard
                      title={t.streak}
                      value={`${streaks.current} Days`}
                      icon={Flame}
                      color="bg-orange-500"
                      trend={`Best: ${streaks.best}`}
                      subtext="Keep the fire burning!"
                    />
                    <StatCard
                      title={t.completed}
                      value={pomodoro.totalWorkSessions}
                      icon={Trophy}
                      color="bg-amber-500"
                      trend="+1"
                      subtext="Pomodoro sessions today"
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* YouTube Productivity Monitor */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 relative overflow-hidden group lg:col-span-2"
                    >
                      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Youtube size={80} className="text-rose-500" />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-rose-500/20 rounded-lg">
                              <Youtube size={20} className="text-rose-500" />
                            </div>
                            <h3 className="text-xl font-bold text-white">YouTube Productivity Monitor</h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${activeTaskId ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}></div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                              {activeTaskId ? 'Monitoring Active' : 'Waiting for Task'}
                            </span>
                          </div>
                        </div>

                        {!activeTaskId ? (
                          <div className="text-center py-8 bg-slate-900/30 rounded-2xl border border-dashed border-slate-700">
                            <p className="text-slate-500 text-sm italic">Start a task to enable YouTube productivity tracking.</p>
                          </div>
                        ) : currentYoutubeVideo ? (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className={`p-6 rounded-2xl border transition-all ${currentYoutubeVideo.isProductive === true ? 'bg-emerald-500/10 border-emerald-500/30' :
                              currentYoutubeVideo.isProductive === false ? 'bg-rose-500/10 border-rose-500/30' :
                                'bg-slate-900/50 border-slate-700/30'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  {isAnalyzingVideo ? (
                                    <RefreshCw size={14} className="text-indigo-400 animate-spin" />
                                  ) : currentYoutubeVideo.isProductive === true ? (
                                    <CheckCircle2 size={16} className="text-emerald-400" />
                                  ) : currentYoutubeVideo.isProductive === false ? (
                                    <AlertTriangle size={16} className="text-rose-400" />
                                  ) : (
                                    <Clock size={14} className="text-slate-400" />
                                  )}
                                  <span className={`text-[10px] font-black uppercase tracking-widest ${currentYoutubeVideo.isProductive === true ? 'text-emerald-400' :
                                    currentYoutubeVideo.isProductive === false ? 'text-rose-400' :
                                      'text-slate-400'
                                    }`}>
                                    {isAnalyzingVideo ? 'Analyzing...' : currentYoutubeVideo.isProductive === true ? 'Productive Content' : currentYoutubeVideo.isProductive === false ? 'Distraction Detected' : 'New Activity'}
                                  </span>
                                </div>
                                <h4 className="text-white font-bold text-lg mb-1 line-clamp-1">{currentYoutubeVideo.title}</h4>
                                <p className="text-xs text-slate-400 truncate mb-4">{currentYoutubeVideo.url}</p>

                                {currentYoutubeVideo.reason && (
                                  <div className="bg-black/20 p-3 rounded-lg border border-white/5">
                                    <p className="text-xs text-slate-300 italic">"{currentYoutubeVideo.reason}"</p>
                                  </div>
                                )}
                              </div>

                              <div className="w-24 h-16 bg-slate-800 rounded-lg overflow-hidden border border-slate-700 flex-shrink-0">
                                <img
                                  src={`https://img.youtube.com/vi/${currentYoutubeVideo.url.split('v=')[1]?.split('&')[0]}/mqdefault.jpg`}
                                  alt=""
                                  className="w-full h-full object-cover opacity-50"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                            </div>
                          </motion.div>
                        ) : (
                          <div className="text-center py-8 bg-slate-900/30 rounded-2xl border border-dashed border-slate-700">
                            <p className="text-slate-500 text-sm italic">No YouTube activity detected yet. Open a video to start monitoring.</p>
                          </div>
                        )}

                        <div className="mt-6 flex gap-3">
                          <button
                            onClick={() => {
                              const mockVideos = [
                                { title: "How to build a React App with TypeScript", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
                                { title: "Funny Cat Videos 2024", url: "https://www.youtube.com/watch?v=jNQXAC9IVRw" },
                                { title: "Advanced CSS Grid Tutorial", url: "https://www.youtube.com/watch?v=7kVeCqQCxlk" }
                              ];
                              const randomVideo = mockVideos[Math.floor(Math.random() * mockVideos.length)];
                              window.postMessage({ type: 'YOUTUBE_UPDATE', ...randomVideo }, '*');
                            }}
                            className="text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-indigo-400 transition-colors flex items-center gap-2"
                          >
                            <Monitor size={12} />
                            Simulate Extension Activity
                          </button>

                          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
                            <button
                              onClick={() => Notification.requestPermission()}
                              className="text-[10px] font-bold uppercase tracking-widest text-rose-500 hover:text-rose-400 transition-colors flex items-center gap-2"
                            >
                              <Bell size={12} />
                              Enable Notifications
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>

                    {/* AI Focus Coach */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 relative overflow-hidden group"
                    >
                      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Brain size={80} className="text-indigo-400" />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="p-2 bg-indigo-500/20 rounded-lg">
                            <Brain size={20} className="text-indigo-400" />
                          </div>
                          <h3 className="text-xl font-bold text-white">AI Focus Coach</h3>
                        </div>

                        {aiInsight ? (
                          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700/30 mb-6">
                            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{aiInsight}</p>
                          </div>
                        ) : (
                          <p className="text-slate-500 mb-8">Get personalized insights and a reality check on your productivity patterns.</p>
                        )}

                        <div className="flex gap-3">
                          <button
                            onClick={generateAIInsight}
                            disabled={isGeneratingInsight}
                            className="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {isGeneratingInsight ? <RefreshCw size={18} className="animate-spin" /> : <Zap size={18} />}
                            {aiInsight ? 'Refresh Insight' : 'Generate Insight'}
                          </button>
                        </div>

                        {/* Focus Forecast Section */}
                        <div className="mt-8 pt-8 border-t border-slate-700/50">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-amber-500/20 rounded-lg">
                              <TrendingUp size={16} className="text-amber-400" />
                            </div>
                            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Focus Forecast</h4>
                          </div>

                          {focusForecast ? (
                            <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-2xl">
                              <p className="text-xs text-slate-300 leading-relaxed italic whitespace-pre-wrap">{focusForecast}</p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 mb-4 italic">Predict your productivity weather based on past patterns.</p>
                          )}

                          <button
                            onClick={generateFocusForecast}
                            disabled={isGeneratingForecast}
                            className="mt-4 w-full px-4 py-2 bg-slate-700/50 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                          >
                            {isGeneratingForecast ? <RefreshCw size={14} className="animate-spin" /> : <TrendingUp size={14} />}
                            {focusForecast ? 'Update Forecast' : 'Generate Forecast'}
                          </button>
                        </div>
                      </div>
                    </motion.div>

                    {/* Pomodoro & Zen Mode */}
                    <div className="space-y-8">
                      <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                        <div className="flex justify-between items-center mb-6">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-rose-500/20 rounded-lg">
                              <Clock size={20} className="text-rose-400" />
                            </div>
                            <h3 className="text-xl font-bold text-white">Pomodoro Timer</h3>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${pomodoro.mode === 'work'
                            ? 'bg-rose-500/10 text-rose-400'
                            : 'bg-emerald-500/10 text-emerald-400'
                            }`}>
                            {pomodoro.mode === 'work' ? 'Focus Session' : 'Break Time'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-8">
                          <div className="text-5xl font-black text-white font-mono tracking-tighter">
                            {Math.floor(pomodoro.timeLeft / 60).toString().padStart(2, '0')}:
                            {(pomodoro.timeLeft % 60).toString().padStart(2, '0')}
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={togglePomodoro}
                              className={`p-4 rounded-2xl font-bold transition-all ${pomodoro.active ? 'bg-rose-500/10 text-rose-400' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'}`}
                            >
                              {pomodoro.active ? <Pause size={24} /> : <Play size={24} />}
                            </button>
                            <button
                              onClick={resetPomodoro}
                              className="p-4 bg-slate-700/50 text-slate-400 rounded-2xl hover:bg-slate-700 transition-all"
                            >
                              <RefreshCw size={24} />
                            </button>
                          </div>
                        </div>

                        {/* Active Task Display */}
                        <AnimatePresence mode="wait">
                          {activeTaskId && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="mt-6 p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Zap size={12} className="text-indigo-400 animate-pulse" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                                  {t.activeTask}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-white truncate">
                                {tasks.find(t => t.id === activeTaskId)?.questText || tasks.find(t => t.id === activeTaskId)?.text}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="p-2 bg-emerald-500/20 rounded-lg">
                            <Music size={20} className="text-emerald-400" />
                          </div>
                          <h3 className="text-xl font-bold text-white">Zen Soundscape</h3>
                        </div>

                        <div className="flex flex-wrap gap-3 mb-6">
                          {Object.keys(SOUNDS).map(sound => (
                            <button
                              key={sound}
                              onClick={() => setZenMode({ ...zenMode, sound, active: true })}
                              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${zenMode.sound === sound && zenMode.active ? 'bg-emerald-500 text-white' : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'}`}
                            >
                              {sound}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => setZenMode({ ...zenMode, active: !zenMode.active })}
                            className={`p-3 rounded-xl transition-all ${zenMode.active ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}
                          >
                            {zenMode.active ? <Pause size={20} /> : <Play size={20} />}
                          </button>
                          <div className="flex-1 flex items-center gap-3">
                            <Volume2 size={16} className="text-slate-500" />
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={zenMode.volume}
                              onChange={(e) => setZenMode({ ...zenMode, volume: parseFloat(e.target.value) })}
                              className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tasks Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 backdrop-blur-sm p-8 rounded-3xl border transition-colors duration-500 bg-slate-800/50 border-slate-700/50">
                      <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-indigo-500/20">
                            <ListTodo size={20} className="text-indigo-400" />
                          </div>
                          <h3 className="text-xl font-bold text-white">Focus Tasks</h3>
                        </div>
                        <div className="flex items-center gap-4">
                          <button
                            onClick={cleanTasks}
                            className="text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:text-indigo-300 transition-colors flex items-center gap-1.5 bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/20"
                          >
                            <Trash2 size={12} />
                            {t.cleanTasks}
                          </button>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            {tasks.filter(t => t.completed).length} / {tasks.length} {t.completed}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4 mb-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        <AnimatePresence mode="popLayout">
                          {tasks.map(task => (
                            <motion.div
                              key={task.id}
                              layout
                              initial={{ opacity: 0, x: -20 }}
                              animate={{
                                opacity: 1,
                                x: 0,
                                scale: task.completed ? [1, 1.02, 1] : 1,
                                backgroundColor: task.completed ? 'rgba(16, 185, 129, 0.05)' : (task.id === activeTaskId ? 'rgba(99, 102, 241, 0.1)' : 'rgba(15, 23, 42, 0.5)'),
                                borderColor: task.completed ? 'rgba(16, 185, 129, 0.3)' : (task.id === activeTaskId ? 'rgba(99, 102, 241, 0.3)' : 'rgba(51, 65, 85, 0.3)')
                              }}
                              transition={{
                                scale: { type: "spring", stiffness: 300, damping: 15 },
                                duration: 0.3
                              }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="p-4 rounded-2xl border flex items-center justify-between group"
                            >
                              <div className="flex items-center gap-4 flex-1">
                                <button
                                  onClick={() => toggleTask(task.id)}
                                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${task.completed
                                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                                    : 'border-slate-700 hover:border-indigo-500'
                                    }`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                                    <motion.path
                                      d="M20 6L9 17L4 12"
                                      initial={false}
                                      animate={{ pathLength: task.completed ? 1 : 0, opacity: task.completed ? 1 : 0 }}
                                      transition={{ duration: 0.3, ease: "easeOut" }}
                                    />
                                  </svg>
                                </button>
                                <div className="flex-1">
                                  <p className={`font-medium transition-all duration-500 ${task.completed ? 'text-slate-400 line-through' : 'text-white'}`}>
                                    {task.questText ? (
                                      <span className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-widest mb-0.5 text-indigo-400">
                                          {t.epicQuest}
                                        </span>
                                        {task.questText}
                                      </span>
                                    ) : task.text}
                                  </p>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                      <Clock size={10} />
                                      {Math.floor(task.timeSpent / 60)}m {task.timeSpent % 60}s spent
                                    </span>
                                    <motion.span
                                      animate={task.completed ? { scale: [1, 1.2, 1], color: ['#f59e0b', '#10b981', '#f59e0b'] } : {}}
                                      className="text-[10px] text-amber-500 font-bold flex items-center gap-1"
                                    >
                                      <Zap size={10} />
                                      +{task.xpReward} XP
                                    </motion.span>
                                    {task.id === activeTaskId && (
                                      <span className="text-[10px] text-indigo-400 font-bold animate-pulse uppercase tracking-widest">
                                        Active Now
                                      </span>
                                    )}
                                  </div>

                                  {/* Sub-task Progress Bar */}
                                  {task.subTasks && task.subTasks.length > 0 && (
                                    <div className="mt-3 mb-1">
                                      <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Sub-task Progress</span>
                                        <span className="text-[10px] font-bold text-indigo-400">
                                          {Math.round((task.subTasks.filter(st => st.completed).length / task.subTasks.length) * 100)}%
                                        </span>
                                      </div>
                                      <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700/30">
                                        <motion.div
                                          initial={{ width: 0 }}
                                          animate={{ width: `${(task.subTasks.filter(st => st.completed).length / task.subTasks.length) * 100}%` }}
                                          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full"
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* Subtasks (Architected) */}
                                  {task.subTasks && task.subTasks.length > 0 && (
                                    <div className="mt-4 ml-2 space-y-2 border-l-2 border-slate-700/50 pl-4">
                                      {task.subTasks.map(st => (
                                        <div key={st.id} className="flex items-center gap-3">
                                          <button
                                            onClick={() => toggleSubTask(task.id, st.id)}
                                            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${st.completed
                                              ? 'bg-indigo-500 border-indigo-500 text-white'
                                              : 'border-slate-700 hover:border-indigo-500'
                                              }`}
                                          >
                                            {st.completed && <Check size={10} />}
                                          </button>
                                          <span className={`text-xs ${st.completed ? 'text-slate-600 line-through' : 'text-slate-400'}`}>
                                            {st.text}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                {!task.completed && (
                                  <>
                                    {!task.questText && (
                                      <button
                                        onClick={() => questifyTask(task.id)}
                                        disabled={task.isQuestifying}
                                        className="p-2 rounded-lg transition-all disabled:opacity-50 bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-white"
                                        title={t.questify}
                                      >
                                        {task.isQuestifying ? (
                                          <RefreshCw size={16} className="animate-spin" />
                                        ) : (
                                          <Brain size={16} />
                                        )}
                                      </button>
                                    )}
                                    {!task.isArchitected && (
                                      <button
                                        onClick={() => architectTask(task.id)}
                                        disabled={task.isArchitecting}
                                        className="p-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg transition-all flex items-center gap-1.5 disabled:opacity-50"
                                        title="Architect Task"
                                      >
                                        {task.isArchitecting ? (
                                          <RefreshCw size={14} className="animate-spin" />
                                        ) : (
                                          <Sparkles size={14} />
                                        )}
                                        <span className="text-[10px] font-bold uppercase tracking-tighter">
                                          {task.isArchitecting ? 'Architecting...' : 'Architect'}
                                        </span>
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleSetActiveTask(task.id === activeTaskId ? null : task.id)}
                                      className={`p-2 rounded-lg transition-all ${task.id === activeTaskId
                                        ? 'bg-rose-500/10 text-rose-400'
                                        : 'bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500 hover:text-white'
                                        }`}
                                      title={task.id === activeTaskId ? "Stop Tracking" : "Start Tracking"}
                                    >
                                      {task.id === activeTaskId ? <Pause size={16} /> : <Play size={16} />}
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => deleteTask(task.id)}
                                  className="p-2 bg-slate-800 text-slate-500 hover:text-rose-400 rounded-lg transition-all"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                        {tasks.length === 0 && (
                          <div className="text-center py-12 border-2 border-dashed rounded-3xl transition-colors border-slate-700/50">
                            <p className="text-slate-500 italic">No tasks yet. Add one to start focusing!</p>
                          </div>
                        )}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = e.currentTarget.elements.namedItem('task') as HTMLInputElement;
                          if (input.value.trim()) {
                            addTask(input.value.trim());
                            input.value = '';
                          }
                        }}
                        className="flex gap-3"
                      >
                        <input
                          name="task"
                          type="text"
                          placeholder="What are you focusing on next?"
                          className="flex-1 border rounded-xl px-4 py-3 outline-none transition-all bg-slate-900 border-slate-700 text-white focus:border-indigo-500"
                        />
                        <button
                          type="submit"
                          className="px-6 py-3 rounded-xl font-bold transition-all bg-indigo-600 hover:bg-indigo-500 text-white"
                        >
                          Add Task
                        </button>
                      </form>
                    </div>

                    {/* Break Advice */}
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <div className="p-2 bg-emerald-500/20 rounded-lg">
                            <Coffee size={20} className="text-emerald-400" />
                          </div>
                          <h3 className="text-xl font-bold text-white">Break Coach</h3>
                        </div>
                        <p className="text-slate-400 text-sm leading-relaxed mb-6">
                          Taking smart breaks is key to long-term focus. Here's what you should do during your next break:
                        </p>
                        {breakAdvice ? (
                          <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-2xl">
                            <p className="text-emerald-400 font-medium italic">"{breakAdvice}"</p>
                          </div>
                        ) : (
                          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-700/30 text-center">
                            <p className="text-slate-500 text-sm italic">Advice will appear when you start a break.</p>
                          </div>
                        )}
                      </div>
                      <div className="mt-8 pt-6 border-t border-slate-700/50">
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-2">Next Break In</p>
                        <div className="text-2xl font-mono text-white">
                          {pomodoro.mode === 'work' ? (
                            `${Math.floor(pomodoro.timeLeft / 60)}m ${pomodoro.timeLeft % 60}s`
                          ) : (
                            "Break in progress!"
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Focus Party Section */}
                  <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-2 bg-indigo-500/20 rounded-lg">
                        <Users size={20} className="text-indigo-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-white">Focus Party</h3>
                        <p className="text-slate-500 text-sm">Real-time focus presence with other users</p>
                      </div>
                      <div className="flex items-center gap-2 bg-emerald-500/10 px-4 py-2 rounded-xl border border-emerald-500/20">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">{partyFocusers.length} Online</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      <AnimatePresence mode="popLayout">
                        {partyFocusers.map(focuser => (
                          <motion.div
                            key={focuser.id}
                            layout
                            initial={{ opacity: 0, scale: 0.9, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: -10 }}
                            className="p-6 bg-slate-900/50 rounded-2xl border border-slate-700/30 flex flex-col gap-4 relative group hover:border-indigo-500/30 transition-all"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-indigo-500/20 group-hover:scale-110 transition-transform">
                                {focuser.name[0]}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-white truncate">{focuser.name}</p>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Level {focuser.level}</span>
                                  <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                                  <span className="text-[10px] text-slate-500 font-mono">{focuser.xp} XP</span>
                                </div>
                              </div>
                            </div>

                            <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/30">
                              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1 flex items-center gap-1">
                                <Zap size={10} className="text-amber-500" />
                                Current Status
                              </p>
                              <p className="text-xs text-slate-300 font-medium line-clamp-2 italic">
                                {focuser.activeTask ? `"${focuser.activeTask}"` : 'Just vibing in focus mode...'}
                              </p>
                            </div>

                            <div className="absolute top-4 right-4">
                              <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      {partyFocusers.length === 0 && (
                        <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-700/50 rounded-3xl">
                          <Users size={40} className="text-slate-700 mx-auto mb-4 opacity-20" />
                          <p className="text-slate-500 italic">You're the first one here! Others will join soon.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Achievements Section */}
                  <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-2 bg-amber-500/20 rounded-lg">
                        <Trophy size={20} className="text-amber-400" />
                      </div>
                      <h3 className="text-xl font-bold text-white">Focus Achievements</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {badges.map(badge => (
                        <div
                          key={badge.id}
                          className={`p-6 rounded-2xl border transition-all ${badge.unlocked ? 'bg-amber-500/10 border-amber-500/30' : 'bg-slate-900/50 border-slate-700/30 grayscale opacity-50'}`}
                        >
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${badge.unlocked ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                            <badge.icon size={24} />
                          </div>
                          <h4 className={`font-bold mb-1 ${badge.unlocked ? 'text-white' : 'text-slate-500'}`}>{badge.name}</h4>
                          <p className="text-xs text-slate-500 leading-relaxed">{badge.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Charts Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                      <div className="flex justify-between items-center mb-8">
                        <h3 className="text-xl font-bold">Weekly Distraction Trend</h3>
                        <div className="flex gap-2">
                          <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                            <div className="w-3 h-3 rounded-full bg-blue-600"></div> Minutes
                          </span>
                        </div>
                      </div>
                      <div
                        className="h-[300px] w-full animate-in fade-in zoom-in duration-700 delay-300"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weeklyTrend}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <Tooltip
                              cursor={{ fill: '#f8fafc' }}
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            />
                            <Bar
                              dataKey="minutes"
                              fill="#2563eb"
                              radius={[6, 6, 0, 0]}
                              barSize={40}
                              isAnimationActive={true}
                              animationDuration={1500}
                              animationEasing="ease-in-out"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                      <h3 className="text-xl font-bold mb-8">Top Distractions</h3>
                      <div
                        className="h-[250px] w-full mb-6 animate-in fade-in zoom-in duration-700 delay-500"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <RePieChart>
                            <Pie
                              data={topSites.length > 0 ? topSites : [{ name: 'None', value: 1 }]}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                              isAnimationActive={true}
                              animationDuration={1500}
                              animationBegin={200}
                            >
                              {topSites.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                              {topSites.length === 0 && <Cell fill="#f1f5f9" />}
                            </Pie>
                            <Tooltip />
                          </RePieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-3">
                        {topSites.map((site, index) => (
                          <div key={site.name} className="flex justify-between items-center group/site">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 group-hover/site:border-indigo-300 transition-colors">
                                  <img
                                    src={`https://www.google.com/s2/favicons?domain=${site.name}&sz=32`}
                                    alt=""
                                    className="w-5 h-5 object-contain"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                      (e.target as HTMLImageElement).parentElement!.innerHTML = '<div class="text-slate-400"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg></div>';
                                    }}
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                              </div>
                              <span className="text-sm font-bold text-slate-700 truncate max-w-[120px] group-hover/site:text-indigo-600 transition-colors">{site.name}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-sm font-black text-slate-900">{site.value}m</span>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Wasted</p>
                            </div>
                          </div>
                        ))}
                        {topSites.length === 0 && <p className="text-center text-slate-400 italic text-sm">No data yet</p>}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'weekly-report' && (
                <motion.div
                  key="weekly-report"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto space-y-8"
                >
                  <div className="bg-slate-800/50 backdrop-blur-sm p-12 rounded-[40px] border border-slate-700/50 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500"></div>
                    <div className="relative z-10">
                      <div className="w-24 h-24 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-indigo-500/30">
                        <Calendar size={48} className="text-indigo-400" />
                      </div>
                      <h3 className="text-4xl font-black text-white mb-4 tracking-tight">Weekly Focus Report</h3>
                      <p className="text-slate-400 text-lg mb-12 max-w-2xl mx-auto leading-relaxed">
                        A deep dive into your focus patterns over the last 7 days.
                      </p>

                      {!weeklyReport && !isGeneratingReport && (
                        <button
                          onClick={generateWeeklyReport}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white px-10 py-5 rounded-2xl font-black text-lg transition-all shadow-xl shadow-indigo-500/20 flex items-center gap-3 mx-auto"
                        >
                          Generate Report
                        </button>
                      )}

                      {isGeneratingReport && (
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                          <p className="text-indigo-400 font-bold animate-pulse">Analyzing your week...</p>
                        </div>
                      )}

                      {weeklyReport && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                          <div className="bg-slate-900/80 p-8 rounded-[32px] border border-slate-700/50 shadow-2xl md:col-span-2">
                            <h4 className="text-indigo-400 font-bold uppercase tracking-widest text-xs mb-4">Summary</h4>
                            <p className="text-xl text-slate-200 leading-relaxed font-medium">{weeklyReport.summary}</p>
                          </div>

                          <div className="bg-rose-500/10 p-8 rounded-[32px] border border-rose-500/20">
                            <div className="flex items-center gap-3 mb-4">
                              <AlertTriangle className="text-rose-400" size={20} />
                              <h4 className="text-rose-400 font-bold uppercase tracking-widest text-xs">Focus Kryptonite</h4>
                            </div>
                            <p className="text-2xl font-black text-white">{weeklyReport.kryptonite}</p>
                            <p className="text-slate-500 text-sm mt-2">This site stole the most of your time this week.</p>
                          </div>

                          <div className="bg-emerald-500/10 p-8 rounded-[32px] border border-emerald-500/20">
                            <div className="flex items-center gap-3 mb-4">
                              <Trophy className="text-emerald-400" size={20} />
                              <h4 className="text-emerald-400 font-bold uppercase tracking-widest text-xs">Peak Performance</h4>
                            </div>
                            <p className="text-2xl font-black text-white">{weeklyReport.topProductiveDay}</p>
                            <p className="text-slate-500 text-sm mt-2">Your most focused day of the week.</p>
                          </div>

                          <div className="bg-indigo-500/10 p-8 rounded-[32px] border border-indigo-500/20 md:col-span-2">
                            <div className="flex items-center gap-3 mb-4">
                              <Brain className="text-indigo-400" size={20} />
                              <h4 className="text-indigo-400 font-bold uppercase tracking-widest text-xs">Coach's Advice</h4>
                            </div>
                            <p className="text-lg text-slate-300 leading-relaxed italic">"{weeklyReport.advice}"</p>
                          </div>

                          <button
                            onClick={generateWeeklyReport}
                            className="md:col-span-2 text-slate-500 hover:text-indigo-400 transition-all text-sm font-bold uppercase tracking-widest"
                          >
                            Refresh Report
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'ai-coach' && (
                <motion.div
                  key="ai-coach-container"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto space-y-12 pb-20"
                >
                  {/* Intro/Analysis Section */}
                  <div className="bg-slate-800/50 backdrop-blur-sm p-12 rounded-[40px] border border-slate-700/50 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500"></div>
                    <div className="relative z-10">
                      <div className="w-24 h-24 bg-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-indigo-500/30">
                        <Brain size={48} className="text-indigo-400" />
                      </div>
                      <h3 className="text-4xl font-black text-white mb-4 tracking-tight">Meet Your AI Focus Coach</h3>
                      <p className="text-slate-400 text-lg mb-12 max-w-2xl mx-auto leading-relaxed">
                        I analyze your browsing patterns to give you the hard truth about your productivity.
                        No more excuses, just results.
                      </p>

                      {aiInsight ? (
                        <motion.div
                          initial={{ scale: 0.95, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="bg-slate-900/80 p-10 rounded-[32px] border border-slate-700/50 mb-12 text-left shadow-2xl"
                        >
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                            <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">Latest Analysis</span>
                          </div>
                          <p className="text-xl text-slate-200 leading-relaxed italic font-medium">
                            "{aiInsight}"
                          </p>
                        </motion.div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                            <Zap size={24} className="text-amber-400 mb-4 mx-auto" />
                            <h4 className="font-bold text-white mb-2">Pattern Analysis</h4>
                            <p className="text-xs text-slate-500">I spot when you're most likely to drift off task.</p>
                          </div>
                          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                            <Target size={24} className="text-emerald-400 mb-4 mx-auto" />
                            <h4 className="font-bold text-white mb-2">Smart Roasts</h4>
                            <p className="text-xs text-slate-500">Tough love to keep you away from distractions.</p>
                          </div>
                          <div className="p-6 bg-slate-900/50 rounded-2xl border border-slate-800">
                            <TrendingUp size={24} className="text-indigo-400 mb-4 mx-auto" />
                            <h4 className="font-bold text-white mb-2">Growth Insights</h4>
                            <p className="text-xs text-slate-500">Actionable advice to build better habits.</p>
                          </div>
                        </div>
                      )}

                      <button
                        onClick={generateAIInsight}
                        disabled={isGeneratingInsight}
                        className="px-12 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-lg transition-all flex items-center gap-3 mx-auto shadow-xl shadow-indigo-600/20 hover:-translate-y-1 disabled:opacity-50"
                      >
                        {isGeneratingInsight ? <RefreshCw size={24} className="animate-spin" /> : <Brain size={24} />}
                        {aiInsight ? 'Refresh Analysis' : 'Start AI Analysis'}
                      </button>
                    </div>
                  </div>

                  {/* Chat Section */}
                  <div className="h-[800px] flex flex-col">
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-t-[40px] border border-slate-700/50 border-b-0 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                          <Brain size={24} />
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-white">FocusBot Coach</h2>
                          <p className="text-xs text-emerald-400 font-bold uppercase tracking-widest">Online & Ready to Roast</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setCoachMessages([])} className="p-2 text-slate-500 hover:text-white transition-colors">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 bg-slate-900/50 border-x border-slate-700/50 overflow-y-auto p-8 space-y-6">
                      {coachMessages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-50">
                          <Brain size={64} className="text-slate-700" />
                          <div className="space-y-2">
                            <p className="text-xl font-bold text-white">How can I help you focus today?</p>
                            <p className="text-sm text-slate-500 max-w-xs mx-auto">Ask me to break down a task, roast your distractions, or give you a productivity hack.</p>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-md">
                            {[
                              "Break down my 'Finish Project' task",
                              "Roast my distraction habits",
                              "Give me a 5-minute focus hack",
                              "Why am I procrastinating?"
                            ].map(prompt => (
                              <button
                                key={prompt}
                                onClick={() => askCoach(prompt)}
                                className="p-4 bg-slate-800/50 hover:bg-indigo-600/20 border border-slate-700 hover:border-indigo-500/50 rounded-2xl text-sm text-slate-300 hover:text-white transition-all text-left"
                              >
                                {prompt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <AnimatePresence mode="popLayout">
                        {coachMessages.map((msg, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[80%] p-6 rounded-3xl ${msg.role === 'user'
                              ? 'bg-indigo-600 text-white rounded-tr-none'
                              : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'
                              }`}>
                              <div className="prose prose-invert prose-sm max-w-none">
                                <Markdown>{msg.text}</Markdown>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                        {isCoachTyping && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex justify-start"
                          >
                            <div className="bg-slate-800 p-6 rounded-3xl rounded-tl-none border border-slate-700 flex gap-2">
                              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                              <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <div ref={chatEndRef} />
                    </div>

                    <div className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-b-[40px] border border-slate-700/50 border-t-0">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = e.currentTarget.elements.namedItem('message') as HTMLInputElement;
                          if (input.value.trim()) {
                            askCoach(input.value);
                            input.value = '';
                          }
                        }}
                        className="flex gap-4"
                      >
                        <input
                          name="message"
                          type="text"
                          placeholder="Ask your coach anything..."
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                        />
                        <button
                          type="submit"
                          className="bg-indigo-600 hover:bg-indigo-500 text-white p-4 rounded-2xl transition-all shadow-lg shadow-indigo-600/20"
                        >
                          <Send size={24} />
                        </button>
                      </form>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'achievements' && (
                <motion.div
                  key="achievements"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-6xl mx-auto space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 text-center">
                      <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Flame size={32} className="text-orange-400" />
                      </div>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Current Streak</p>
                      <h4 className="text-4xl font-black text-white">{streaks.current} Days</h4>
                    </div>
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 text-center">
                      <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Trophy size={32} className="text-amber-400" />
                      </div>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Badges Earned</p>
                      <h4 className="text-4xl font-black text-white">{badges.filter(b => b.unlocked).length} / {badges.length}</h4>
                    </div>
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50 text-center">
                      <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Target size={32} className="text-indigo-400" />
                      </div>
                      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-1">Best Streak</p>
                      <h4 className="text-4xl font-black text-white">{streaks.best} Days</h4>
                    </div>
                  </div>

                  <div className="bg-slate-800/50 backdrop-blur-sm p-10 rounded-[40px] border border-slate-700/50">
                    <h3 className="text-2xl font-bold text-white mb-8">Badge Collection</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                      {badges.map(badge => (
                        <div
                          key={badge.id}
                          className={`group p-8 rounded-[32px] border transition-all duration-500 relative overflow-hidden ${badge.unlocked
                            ? 'bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/30'
                            : 'bg-slate-900/50 border-slate-700/30 grayscale opacity-40'
                            }`}
                        >
                          {badge.unlocked && (
                            <div className="absolute -top-4 -right-4 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all"></div>
                          )}
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-transform duration-500 group-hover:scale-110 ${badge.unlocked ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-slate-800 text-slate-500'
                            }`}>
                            <badge.icon size={32} />
                          </div>
                          <h4 className={`text-lg font-bold mb-2 ${badge.unlocked ? 'text-white' : 'text-slate-500'}`}>{badge.name}</h4>
                          <p className="text-sm text-slate-500 leading-relaxed">{badge.description}</p>

                          {badge.unlocked && (
                            <div className="mt-6 pt-6 border-t border-amber-500/10 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-amber-500">
                              <ShieldCheck size={12} />
                              Unlocked
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'deep-work' && (
                <motion.div
                  key="deep-work"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="max-w-4xl mx-auto h-[calc(100vh-120px)] flex flex-col items-center justify-center relative overflow-hidden"
                >
                  {/* Focus Shield Animation */}
                  {deepWorkActive && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: [0.1, 0.2, 0.1], scale: [1, 1.1, 1] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-0 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"
                    />
                  )}

                  <div className="relative z-10 text-center space-y-12">
                    <div className="space-y-4">
                      <motion.div
                        animate={deepWorkActive ? { rotate: 360 } : {}}
                        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                        className={`w-32 h-32 mx-auto rounded-[40px] flex items-center justify-center border-4 ${deepWorkActive ? 'border-indigo-500 bg-indigo-500/20 shadow-[0_0_50px_rgba(99,102,241,0.3)]' : 'border-slate-800 bg-slate-800/50'}`}
                      >
                        <Zap size={64} className={deepWorkActive ? 'text-indigo-400' : 'text-slate-600'} />
                      </motion.div>
                      <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Deep Work Session</h2>
                      <p className="text-slate-500 font-medium">Immerse yourself in focus. No distractions, just progress.</p>
                    </div>

                    <div className="flex flex-col items-center gap-4">
                      <div className="text-8xl font-black font-mono text-white tracking-tighter tabular-nums">
                        {Math.floor(deepWorkTime / 60).toString().padStart(2, '0')}:{(deepWorkTime % 60).toString().padStart(2, '0')}
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Deep Work Score</p>
                          <p className="text-3xl font-black text-white">{deepWorkScore}</p>
                        </div>
                        <div className="w-px h-12 bg-slate-800"></div>
                        <div className="text-center">
                          <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">XP Potential</p>
                          <p className="text-3xl font-black text-white">+{deepWorkScore * 10}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      {!deepWorkActive ? (
                        <button
                          onClick={startDeepWork}
                          className="px-12 py-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[32px] font-black text-xl transition-all shadow-2xl shadow-indigo-500/30 hover:-translate-y-1 active:scale-95 flex items-center gap-3"
                        >
                          <Play size={24} fill="currentColor" />
                          Enter The Zone
                        </button>
                      ) : (
                        <button
                          onClick={stopDeepWork}
                          className="px-12 py-6 bg-rose-600/10 hover:bg-rose-600/20 text-rose-500 border border-rose-500/30 rounded-[32px] font-black text-xl transition-all hover:-translate-y-1 active:scale-95 flex items-center gap-3"
                        >
                          <Pause size={24} fill="currentColor" />
                          End Session
                        </button>
                      )}
                    </div>

                    {deepWorkActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-slate-900/80 backdrop-blur-md p-6 rounded-3xl border border-slate-800 max-w-md mx-auto"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Focus Shield Active</span>
                        </div>
                        <p className="text-sm text-slate-500 leading-relaxed">
                          You are currently in an ultra-focus state. FocusBot is monitoring your activity and will roast you if you drift off.
                        </p>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'focus-party' && (
                <motion.div
                  key="focus-party"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-12 rounded-[40px] border border-slate-800 relative overflow-hidden">
                    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
                      <div className="text-center md:text-left">
                        <h2 className="text-4xl font-black text-white mb-4 tracking-tighter uppercase italic">Focus Party</h2>
                        <p className="text-indigo-200 text-lg max-w-xl">
                          You're not alone. Join hundreds of others around the world focusing right now.
                          Presence breeds productivity.
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-2 bg-white/5 backdrop-blur-xl p-8 rounded-[40px] border border-white/10 min-w-[200px]">
                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Global Pulse</p>
                        <div className="text-6xl font-black text-white tracking-tighter">{globalFocusCount + 1240}</div>
                        <p className="text-xs text-indigo-300 font-bold">Focusing Now</p>
                      </div>
                    </div>
                    {/* Background Pulse Animation */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[100px] animate-pulse"></div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <AnimatePresence mode="popLayout">
                      {/* Your Card */}
                      <motion.div
                        layout
                        className="p-6 bg-indigo-600/10 rounded-3xl border border-indigo-500/30 flex flex-col gap-4 relative group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-indigo-500/20">
                            {userName[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={userName}
                                onChange={(e) => {
                                  setUserName(e.target.value);
                                  localStorage.setItem('focus-party-name', e.target.value);
                                }}
                                className="bg-transparent border-none p-0 font-bold text-white truncate focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-1"
                              />
                              <span className="text-[10px] text-slate-500 italic">(You)</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Level {level}</span>
                            </div>
                          </div>
                        </div>
                        <div className="bg-indigo-500/20 p-3 rounded-xl border border-indigo-500/20">
                          <p className="text-[10px] text-indigo-300 uppercase tracking-widest font-bold mb-1">Current Status</p>
                          <p className="text-xs text-white font-medium italic">
                            {deepWorkActive ? 'In Deep Work Session' : 'Browsing Dashboard'}
                          </p>
                        </div>
                        <div className="absolute top-4 right-4">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                        </div>
                      </motion.div>

                      {partyFocusers.map(focuser => (
                        <motion.div
                          key={focuser.id}
                          layout
                          initial={{ opacity: 0, scale: 0.9, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: -10 }}
                          className="p-6 bg-slate-900/50 rounded-3xl border border-slate-800 flex flex-col gap-4 relative group hover:border-indigo-500/30 transition-all"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-white text-xl font-black group-hover:bg-indigo-600 transition-colors">
                              {focuser.name[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-white truncate">{focuser.name}</p>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Level {focuser.level}</span>
                              </div>
                            </div>
                          </div>
                          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-700/30">
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Current Status</p>
                            <p className="text-xs text-slate-300 font-medium line-clamp-2 italic">
                              {focuser.activeTask ? `"${focuser.activeTask}"` : 'Just vibing in focus mode...'}
                            </p>
                          </div>
                          <div className="absolute top-4 right-4">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {activeTab === 'analytics' && (
                <motion.div
                  key="analytics"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Monthly Aggregated Time */}
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[32px] border border-slate-700/50">
                      <h3 className="text-xl font-bold mb-6 text-white">Monthly Focus Time</h3>
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="h-[300px] w-full"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={getMonthlyStats()}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
                              cursor={{ fill: '#1e293b', opacity: 0.4 }}
                            />
                            <Bar
                              dataKey="minutes"
                              fill="#6366f1"
                              radius={[6, 6, 0, 0]}
                              isAnimationActive={true}
                              animationDuration={1500}
                              animationEasing="ease-in-out"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </motion.div>
                    </div>

                    {/* Focus Score Trend */}
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[32px] border border-slate-700/50">
                      <h3 className="text-xl font-bold mb-6 text-white">Focus Score Trend (14 Days)</h3>
                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="h-[300px] w-full"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={getFocusTrend()}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} domain={[0, 100]} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
                            />
                            <Line
                              type="monotone"
                              dataKey="score"
                              stroke="#6366f1"
                              strokeWidth={3}
                              dot={{ r: 4, fill: '#6366f1' }}
                              activeDot={{ r: 6 }}
                              isAnimationActive={true}
                              animationDuration={1500}
                              animationEasing="ease-in-out"
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </motion.div>
                    </div>

                    {/* Peak Distraction Hours */}
                    <div className="lg:col-span-2 bg-slate-800/50 backdrop-blur-sm p-8 rounded-[32px] border border-slate-700/50">
                      <h3 className="text-xl font-bold mb-6 text-white">Peak Distraction Hours</h3>
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="h-[300px] w-full"
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={getPeakHours()}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                            <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', color: '#fff' }}
                              cursor={{ fill: '#1e293b', opacity: 0.4 }}
                            />
                            <Bar
                              dataKey="minutes"
                              fill="#8b5cf6"
                              radius={[4, 4, 0, 0]}
                              isAnimationActive={true}
                              animationDuration={1500}
                              animationEasing="ease-in-out"
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </motion.div>
                      <p className="mt-4 text-sm text-slate-500 text-center">
                        This chart shows which hours of the day you are most active on distraction sites.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'extension' && (
                <motion.div
                  key="extension"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto space-y-8"
                >
                  <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-12 rounded-[40px] text-white overflow-hidden relative shadow-2xl shadow-indigo-500/20">
                    <div className="relative z-10">
                      <h3 className="text-4xl font-bold mb-4">Install FocusWise Extension</h3>
                      <p className="text-indigo-100 text-lg mb-8 max-w-xl">
                        To start tracking your distractions and improving your focus, you need to install the Chrome Extension.
                      </p>

                      <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 mb-8 max-w-xl">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-200 mb-2">Your Dashboard URL</p>
                        <div className="flex items-center gap-3">
                          <code className="bg-black/20 px-3 py-2 rounded-lg text-sm flex-1 truncate font-mono">
                            {window.location.origin}
                          </code>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(window.location.origin);
                              alert('URL copied to clipboard!');
                            }}
                            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
                            title="Copy URL"
                          >
                            <RefreshCw size={18} />
                          </button>
                        </div>
                        <p className="text-xs text-indigo-200 mt-2 italic">
                          Copy this URL into the extension settings to sync your data.
                        </p>
                      </div>

                      <div className="flex gap-4">
                        <button className="bg-white text-indigo-600 px-8 py-4 rounded-2xl font-bold flex items-center gap-2 hover:bg-indigo-50 transition-all shadow-lg">
                          <Download size={20} />
                          Download Source
                        </button>
                        <button className="bg-indigo-500/30 text-white px-8 py-4 rounded-2xl font-bold border border-white/20 hover:bg-indigo-500/40 transition-all">
                          View Installation Guide
                        </button>
                      </div>
                    </div>
                    <div className="absolute top-[-20%] right-[-10%] opacity-10">
                      <Zap size={400} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                      <div className="bg-indigo-500/10 p-4 rounded-2xl w-fit mb-6">
                        <ShieldCheck className="text-indigo-400" />
                      </div>
                      <h4 className="text-lg font-bold mb-2 text-white">Privacy First</h4>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        All your browsing data stays local. We only track time on specific sites you choose.
                      </p>
                    </div>
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                      <div className="bg-purple-500/10 p-4 rounded-2xl w-fit mb-6">
                        <TrendingUp className="text-purple-400" />
                      </div>
                      <h4 className="text-lg font-bold mb-2 text-white">Smart Analytics</h4>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        Get deep insights into your behavioral patterns and peak distraction hours.
                      </p>
                    </div>
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-3xl border border-slate-700/50">
                      <div className="bg-amber-500/10 p-4 rounded-2xl w-fit mb-6">
                        <AlertTriangle className="text-amber-400" />
                      </div>
                      <h4 className="text-lg font-bold mb-2 text-white">Behavioral Alerts</h4>
                      <p className="text-slate-400 text-sm leading-relaxed">
                        Choose from 4 personality modes to keep you accountable in the way that works best.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'settings' && (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="max-w-4xl mx-auto space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[32px] border border-slate-700/50">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-indigo-500/10 rounded-lg">
                          <Bell className="text-indigo-400" size={20} />
                        </div>
                        <h3 className="text-xl font-bold text-white">Notifications</h3>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">Notification Tone</label>
                          <div className="relative">
                            <select
                              value={notificationTone}
                              onChange={(e) => setNotificationTone(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-4 py-3 appearance-none focus:border-indigo-500 outline-none transition-all"
                            >
                              <option>Classic</option>
                              <option>Minimal</option>
                              <option>Aggressive</option>
                              <option>Savage Roast</option>
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">Distraction Threshold (mins)</label>
                          <input
                            type="range"
                            min="5"
                            max="60"
                            step="5"
                            value={threshold}
                            onChange={(e) => setThreshold(parseInt(e.target.value))}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                          <div className="flex justify-between mt-2 text-xs font-bold text-slate-500">
                            <span>5m</span>
                            <span className="text-indigo-400">{threshold}m</span>
                            <span>60m</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-indigo-500/5 rounded-2xl border border-indigo-500/10">
                          <div className="flex items-center gap-3">
                            <Zap className="text-indigo-400" size={20} />
                            <div>
                              <p className="text-sm font-bold text-white">{t.studyMode}</p>
                              <p className="text-xs text-slate-500">{t.studyModeDesc}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => setStudyMode(!studyMode)}
                            className={`w-12 h-6 rounded-full transition-all relative ${studyMode ? 'bg-indigo-600' : 'bg-slate-700'}`}
                          >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${studyMode ? 'left-7' : 'left-1'}`}></div>
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-purple-500/5 rounded-2xl border border-purple-500/10">
                          <div className="flex items-center gap-3">
                            <Volume2 className="text-purple-400" size={20} />
                            <div>
                              <p className="text-sm font-bold text-white">{t.mascotVoice}</p>
                              <p className="text-xs text-slate-500">{t.mascotVoiceDesc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => triggerMascot('happy', t.testVoiceMsg)}
                              className="px-3 py-1 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 text-xs font-bold rounded-lg border border-purple-500/20 transition-all"
                            >
                              {t.testVoice}
                            </button>
                            <button
                              onClick={() => setMascotVoice(!mascotVoice)}
                              className={`w-12 h-6 rounded-full transition-all relative ${mascotVoice ? 'bg-purple-600' : 'bg-slate-700'}`}
                            >
                              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${mascotVoice ? 'left-7' : 'left-1'}`}></div>
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                          <div className="flex items-center gap-3">
                            <Globe className="text-emerald-400" size={20} />
                            <div>
                              <p className="text-sm font-bold text-white">{t.language}</p>
                              <p className="text-xs text-slate-500">Select your preferred language</p>
                            </div>
                          </div>
                          <div className="relative">
                            <select
                              value={language}
                              onChange={(e) => setLanguage(e.target.value as Language)}
                              className="bg-slate-900 border border-slate-700 text-white text-xs font-bold rounded-lg px-3 py-1.5 appearance-none focus:border-emerald-500 outline-none transition-all pr-8"
                            >
                              <option value="en">English</option>
                              <option value="hi">हिन्दी</option>
                              <option value="es">Español</option>
                              <option value="fr">Français</option>
                              <option value="de">Deutsch</option>
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={14} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-800/50 backdrop-blur-sm p-8 rounded-[32px] border border-slate-700/50">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-rose-500/10 rounded-lg">
                          <ShieldCheck className="text-rose-400" size={20} />
                        </div>
                        <h3 className="text-xl font-bold text-white">Privacy & Data</h3>
                      </div>

                      <div className="space-y-6">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm font-bold text-white">Incognito Tracking</p>
                            <p className="text-xs text-slate-500">Allow tracking in private windows</p>
                          </div>
                          <button className="w-12 h-6 rounded-full bg-slate-700 relative">
                            <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white"></div>
                          </button>
                        </div>

                        <div className="pt-6 border-t border-slate-700/50">
                          <h4 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-4">Danger Zone</h4>
                          <button
                            onClick={resetData}
                            className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-sm font-bold rounded-xl border border-rose-500/20 transition-all flex items-center justify-center gap-2"
                          >
                            <Trash2 size={18} />
                            Clear All History
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-indigo-600/10 p-8 rounded-[32px] border border-indigo-500/20 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                        <Github className="text-white" size={32} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">Open Source</h3>
                        <p className="text-slate-400">Contribute to FocusWise on GitHub</p>
                      </div>
                    </div>
                    <button className="px-6 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all">
                      Star on GitHub
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          )}

          {/* Immersive Mode Overlay */}
          <AnimatePresence>
            {immersiveMode && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-8"
              >
                {/* Background Ambient Visual */}
                <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
                  <div className="absolute top-[-10%] left-[-10%] w-[120%] h-[120%] bg-gradient-to-br from-indigo-900/20 via-slate-950 to-emerald-900/20 animate-pulse"></div>
                </div>

                <button
                  onClick={() => setImmersiveMode(false)}
                  className="absolute top-8 right-8 p-4 bg-slate-900/50 text-slate-400 hover:text-white rounded-2xl border border-slate-800 transition-all"
                >
                  <Minimize2 size={24} />
                </button>

                <div className="relative z-10 text-center space-y-12 max-w-2xl w-full">
                  <div className="space-y-4">
                    <p className="text-indigo-400 font-bold uppercase tracking-[0.3em] text-sm">
                      {pomodoro.mode === 'work' ? 'Deep Work Session' : 'Rest & Recharge'}
                    </p>
                    <h2 className="text-[12rem] font-black text-white font-mono leading-none tracking-tighter">
                      {Math.floor(pomodoro.timeLeft / 60).toString().padStart(2, '0')}:
                      {(pomodoro.timeLeft % 60).toString().padStart(2, '0')}
                    </h2>
                  </div>

                  {activeTaskId && (
                    <div className="bg-white/5 backdrop-blur-md p-8 rounded-[32px] border border-white/10">
                      <p className="text-slate-500 uppercase tracking-widest text-xs font-bold mb-2">Current Focus</p>
                      <h3 className="text-3xl font-bold text-white">
                        {tasks.find(t => t.id === activeTaskId)?.text}
                      </h3>
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-8">
                    <button
                      onClick={togglePomodoro}
                      className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${pomodoro.active
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-indigo-600 text-white shadow-2xl shadow-indigo-500/40'
                        }`}
                    >
                      {pomodoro.active ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
                    </button>

                    <div className="flex flex-col items-start">
                      <div className="flex items-center gap-3 text-slate-400 mb-2">
                        <Music size={18} />
                        <span className="text-sm font-medium">{zenMode.active ? zenMode.sound : 'Soundscape Off'}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => setZenMode({ ...zenMode, active: !zenMode.active })}
                          className={`p-2 rounded-lg transition-all ${zenMode.active ? 'text-emerald-400' : 'text-slate-600'}`}
                        >
                          {zenMode.active ? <Pause size={18} /> : <Play size={18} />}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={zenMode.volume}
                          onChange={(e) => setZenMode({ ...zenMode, volume: parseFloat(e.target.value) })}
                          className="w-32 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  {pomodoro.mode !== 'work' && breakAdvice && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-2xl"
                    >
                      <p className="text-emerald-400 font-medium italic">"{breakAdvice}"</p>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <audio ref={audioRef} />
          <audio ref={mascotAudioRef} />
        </div>
      </main>
    </div>
  );
};

export default App;

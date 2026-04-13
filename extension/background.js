/**
 * FocusWise Background Script
 * Handles distraction tracking, timers, and behavioral reminders.
 */

// Default distraction sites
const DEFAULT_SITES = [
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'youtube.com',
  'reddit.com',
  'netflix.com',
  'tiktok.com'
];

// Notification modes and their messages
const MODES = {
  GENTLE: {
    1: "Hey, just a reminder that you've been on this site for a minute.",
    2: "Maybe it's time to get back to work?",
    3: "You've been here for 3 minutes now. Let's focus!"
  },
  NORMAL: {
    1: "You've been distracted for 1 minute.",
    2: "Warning: 2 minutes spent on a distraction site.",
    3: "Distraction limit reached! Please return to your task."
  },
  ROAST: {
    1: "One minute wasted. Your future self is disappointed.",
    2: "Two minutes? Really? Is this what you do with your life?",
    3: "Three minutes of pure procrastination. Bravo. Now get back to work."
  },
  SAVAGE: {
    1: "Tick tock. That's 60 seconds you'll never get back.",
    2: "You're still here? Your productivity is a joke.",
    3: "GET OFF THIS SITE NOW. YOU ARE FAILING YOURSELF."
  }
};

let distractionSites = DEFAULT_SITES;
let notificationMode = 'NORMAL';
let syncInterval = null;

// Pomodoro State
let pomodoroState = {
  active: false,
  mode: 'work', // 'work', 'short-break', 'long-break'
  timeLeft: 25 * 60,
  totalWorkSessions: 0
};

// Initialize state from storage
function initializeState() {
  chrome.storage.local.get(['distractionSites', 'notificationMode', 'focusMode', 'pomodoroState', 'streaks'], (result) => {
    if (result.distractionSites) distractionSites = result.distractionSites;
    if (result.notificationMode) notificationMode = result.notificationMode;
    if (result.pomodoroState) pomodoroState = result.pomodoroState;
    
    // If pomodoro was active, ensure alarm exists
    if (pomodoroState.active) {
      chrome.alarms.create('pomodoro_tick', { periodInMinutes: 1/60 });
    }
  });
}

// Initialize
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['distractionSites', 'notificationMode', 'focusMode', 'pomodoroState', 'streaks'], (result) => {
    if (!result.distractionSites) {
      chrome.storage.local.set({ distractionSites: DEFAULT_SITES });
    }
    if (!result.notificationMode) {
      chrome.storage.local.set({ notificationMode: 'NORMAL' });
    }
    if (result.focusMode === undefined) {
      chrome.storage.local.set({ focusMode: false });
    }
    if (!result.pomodoroState) {
      chrome.storage.local.set({ pomodoroState: pomodoroState });
    }
    if (!result.streaks) {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      chrome.storage.local.set({ streaks: { current: 0, best: 0, lastActive: today } });
    }
    initializeState();
  });
});

// Also initialize on startup
chrome.runtime.onStartup.addListener(initializeState);
initializeState(); // Run immediately in case service worker just woke up

// Add a periodic sync alarm
chrome.alarms.create('periodic_sync', { periodInMinutes: 1 });

// Handle alarms
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'periodic_sync') {
    // Save current tab time before syncing
    chrome.storage.local.get(['startTime', 'currentDomain', 'dailyData', 'hourlyData'], (result) => {
      if (result.startTime && result.currentDomain) {
        const duration = Math.floor((Date.now() - result.startTime) / 1000);
        saveTime(result.currentDomain, duration);
        chrome.storage.local.set({ startTime: Date.now() }); // Reset start time for the next interval
      } else {
        syncWithDashboard(result.dailyData || {}, result.hourlyData || {});
      }
    });
    return;
  }
  if (alarm.name === 'pomodoro_tick') {
    chrome.storage.local.get(['pomodoroState'], (result) => {
      let pomo = result.pomodoroState;
      if (pomo && pomo.active && pomo.timeLeft > 0) {
        pomo.timeLeft--;
        if (pomo.timeLeft === 0) {
          pomo.active = false;
          chrome.alarms.clear('pomodoro_tick');
          handlePomodoroComplete(pomo);
        } else {
          chrome.storage.local.set({ pomodoroState: pomo });
        }
      } else {
        chrome.alarms.clear('pomodoro_tick');
      }
    });
    return;
  }

  chrome.storage.local.get(['notificationMode', 'focusMode'], (result) => {
    const isFocusMode = result.focusMode || false;
    const mode = isFocusMode ? 'SAVAGE' : (result.notificationMode || 'NORMAL');
    let message = "";
    
    if (alarm.name === 'reminder_1min') message = MODES[mode][1];
    if (alarm.name === 'reminder_2min') message = MODES[mode][2];
    if (alarm.name === 'reminder_3min') message = MODES[mode][3];
    
    if (message) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'https://cdn-icons-png.flaticon.com/512/2593/2593491.png',
        title: isFocusMode ? '🔥 FOCUS MODE ACTIVE' : 'FocusWise Reminder',
        message: message,
        priority: 2
      });
    }
  });
});

function handlePomodoroComplete(pomo) {
  let title = "";
  let message = "";
  
  if (pomo.mode === 'work') {
    pomo.totalWorkSessions++;
    title = "Work Session Complete! 🏆";
    message = "Time for a well-deserved break.";
    pomo.mode = 'short-break';
    pomo.timeLeft = 5 * 60;

    chrome.storage.local.get(['streaks'], (result) => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      let { current, best, lastActive } = result.streaks || { current: 0, best: 0, lastActive: today };
      if (lastActive !== today || current === 0) {
        current = (current === 0 && lastActive === today) ? 1 : current + 1;
        if (current > best) best = current;
        chrome.storage.local.set({ streaks: { current, best, lastActive: today } });
      }
    });
  } else {
    title = "Break Over! 🚀";
    message = "Ready to get back into the zone?";
    pomo.mode = 'work';
    pomo.timeLeft = 25 * 60;
  }
  
  chrome.storage.local.set({ pomodoroState: pomo });
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2593/2593491.png',
    title: title,
    message: message,
    priority: 2
  });
}

// Track tab changes
chrome.tabs.onActivated.addListener(activeInfo => {
  checkCurrentActiveTab();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
      if (tabs.length > 0 && tabs[0].id === tabId) {
        checkCurrentActiveTab();
      }
    });
  }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    stopTracking();
  } else {
    checkCurrentActiveTab();
  }
});

function checkCurrentActiveTab() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (chrome.runtime.lastError || tabs.length === 0 || !tabs[0].url) {
      stopTracking();
      return;
    }
    
    const tab = tabs[0];
    const url = new URL(tab.url);
    const domain = url.hostname.replace('www.', '');
    
    chrome.storage.local.get(['focusMode', 'distractionSites', 'currentDomain', 'isYoutubeProductive'], (result) => {
      const isFocusMode = result.focusMode || false;
      const sites = result.distractionSites || DEFAULT_SITES;
      const currentDomainVal = result.currentDomain;
      
      if (sites.some(site => domain.includes(site))) {
        if (domain.includes('youtube')) {
          if (result.isYoutubeProductive === true) {
            stopTracking(false);
            return;
          } else if (result.isYoutubeProductive === 'pending') {
            if (domain !== currentDomainVal) {
              startTracking(tab.id, domain);
            }
            return;
          }
        }
        
        if (isFocusMode) {
          // HARD MODE: Redirect to blocked page with domain info
          chrome.tabs.update(tab.id, { url: chrome.runtime.getURL(`blocked.html?domain=${domain}`) });
          return;
        }
        
        if (domain !== currentDomainVal) {
          startTracking(tab.id, domain);
        }
      } else {
        stopTracking();
      }
    });
  });
}

function startTracking(tabId, domain) {
  stopTracking(() => {
    const newStartTime = Date.now();
    chrome.storage.local.set({ currentTabId: tabId, currentDomain: domain, startTime: newStartTime });
    
    // Set alarms for reminders
    chrome.storage.local.get(['focusMode'], (result) => {
      const isFocusMode = result.focusMode || false;
      
      if (isFocusMode) {
        // Reduced intervals: 30s, 1m, 1.5m
        chrome.alarms.create('reminder_1min', { delayInMinutes: 0.5 });
        chrome.alarms.create('reminder_2min', { delayInMinutes: 1 });
        chrome.alarms.create('reminder_3min', { delayInMinutes: 1.5 });
      } else {
        // Standard intervals: 1m, 2m, 3m
        chrome.alarms.create('reminder_1min', { delayInMinutes: 1 });
        chrome.alarms.create('reminder_2min', { delayInMinutes: 2 });
        chrome.alarms.create('reminder_3min', { delayInMinutes: 3 });
      }
    });
  });
}

function stopTracking(callbackOrSave) {
  const save = typeof callbackOrSave === 'boolean' ? callbackOrSave : true;
  const callback = typeof callbackOrSave === 'function' ? callbackOrSave : arguments[1];

  chrome.storage.local.get(['startTime', 'currentDomain'], (result) => {
    if (save && result.startTime && result.currentDomain) {
      const duration = Math.floor((Date.now() - result.startTime) / 1000);
      saveTime(result.currentDomain, duration);
    }
    
    chrome.storage.local.remove(['currentTabId', 'currentDomain', 'startTime'], () => {
      // Clear only reminder alarms, not pomodoro
      chrome.alarms.clear('reminder_1min');
      chrome.alarms.clear('reminder_2min');
      chrome.alarms.clear('reminder_3min');

      if (callback) callback();
    });
  });
}

function saveTime(domain, seconds) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const today = `${year}-${month}-${day}`;
  const hour = now.getHours();
  
  chrome.storage.local.get(['dailyData', 'hourlyData'], (result) => {
    let dailyData = result.dailyData || {};
    let hourlyData = result.hourlyData || {};
    
    if (!dailyData[today]) dailyData[today] = {};
    if (!dailyData[today][domain]) dailyData[today][domain] = 0;
    dailyData[today][domain] += seconds;
    
    if (!hourlyData[today]) hourlyData[today] = {};
    if (!hourlyData[today][hour]) hourlyData[today][hour] = 0;
    hourlyData[today][hour] += seconds;
    
    chrome.storage.local.set({ dailyData, hourlyData }, () => {
      console.log(`Saved ${seconds}s for ${domain}. Total today: ${dailyData[today][domain]}s`);
      syncWithDashboard(dailyData, hourlyData);
    });
  });
}

// Sync with Dashboard API
async function syncWithDashboard(dailyData, hourlyData) {
  chrome.storage.local.get(['dashboardUrl', 'focusMode', 'pomodoroState'], async (result) => {
    const url = result.dashboardUrl || 'http://localhost:3000';
    if (!result.dashboardUrl) {
      console.warn('Dashboard URL not configured in extension options. Defaulting to http://localhost:3000');
    }
    try {
      const response = await fetch(`${url}/api/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          dailyData, 
          hourlyData,
          focusMode: result.focusMode,
          pomodoroActive: result.pomodoroState?.active
        })
      });

      // Also fetch latest settings from dashboard
      const statsRes = await fetch(`${url}/api/stats`);
      const stats = await statsRes.json();
      if (stats.settings && stats.settings.studyMode !== undefined) {
        if (stats.settings.studyMode !== result.focusMode) {
          chrome.storage.local.set({ focusMode: stats.settings.studyMode }, () => {
            checkCurrentActiveTab();
          });
        }
      }
    } catch (e) {
      console.log('Dashboard not reachable, keeping data local.');
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'FOCUS_MODE_CHANGED') {
    chrome.storage.local.get(['currentTabId', 'currentDomain'], (result) => {
      if (result.currentTabId && result.currentDomain) {
        startTracking(result.currentTabId, result.currentDomain);
      }
    });
  } else if (message.type === 'POMODORO_CHANGED') {
    if (message.active) {
      chrome.alarms.create('pomodoro_tick', { periodInMinutes: 1/60 });
    } else {
      chrome.alarms.clear('pomodoro_tick');
    }
  } else if (message.type === 'YOUTUBE_ANALYSIS_RESULT') {
    if (message.isProductive) {
      chrome.storage.local.set({ isYoutubeProductive: true });
      stopTracking(false);
    } else {
      chrome.storage.local.set({ isYoutubeProductive: false });
      checkCurrentActiveTab();
    }
  } else if (message.type === 'YOUTUBE_ACTIVITY') {
    // Assume it's pending analysis (distracting by default, but give AI a chance) when a new video starts loading
    chrome.storage.local.set({ isYoutubeProductive: 'pending' });
    // Relay to dashboard
    chrome.storage.local.get(['dashboardUrl'], (result) => {
      // Find the dashboard tab and send message
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          if (tab.url?.includes('localhost:3000') || tab.url?.includes('localhost:5173')) {
            chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: (data) => {
                window.postMessage({ type: 'YOUTUBE_UPDATE', ...data }, '*');
              },
              args: [message]
            });
          }
        });
      });
    });
  }
});

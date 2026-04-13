/**
 * FocusWise Popup Script
 * Displays current status and provides navigation to dashboard and options.
 */

document.addEventListener('DOMContentLoaded', () => {
  const focusScoreEl = document.getElementById('focus-score');
  const distractionListEl = document.getElementById('distraction-list');
  const modeBadgeEl = document.getElementById('mode-badge');
  const openDashboardBtn = document.getElementById('open-dashboard');
  const openOptionsBtn = document.getElementById('open-options');
  const toggleFocusBtn = document.getElementById('toggle-focus');
  const pomoTimerEl = document.getElementById('pomo-timer');
  const pomoModeEl = document.getElementById('pomo-mode');
  const pomoSessionsEl = document.getElementById('pomo-sessions');
  const pomoToggleBtn = document.getElementById('pomo-toggle');
  const pomoResetBtn = document.getElementById('pomo-reset');

  function updateUI() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    chrome.storage.local.get(['dailyData', 'notificationMode', 'focusMode', 'pomodoroState'], (result) => {
      const dailyData = result.dailyData || {};
      const isFocusMode = result.focusMode || false;
      const mode = isFocusMode ? 'FOCUS' : (result.notificationMode || 'NORMAL');
      const todayData = dailyData[today] || {};
      const pomo = result.pomodoroState || { active: false, mode: 'work', timeLeft: 25 * 60, totalWorkSessions: 0 };
      
      modeBadgeEl.textContent = mode;
      modeBadgeEl.className = isFocusMode ? 'badge badge-focus' : 'badge badge-normal';
      
      // Update Pomodoro UI
      const mins = Math.floor(pomo.timeLeft / 60);
      const secs = pomo.timeLeft % 60;
      pomoTimerEl.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      pomoModeEl.textContent = pomo.mode === 'work' ? 'WORK SESSION' : 'BREAK TIME';
      pomoSessionsEl.textContent = `${pomo.totalWorkSessions} Sessions`;
      pomoToggleBtn.textContent = pomo.active ? 'Pause' : 'Start';
      
      // Update toggle button text/icon if needed
      toggleFocusBtn.innerHTML = isFocusMode 
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg> Stop'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> Focus';

      // Calculate total distraction time
      let totalDistractionSeconds = 0;
      distractionListEl.innerHTML = '';
      
      const sites = Object.keys(todayData).sort((a, b) => todayData[b] - todayData[a]).slice(0, 5);
      
      if (sites.length === 0) {
        distractionListEl.innerHTML = '<div class="empty-state">No distractions tracked today!</div>';
      } else {
        sites.forEach(site => {
          const seconds = todayData[site];
          totalDistractionSeconds += seconds;
          
          const item = document.createElement('div');
          item.className = 'site-item';
          item.innerHTML = `
            <span class="site-name">${site}</span>
            <span class="site-time">${formatTime(seconds)}</span>
          `;
          distractionListEl.appendChild(item);
        });
      }
      
      // Calculate focus score
      const totalActiveSeconds = 8 * 3600; 
      const score = Math.max(0, Math.min(100, Math.round(100 - (totalDistractionSeconds / totalActiveSeconds * 100))));
      focusScoreEl.textContent = score;
      
      if (score < 50) focusScoreEl.style.color = 'var(--rose)';
      else if (score < 80) focusScoreEl.style.color = '#f59e0b';
      else focusScoreEl.style.color = 'var(--emerald)';
    });
  }

  // Update UI every second to keep timer in sync
  setInterval(updateUI, 1000);
  updateUI();

  openDashboardBtn.addEventListener('click', () => {
    chrome.storage.local.get(['dashboardUrl'], (result) => {
      const url = result.dashboardUrl || 'http://localhost:3000';
      chrome.tabs.create({ url: url });
    });
  });

  openOptionsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  toggleFocusBtn.addEventListener('click', () => {
    chrome.storage.local.get(['focusMode'], (result) => {
      const newMode = !result.focusMode;
      chrome.storage.local.set({ focusMode: newMode }, () => {
        updateUI();
        // Notify background script if needed
        chrome.runtime.sendMessage({ type: 'FOCUS_MODE_CHANGED', enabled: newMode });
      });
    });
  });

  pomoToggleBtn.addEventListener('click', () => {
    chrome.storage.local.get(['pomodoroState'], (result) => {
      const pomo = result.pomodoroState;
      pomo.active = !pomo.active;
      chrome.storage.local.set({ pomodoroState: pomo }, () => {
        updateUI();
        chrome.runtime.sendMessage({ type: 'POMODORO_CHANGED', active: pomo.active });
      });
    });
  });

  pomoResetBtn.addEventListener('click', () => {
    chrome.storage.local.get(['pomodoroState'], (result) => {
      const pomo = result.pomodoroState;
      pomo.active = false;
      pomo.mode = 'work';
      pomo.timeLeft = 25 * 60;
      chrome.storage.local.set({ pomodoroState: pomo }, () => {
        updateUI();
        chrome.runtime.sendMessage({ type: 'POMODORO_CHANGED', active: false });
      });
    });
  });
});

function formatTime(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return `${hrs}h ${remainingMins}m`;
}

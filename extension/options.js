/**
 * FocusWise Options Script
 * Handles settings for distraction sites and notification modes.
 */

document.addEventListener('DOMContentLoaded', () => {
  const dashboardUrlInput = document.getElementById('dashboard-url');
  const saveUrlBtn = document.getElementById('save-url');
  const newSiteInput = document.getElementById('new-site');
  const addSiteBtn = document.getElementById('add-site');
  const siteListEl = document.getElementById('site-list');
  const notificationModeSelect = document.getElementById('notification-mode');
  const focusModeToggle = document.getElementById('focus-mode');
  const resetDataBtn = document.getElementById('reset-data');

  // Load settings
  chrome.storage.local.get(['distractionSites', 'notificationMode', 'focusMode', 'dashboardUrl'], (result) => {
    const sites = result.distractionSites || [];
    const mode = result.notificationMode || 'NORMAL';
    const focusMode = result.focusMode || false;
    const dashboardUrl = result.dashboardUrl || 'http://localhost:3000';
    
    sites.forEach(site => addSiteTag(site));
    notificationModeSelect.value = mode;
    focusModeToggle.checked = focusMode;
    dashboardUrlInput.value = dashboardUrl;
    
    // Disable mode select if focus mode is on
    notificationModeSelect.disabled = focusMode;
  });

  // Save Dashboard URL
  saveUrlBtn.addEventListener('click', () => {
    let url = dashboardUrlInput.value.trim();
    if (url && !url.startsWith('http')) {
      url = 'http://' + url;
    }
    if (url.endsWith('/')) {
      url = url.slice(0, -1);
    }
    chrome.storage.local.set({ dashboardUrl: url }, () => {
      saveUrlBtn.textContent = 'Saved!';
      setTimeout(() => {
        saveUrlBtn.textContent = 'Save';
      }, 2000);
    });
  });

  // Add site
  addSiteBtn.addEventListener('click', () => {
    const site = newSiteInput.value.trim().toLowerCase();
    if (site) {
      chrome.storage.local.get(['distractionSites'], (result) => {
        const sites = result.distractionSites || [];
        if (!sites.includes(site)) {
          sites.push(site);
          chrome.storage.local.set({ distractionSites: sites }, () => {
            addSiteTag(site);
            newSiteInput.value = '';
          });
        }
      });
    }
  });

  // Change mode
  notificationModeSelect.addEventListener('change', () => {
    const mode = notificationModeSelect.value;
    chrome.storage.local.set({ notificationMode: mode });
  });

  // Toggle Focus Mode
  focusModeToggle.addEventListener('change', () => {
    const isEnabled = focusModeToggle.checked;
    chrome.storage.local.set({ focusMode: isEnabled }, () => {
      notificationModeSelect.disabled = isEnabled;
      if (isEnabled) {
        // We don't overwrite the stored notificationMode, 
        // background.js will handle the override logic
      }
    });
  });

  // Reset data
  resetDataBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
      chrome.storage.local.clear(() => {
        siteListEl.innerHTML = '';
        location.reload();
      });
    }
  });

  function addSiteTag(site) {
    const tag = document.createElement('div');
    tag.className = 'site-tag';
    tag.innerHTML = `
      <span>${site}</span>
      <button data-site="${site}">&times;</button>
    `;
    
    tag.querySelector('button').addEventListener('click', (e) => {
      const siteToRemove = e.target.getAttribute('data-site');
      chrome.storage.local.get(['distractionSites'], (result) => {
        const sites = result.distractionSites || [];
        const updatedSites = sites.filter(s => s !== siteToRemove);
        chrome.storage.local.set({ distractionSites: updatedSites }, () => {
          tag.remove();
        });
      });
    });
    
    siteListEl.appendChild(tag);
  }
});

/**
 * FocusWise Dashboard Bridge Script
 * Injected into the Dashboard (localhost:3000) to relay messages
 * horizontally back to the extension service worker.
 */

window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'YOUTUBE_ANALYSIS_RESULT') {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage(event.data);
    }
  }
});

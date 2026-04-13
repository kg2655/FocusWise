/**
 * FocusWise Content Script
 * Monitors YouTube activity and reports to the dashboard.
 */

function reportYoutubeActivity() {
  if (window.location.hostname.includes('youtube.com') && window.location.pathname === '/watch') {
    const videoTitle = document.querySelector('h1.ytd-video-primary-info-renderer')?.innerText
      || document.querySelector('yt-formatted-string.ytd-video-primary-info-renderer')?.innerText
      || document.title.replace(' - YouTube', '');

    if (videoTitle) {
      // Send to background script
      chrome.runtime.sendMessage({
        type: 'YOUTUBE_ACTIVITY',
        title: videoTitle,
        url: window.location.href
      });
    }
  }
}

// Initial check
reportYoutubeActivity();

// Listen for URL changes (YouTube is a SPA)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    reportYoutubeActivity();
  }
}).observe(document, { subtree: true, childList: true });

// Also report activity when the user switches back to this tab
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    reportYoutubeActivity();
  }
});

window.addEventListener("focus", () => {
  reportYoutubeActivity();
});

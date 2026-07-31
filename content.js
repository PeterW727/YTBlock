let settings = {
  disableShorts: true,
  blockAds: true
};

// Load initial settings
chrome.storage.sync.get(['disableShorts', 'blockAds'], (result) => {
  if (result.disableShorts !== undefined) settings.disableShorts = result.disableShorts;
  if (result.blockAds !== undefined) settings.blockAds = result.blockAds;
  applyChanges();
});

// Listen for settings changes
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'UPDATE_SETTINGS') {
    settings = request.settings;
    applyChanges();
  }
});

function applyChanges() {
  if (settings.disableShorts) {
    removeShorts();
    redirectShorts();
  }
  if (settings.blockAds) {
    handleAds();
  }
}

// --- Shorts Disabler Logic ---

function removeShorts() {
  const shortsSelectors = [
    'ytd-rich-shelf-renderer[is-shorts]', // Home page shelf
    'ytd-reel-shelf-renderer',            // Search/Subs shelf
    'ytd-guide-entry-renderer:has(a[title="Shorts"])', // Sidebar
    'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])', // Mini sidebar
    'a[href^="/shorts/"]'                 // Any links to shorts (optional, might be too aggressive)
  ];

  const hideShortsStyles = `
    ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
    ytd-rich-shelf-renderer[is-shorts],
    ytd-reel-shelf-renderer,
    ytd-guide-entry-renderer:has(a[title="Shorts"]),
    ytd-mini-guide-entry-renderer:has(a[title="Shorts"]),
    ytd-reel-video-renderer { 
      display: none !important; 
    }
  `;

  let styleTag = document.getElementById('yt-blocker-shorts-style');
  if (settings.disableShorts) {
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'yt-blocker-shorts-style';
      styleTag.innerHTML = hideShortsStyles;
      document.head.appendChild(styleTag);
    }
  } else if (styleTag) {
    styleTag.remove();
  }
}

function redirectShorts() {
  if (!settings.disableShorts) return;
  
  if (window.location.pathname.startsWith('/shorts/')) {
    const videoId = window.location.pathname.split('/')[2];
    window.location.replace(`/watch?v=${videoId}`);
  }
}

// --- Ad Blocker Logic ---

let isAdSpeedup = false;
let originalPlaybackRate = 1;

// Active ad skipping for video ads
const skipAds = () => {
  if (!settings.blockAds) return;

  const video = document.querySelector('video');
  const adShowing = document.querySelector('.ad-showing, .ad-interrupting, .ytp-ad-player-overlay, [id^="skip-button:"], .ytp-ad-skip-button');
  
  if (adShowing && video) {
    // 1. Mute and speed up the ad
    if (!isAdSpeedup) {
      isAdSpeedup = true;
      originalPlaybackRate = video.playbackRate;
    }
    
    video.muted = true;
    if (video.playbackRate < 16) {
      video.playbackRate = 16;
    }

    // 2. Try to click all possible skip buttons
    const skipSelectors = [
      '.ytp-ad-skip-button',
      '.ytp-ad-skip-button-modern',
      '.ytp-skip-ad-button',
      '.ytp-ad-skip-button-slot',
      '.ytp-ad-skip-button-text',
      'button.ytp-ad-skip-button-modern',
      'button.ytp-skip-ad-button',
      '.ytp-ad-skip-button-container',
      '[id^="skip-button:"]',
      '.ytp-ad-overlay-close-button',
      '[aria-label*="Skip Ad"]',
      '[aria-label*="Skip ad"]'
    ];
    
    let skipButtonClicked = false;
    skipSelectors.forEach(selector => {
      const skipButton = document.querySelector(selector);
      if (skipButton) {
        skipButton.click();
        skipButtonClicked = true;
      }
    });

    // 3. Fast forward if skip button wasn't found or ad is still showing
    if (!skipButtonClicked && !isNaN(video.duration) && isFinite(video.duration)) {
      if (video.currentTime < video.duration) {
        video.currentTime = video.duration;
      }
    }
    
    // 4. Try clicking again immediately after fast forwarding
    if (!skipButtonClicked) {
      skipSelectors.forEach(selector => {
        const skipButton = document.querySelector(selector);
        if (skipButton) skipButton.click();
      });
    }
  } else if (isAdSpeedup && video) {
    // Reset video properties after ad is gone
    isAdSpeedup = false;
    video.playbackRate = originalPlaybackRate;
    video.muted = false;
  }
};

function handleAds() {
  // Hide ad elements via CSS
  const adStyles = `
    ytd-rich-item-renderer:has(ytd-ad-slot-renderer),
    ytd-rich-item-renderer:has(ytd-display-ad-renderer),
    ytd-rich-item-renderer:has(ytd-promoted-video-renderer),
    ytd-rich-item-renderer:has([aria-label="Sponsored"]),
    ytd-rich-item-renderer:has(#ad-badge),
    ytd-rich-item-renderer:has(#ad-badge-container),
    ytd-rich-item-renderer:has(.ytd-ad-badge-renderer),
    ytd-video-renderer:has(ytd-ad-slot-renderer),
    ytd-video-renderer:has(ytd-display-ad-renderer),
    ytd-video-renderer:has(ytd-promoted-video-renderer),
    ytd-video-renderer:has([aria-label="Sponsored"]),
    ytd-video-renderer:has(#ad-badge),
    ytd-video-renderer:has(#ad-badge-container),
    ytd-video-renderer:has(.ytd-ad-badge-renderer),
    ytd-compact-video-renderer:has(ytd-ad-slot-renderer),
    ytd-compact-video-renderer:has(ytd-display-ad-renderer),
    ytd-compact-video-renderer:has(ytd-promoted-video-renderer),
    ytd-compact-video-renderer:has([aria-label="Sponsored"]),
    ytd-compact-video-renderer:has(#ad-badge),
    ytd-compact-video-renderer:has(#ad-badge-container),
    ytd-compact-video-renderer:has(.ytd-ad-badge-renderer),
    ytd-rich-section-renderer:has(ytd-statement-banner-renderer),
    ytd-rich-section-renderer:has(ytd-in-feed-ad-layout-renderer),
    ytd-ad-slot-renderer,
    #player-ads,
    .ytp-ad-overlay-container,
    .ytd-promoted-sparkles-web-renderer,
    ytd-display-ad-renderer,
    ytd-statement-banner-renderer,
    ytd-in-feed-ad-layout-renderer,
    ytd-promoted-video-renderer,
    .ytd-video-masthead-ad-v3-renderer {
      display: none !important;
    }
  `;

  let styleTag = document.getElementById('yt-blocker-ad-style');
  if (settings.blockAds) {
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'yt-blocker-ad-style';
      styleTag.innerHTML = adStyles;
      document.head.appendChild(styleTag);
    }
  } else if (styleTag) {
    styleTag.remove();
  }
}

// Watch for navigation/URL changes (since YouTube is a SPA)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    applyChanges();
  }
  
  // Also periodically check for elements that might have been loaded dynamically
  if (settings.blockAds) skipAds();
  document.querySelectorAll('ytd-guide-entry-renderer').forEach(el => {
    if (el.innerText.trim() === 'Shorts') {
      el.style.display = settings.disableShorts ? 'none' : '';
    }
  });

  // Manual fallback for "Sponsored" videos if CSS :has() fails
  const adBadgeSelectors = '#ad-badge, .ytd-ad-badge-renderer, ytd-ad-slot-renderer, [aria-label="Sponsored"]';
  document.querySelectorAll(adBadgeSelectors).forEach(badge => {
    const container = badge.closest('ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-rich-grid-media');
    if (container) {
      container.style.display = settings.blockAds ? 'none' : '';
    }
  });
}).observe(document, { subtree: true, childList: true });

// Initial run
applyChanges();
setInterval(skipAds, 250);

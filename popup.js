document.addEventListener('DOMContentLoaded', () => {
  const blockAdsCheckbox = document.getElementById('blockAds');
  const disableShortsCheckbox = document.getElementById('disableShorts');

  // Load saved settings
  chrome.storage.sync.get(['blockAds', 'disableShorts'], (result) => {
    if (result.blockAds !== undefined) {
      blockAdsCheckbox.checked = result.blockAds;
    }
    if (result.disableShorts !== undefined) {
      disableShortsCheckbox.checked = result.disableShorts;
    }
  });

  // Save settings and notify content script when changed
  const saveAndNotify = () => {
    const settings = {
      blockAds: blockAdsCheckbox.checked,
      disableShorts: disableShortsCheckbox.checked
    };

    chrome.storage.sync.set(settings, () => {
      // Notify all youtube tabs
      chrome.tabs.query({ url: "*://*.youtube.com/*" }, (tabs) => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, {
            type: 'UPDATE_SETTINGS',
            settings: settings
          }).catch(err => {
            // Tab might not have content script loaded yet
            console.log('Error sending message to tab:', err);
          });
        });
      });
      
      // Notify background script to update network rules if needed
      chrome.runtime.sendMessage({
        type: 'UPDATE_RULES',
        settings: settings
      });
    });
  };

  blockAdsCheckbox.addEventListener('change', saveAndNotify);
  disableShortsCheckbox.addEventListener('change', saveAndNotify);
});

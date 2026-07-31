// Handle setting changes to enable/disable network rules
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'UPDATE_RULES') {
    updateAdRules(request.settings.blockAds);
  }
});

function updateAdRules(enable) {
  const ruleSetId = 'ruleset_1';
  
  if (enable) {
    chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: [ruleSetId]
    });
  } else {
    chrome.declarativeNetRequest.updateEnabledRulesets({
      disableRulesetIds: [ruleSetId]
    });
  }
}

// Initial setup on install/startup
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['blockAds'], (result) => {
    const blockAds = result.blockAds !== undefined ? result.blockAds : true;
    updateAdRules(blockAds);
  });
});

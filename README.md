# YouTube Ad Blocker & Shorts Disabler

A Chrome extension that blocks YouTube ads and provides a feature to disable YouTube Shorts.

## Features
- **Ad Blocker**: Blocks network requests to known ad domains and hides ad-related elements on the page. Automatically skips video ads.
- **Shorts Disabler**: Hides the Shorts shelf on the home page, the Shorts tab in the sidebar, and redirects any `/shorts/` URLs to the standard video player.
- **Toggles**: Easily enable or disable both features via the extension popup.

## Installation
1. Download or clone this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the folder containing these files.

## Files
- `manifest.json`: Extension configuration (Manifest V3).
- `rules.json`: Network rules for blocking ad requests.
- `content.js`: Logic for hiding UI elements and skipping ads.
- `background.js`: Manages network rules and extension state.
- `popup.html` & `popup.js`: User interface for toggling features.
- `icons/`: (Optional) Folder for extension icons.

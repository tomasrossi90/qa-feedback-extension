/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

// Background service worker — handles screenshot capture and messaging
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "CAPTURE_SCREENSHOT") {
        chrome.tabs.captureVisibleTab({ format: "png" }, (dataUrl) => {
            sendResponse({ dataUrl });
        });
        return true; // Keep channel open for async response
    }
    if (message.type === "INJECT_CONTENT") {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const tab = tabs[0];
            if (!tab?.id)
                return;
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ["content.js"],
            });
        });
    }
});
chrome.action.onClicked.addListener(() => {
    // Fallback if popup not shown
});

/******/ })()
;
//# sourceMappingURL=background.js.map
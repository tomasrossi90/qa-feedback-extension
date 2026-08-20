/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

// Background service worker — handles screenshot capture and messaging
// Track which tabs have the extension active
const activeTabs = new Set();
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "CAPTURE_SCREENSHOT") {
        chrome.tabs.captureVisibleTab({ format: "png" }, (dataUrl) => {
            sendResponse({ dataUrl });
        });
        return true; // Keep channel open for async response
    }
    if (message.type === "ACTIVATE") {
        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            const tab = tabs[0];
            if (!tab?.id)
                return;
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ["content.js"],
                });
                activeTabs.add(tab.id);
                sendResponse({ success: true, active: true });
            }
            catch (error) {
                sendResponse({ success: false, error: String(error) });
            }
        });
        return true;
    }
    if (message.type === "DEACTIVATE") {
        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            const tab = tabs[0];
            if (!tab?.id)
                return;
            // Remove from active tabs
            activeTabs.delete(tab.id);
            // Send message to content script to remove itself
            try {
                await chrome.tabs.sendMessage(tab.id, { type: "REMOVE_EXTENSION" });
                sendResponse({ success: true, active: false });
            }
            catch {
                sendResponse({ success: true, active: false });
            }
        });
        return true;
    }
    if (message.type === "CHECK_STATUS") {
        chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
            const tab = tabs[0];
            if (!tab?.id) {
                sendResponse({ active: false });
                return;
            }
            // Check if tab is in active set or try to ping the content script
            try {
                await chrome.tabs.sendMessage(tab.id, { type: "PING" });
                sendResponse({ active: true });
            }
            catch {
                activeTabs.delete(tab.id);
                sendResponse({ active: false });
            }
        });
        return true;
    }
    if (message.type === "TOOL_READY") {
        // Content script signals it's ready
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const tab = tabs[0];
            if (tab?.id)
                activeTabs.add(tab.id);
        });
    }
});
// Clicking the toolbar icon toggles the tool directly (no popup).
chrome.action.onClicked.addListener(async (tab) => {
    if (!tab?.id)
        return;
    // If the content script answers a PING, it's active → tear it down.
    try {
        await chrome.tabs.sendMessage(tab.id, { type: "PING" });
        try {
            await chrome.tabs.sendMessage(tab.id, { type: "REMOVE_EXTENSION" });
        }
        catch {
            /* ignore */
        }
        activeTabs.delete(tab.id);
        return;
    }
    catch {
        // Not active → inject it.
    }
    try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["content.js"],
        });
        activeTabs.add(tab.id);
    }
    catch {
        /* e.g. chrome:// pages where injection is blocked */
    }
});
// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
    activeTabs.delete(tabId);
});
// Clean up when navigating away
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === "loading" && changeInfo.url) {
        activeTabs.delete(tabId);
    }
});

/******/ })()
;
//# sourceMappingURL=background.js.map
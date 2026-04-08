/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

document.getElementById("activate-btn")?.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id)
        return;
    const btn = document.getElementById("activate-btn");
    btn.textContent = "Activating…";
    btn.disabled = true;
    try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["content.js"],
        });
        btn.textContent = "✓ Active — check the page";
        btn.style.background = "linear-gradient(135deg, #16a34a, #15803d)";
    }
    catch {
        btn.textContent = "Cannot inject on this page";
        btn.style.background = "linear-gradient(135deg, #dc2626, #b91c1c)";
        btn.disabled = false;
    }
});

/******/ })()
;
//# sourceMappingURL=popup.js.map
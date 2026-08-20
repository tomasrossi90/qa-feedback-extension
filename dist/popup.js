/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

// Check current status on popup open
async function updateStatus() {
    const btn = document.getElementById("activate-btn");
    try {
        const response = await chrome.runtime.sendMessage({ type: "CHECK_STATUS" });
        if (response.active) {
            btn.textContent = "✓ Active — Click to Deactivate";
            btn.style.background = "linear-gradient(135deg, #16a34a, #15803d)";
            btn.dataset.active = "true";
        }
        else {
            btn.textContent = "Activate on this page";
            btn.style.background = "linear-gradient(135deg, #2563eb, #7c3aed)";
            btn.dataset.active = "false";
        }
        btn.disabled = false;
    }
    catch (error) {
        btn.textContent = "Error checking status";
        btn.disabled = true;
    }
}
// Toggle activation
document.getElementById("activate-btn")?.addEventListener("click", async () => {
    const btn = document.getElementById("activate-btn");
    const isActive = btn.dataset.active === "true";
    btn.disabled = true;
    btn.textContent = isActive ? "Deactivating…" : "Activating…";
    try {
        if (isActive) {
            // Deactivate
            const response = await chrome.runtime.sendMessage({ type: "DEACTIVATE" });
            if (response.success) {
                btn.textContent = "Activate on this page";
                btn.style.background = "linear-gradient(135deg, #2563eb, #7c3aed)";
                btn.dataset.active = "false";
            }
        }
        else {
            // Activate
            const response = await chrome.runtime.sendMessage({ type: "ACTIVATE" });
            if (response.success) {
                btn.textContent = "✓ Active — Click to Deactivate";
                btn.style.background = "linear-gradient(135deg, #16a34a, #15803d)";
                btn.dataset.active = "true";
            }
            else {
                btn.textContent = "Cannot activate on this page";
                btn.style.background = "linear-gradient(135deg, #dc2626, #b91c1c)";
            }
        }
    }
    catch (error) {
        btn.textContent = "Error — Try again";
        btn.style.background = "linear-gradient(135deg, #dc2626, #b91c1c)";
    }
    btn.disabled = false;
});
// Update status when popup opens
updateStatus();

/******/ })()
;
//# sourceMappingURL=popup.js.map
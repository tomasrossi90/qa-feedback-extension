export const INJECTED_STYLES = `
#qa-tool-root * {
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

/* ── Toolbar ─────────────────────────────────── */
#qa-toolbar {
  position: fixed;
  top: 50%;
  left: 16px;
  transform: translateY(-50%);
  z-index: 2147483640;
  background: #111827;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 14px;
  padding: 10px 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.6);
  user-select: none;
  min-width: 48px;
  cursor: move;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  overflow-x: hidden;
}

#qa-toolbar::-webkit-scrollbar {
  width: 4px;
}

#qa-toolbar::-webkit-scrollbar-track {
  background: transparent;
}

#qa-toolbar::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.2);
  border-radius: 2px;
}

#qa-toolbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255,255,255,0.3);
}

#qa-toolbar.horizontal {
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  flex-direction: row;
  padding: 6px 10px;
  max-height: none;
  max-width: calc(100vw - 32px);
  overflow-x: auto;
  overflow-y: hidden;
}

#qa-toolbar.horizontal::-webkit-scrollbar {
  height: 4px;
  width: auto;
}

#qa-toolbar.qa-hidden {
  display: none;
}

.qa-drag-handle {
  text-align: center;
  color: #4b5563;
  font-size: 10px;
  letter-spacing: 2px;
  cursor: move;
  padding: 2px 0 6px;
  user-select: none;
  flex-shrink: 0;
}

#qa-toolbar.horizontal .qa-drag-handle {
  padding: 0 6px 0 2px;
  writing-mode: horizontal-tb;
}

.qa-layout-toggle {
  flex-shrink: 0;
}

.qa-toolbar-section {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

#qa-toolbar.horizontal .qa-toolbar-section {
  flex-direction: row;
}

.qa-toolbar-divider {
  height: 1px;
  background: rgba(255,255,255,0.08);
  margin: 4px 4px;
  flex-shrink: 0;
}

#qa-toolbar.horizontal .qa-toolbar-divider {
  width: 1px;
  height: auto;
  margin: 4px 4px;
}

.qa-tool-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: #9ca3af;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
  position: relative;
  padding: 0;
}

.qa-tool-btn svg {
  width: 18px;
  height: 18px;
  display: block;
  flex-shrink: 0;
}

.qa-tool-btn:hover {
  background: rgba(255,255,255,0.08);
  color: #f9fafb;
}

.qa-tool-btn.active {
  background: rgba(99,179,255,0.2);
  border-color: rgba(99,179,255,0.5);
  color: #63b3ff;
}

.qa-tool-btn .qa-tooltip {
  position: absolute;
  left: calc(100% + 10px);
  top: 50%;
  transform: translateY(-50%);
  background: #1f2937;
  color: #f9fafb;
  font-size: 11px;
  white-space: nowrap;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,0.1);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s;
  z-index: 2147483641;
}

.qa-tool-btn:hover .qa-tooltip {
  opacity: 1;
}

.qa-color-swatch {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,0.3);
  cursor: pointer;
  margin: 2px auto;
  display: block;
}

.qa-small-swatch {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  border: 1px solid rgba(255,255,255,0.25);
  margin: 0;
  display: inline-block;
}

.qa-style-section {
  padding: 8px 4px;
  background: rgba(0,0,0,0.2);
  border-radius: 8px;
  margin: 4px 0;
  flex-shrink: 0;
}

#qa-toolbar.horizontal .qa-style-section {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 4px 12px;
  margin: 0;
}

.qa-style-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

#qa-toolbar.horizontal .qa-style-group {
  flex-direction: row;
  align-items: center;
  gap: 6px;
}

.qa-style-label {
  font-size: 9px;
  color: #9ca3af;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 4px;
  text-align: center;
  flex-shrink: 0;
}

#qa-toolbar.horizontal .qa-style-label {
  margin-bottom: 0;
}

.qa-style-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  justify-content: center;
  margin-bottom: 8px;
  padding: 0 2px;
}

#qa-toolbar.horizontal .qa-style-swatches {
  margin-bottom: 0;
  flex-wrap: nowrap;
}

.qa-stroke-style-buttons {
  display: flex;
  gap: 2px;
  justify-content: center;
}

#qa-toolbar.horizontal .qa-stroke-style-buttons {
  flex-wrap: nowrap;
}

.qa-stroke-style-btn {
  flex: 1;
  padding: 4px 0;
  border-radius: 4px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: #9ca3af;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.15s;
  font-weight: 700;
  line-height: 1;
}

.qa-stroke-style-btn:hover {
  background: rgba(255,255,255,0.1);
  color: #f9fafb;
}

.qa-stroke-style-btn.active {
  background: rgba(99,179,255,0.25);
  border-color: rgba(99,179,255,0.5);
  color: #63b3ff;
}

/* ── Canvas overlay ───────────────────────────── */
#qa-canvas-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483630;
  pointer-events: none;
}

#qa-canvas-overlay.qa-drawing-active {
  pointer-events: all;
  cursor: crosshair;
}

#qa-canvas-overlay.qa-inspect-active {
  pointer-events: all;
  cursor: cell;
}

#qa-canvas-overlay.qa-colorpicker-active {
  pointer-events: all;
  cursor: none;
}

#qa-canvas-overlay.qa-measure-active {
  pointer-events: all;
  cursor: crosshair;
}

/* ── Comment dialog ───────────────────────────── */
#qa-comment-dialog {
  position: fixed;
  z-index: 2147483645;
  background: #111827;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 14px;
  padding: 16px;
  width: 280px;
  box-shadow: 0 16px 48px rgba(0,0,0,0.7);
  animation: qa-pop-in 0.2s ease;
}

@keyframes qa-pop-in {
  from { opacity: 0; transform: scale(0.95) translateY(4px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}

#qa-comment-dialog h4 {
  color: #f9fafb;
  margin: 0 0 12px;
  font-size: 13px;
  font-weight: 600;
}

.qa-type-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-bottom: 10px;
}

.qa-type-btn {
  flex: 1;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: #9ca3af;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.15s;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.qa-type-btn svg {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}
.qa-type-btn:hover { background: rgba(255,255,255,0.1); color: #f9fafb; }
.qa-type-btn.active-bug    { background: rgba(239,68,68,0.25); border-color: #ef4444; color: #fca5a5; }
.qa-type-btn.active-improvement { background: rgba(34,197,94,0.2); border-color: #22c55e; color: #86efac; }
.qa-type-btn.active-question    { background: rgba(234,179,8,0.2); border-color: #eab308; color: #fde047; }
.qa-type-btn.active-none    { background: rgba(99,179,255,0.2); border-color: #63b3ff; color: #93c5fd; }

.qa-dialog-textarea {
  width: 100%;
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px;
  color: #f9fafb;
  font-size: 12px;
  padding: 8px;
  resize: none;
  outline: none;
  margin-bottom: 10px;
  font-family: inherit;
}
.qa-dialog-textarea:focus { border-color: rgba(99,179,255,0.5); }
.qa-dialog-textarea::placeholder { color: #6b7280; }

.qa-dialog-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.qa-btn-cancel {
  padding: 6px 12px;
  border-radius: 7px;
  border: 1px solid rgba(255,255,255,0.1);
  background: transparent;
  color: #9ca3af;
  font-size: 12px;
  cursor: pointer;
}
.qa-btn-cancel:hover { background: rgba(255,255,255,0.07); color: #f9fafb; }

.qa-btn-save {
  padding: 6px 14px;
  border-radius: 7px;
  border: none;
  background: #2563eb;
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.qa-btn-save:hover { background: #3b82f6; }

/* ── Inspect tooltip ──────────────────────────── */
#qa-inspect-tooltip {
  position: fixed;
  z-index: 2147483645;
  background: #111827;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 10px;
  padding: 12px;
  width: 260px;
  font-size: 11px;
  color: #d1d5db;
  box-shadow: 0 8px 24px rgba(0,0,0,0.6);
  pointer-events: none;
}

#qa-inspect-tooltip .qa-inspect-title {
  color: #63b3ff;
  font-weight: 700;
  font-size: 12px;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  padding-bottom: 6px;
}

.qa-inspect-row {
  display: flex;
  justify-content: space-between;
  padding: 2px 0;
}

.qa-inspect-label { color: #6b7280; }
.qa-inspect-value { color: #f9fafb; font-weight: 500; text-align: right; max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.qa-color-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  margin-right: 4px;
  vertical-align: middle;
  border: 1px solid rgba(255,255,255,0.2);
}

/* ── Color picker magnifier ───────────────────── */
#qa-color-magnifier {
  position: fixed;
  z-index: 2147483645;
  pointer-events: none;
  width: 120px;
}

#qa-color-magnifier canvas {
  border: 2px solid white;
  border-radius: 6px 6px 0 0;
  display: block;
  image-rendering: pixelated;
}

#qa-color-info {
  background: #111827;
  border: 1px solid rgba(255,255,255,0.15);
  border-top: none;
  border-radius: 0 0 6px 6px;
  padding: 6px 8px;
  font-size: 10px;
  color: #f9fafb;
  line-height: 1.6;
}

/* ── Color picker cursor ─────────────────────────── */
#qa-color-cursor {
  position: fixed;
  z-index: 2147483644;
  width: 20px;
  height: 20px;
  pointer-events: none;
  border: 2px solid white;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.4);
}

#qa-color-cursor::before {
  content: '';
  position: absolute;
  width: 4px;
  height: 4px;
  background: white;
  border: 1px solid black;
  border-radius: 50%;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 2px rgba(0,0,0,0.6);
}

/* ── Measure tooltip ──────────────────────────── */
#qa-measure-tooltip {
  position: fixed;
  z-index: 2147483645;
  background: #1f2937;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 11px;
  color: #f9fafb;
  pointer-events: none;
  font-weight: 600;
}

/* ── Side panel ───────────────────────────────── */
#qa-side-panel {
  position: fixed;
  top: 0;
  right: 0;
  width: 300px;
  height: 100vh;
  z-index: 2147483638;
  background: #0f172a;
  border-left: 1px solid rgba(255,255,255,0.08);
  display: flex;
  flex-direction: column;
  transform: translateX(100%);
  transition: transform 0.25s ease;
  box-shadow: -8px 0 32px rgba(0,0,0,0.5);
}

#qa-side-panel.open {
  transform: translateX(0);
}

.qa-panel-header {
  padding: 16px;
  border-bottom: 1px solid rgba(255,255,255,0.07);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.qa-panel-header h3 {
  color: #f9fafb;
  font-size: 14px;
  font-weight: 600;
  margin: 0;
}

.qa-panel-count {
  background: #2563eb;
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 99px;
}

.qa-panel-actions {
  padding: 10px 16px;
  display: flex;
  gap: 8px;
  border-bottom: 1px solid rgba(255,255,255,0.07);
  flex-shrink: 0;
}

.qa-export-btn {
  flex: 1;
  padding: 7px 0;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: #d1d5db;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}
.qa-export-btn:hover { background: rgba(255,255,255,0.1); color: white; }
.qa-export-btn.primary { background: #2563eb; border-color: transparent; color: white; }
.qa-export-btn.primary:hover { background: #3b82f6; }

.qa-panel-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.qa-panel-list::-webkit-scrollbar { width: 4px; }
.qa-panel-list::-webkit-scrollbar-track { background: transparent; }
.qa-panel-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }

.qa-annotation-item {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 6px;
  cursor: pointer;
  transition: all 0.15s;
  position: relative;
}
.qa-annotation-item:hover { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.12); }

.qa-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 5px;
}

.qa-item-type-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 99px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.qa-badge-bug { background: rgba(239,68,68,0.2); color: #fca5a5; }
.qa-badge-improvement { background: rgba(34,197,94,0.15); color: #86efac; }
.qa-badge-question { background: rgba(234,179,8,0.15); color: #fde047; }

.qa-item-tool {
  font-size: 10px;
  color: #6b7280;
  margin-left: auto;
  text-transform: capitalize;
}

.qa-item-color-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.qa-item-comment {
  font-size: 11px;
  color: #9ca3af;
  line-height: 1.5;
  word-break: break-word;
}

.qa-item-no-comment {
  font-size: 11px;
  color: #4b5563;
  font-style: italic;
}

.qa-item-delete {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: #4b5563;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.15s, background 0.15s, color 0.15s;
}
.qa-annotation-item:hover .qa-item-delete { opacity: 1; }
.qa-item-delete:hover { background: rgba(239,68,68,0.2); color: #fca5a5; }

.qa-empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #4b5563;
}
.qa-empty-state .qa-empty-icon {
  margin-bottom: 12px;
  display: flex;
  justify-content: center;
  opacity: 0.4;
}
.qa-empty-state .qa-empty-icon svg {
  display: block;
}
.qa-empty-state p { font-size: 12px; line-height: 1.6; }

/* ── Inspect highlight ─────────────────────────── */
.qa-inspect-highlight {
  position: fixed;
  pointer-events: none;
  z-index: 2147483629;
  border: 2px solid #63b3ff;
  background: rgba(99,179,255,0.08);
  transition: all 0.05s;
}
`;

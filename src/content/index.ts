import { INJECTED_STYLES } from "./styles";
import { AnnotationStore } from "./annotations";
import { CanvasManager } from "./canvas-manager";
import { Inspector } from "./inspector";
import { ColorPicker } from "./color-picker";
import { MeasureTool } from "./measure";
import { exportPNG, exportPDF } from "./exporter";
import { Annotation, AnnotationType, ToolType } from "../types";

// Prevent double-injection
if (!(window as any).__qaToolInjected) {
  (window as any).__qaToolInjected = true;
  initQATool();
}

function initQATool() {
  // ── Inject styles ───────────────────────────────────────────────────────────
  const styleEl = document.createElement("style");
  styleEl.textContent = INJECTED_STYLES;
  document.head.appendChild(styleEl);

  // ── Root container ──────────────────────────────────────────────────────────
  const root = document.createElement("div");
  root.id = "qa-tool-root";
  document.body.appendChild(root);

  // ── Store ───────────────────────────────────────────────────────────────────
  const store = new AnnotationStore();

  // ── Canvas overlay ──────────────────────────────────────────────────────────
  const canvas = document.createElement("canvas");
  canvas.id = "qa-canvas-overlay";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  root.appendChild(canvas);

  const canvasMgr = new CanvasManager(canvas);

  // ── Sub-tools ───────────────────────────────────────────────────────────────
  const inspector = new Inspector();
  const colorPicker = new ColorPicker();
  const measureTool = new MeasureTool();

  // ── State ───────────────────────────────────────────────────────────────────
  let activeTool: ToolType = "select";
  let activeColor = "#ef4444";
  let pendingAnnotation: Partial<Annotation> | null = null;
  let enabled = true;

  // ── Toolbar ─────────────────────────────────────────────────────────────────
  const toolbar = document.createElement("div");
  toolbar.id = "qa-toolbar";
  root.appendChild(toolbar);

  const TOOLS: { id: ToolType; icon: string; label: string; shortcut: string }[] = [
    { id: "select",      icon: "↖",  label: "Select",      shortcut: "S" },
    { id: "rect",        icon: "⬜", label: "Rectangle",   shortcut: "R" },
    { id: "circle",      icon: "⭕", label: "Circle",      shortcut: "O" },
    { id: "arrow",       icon: "↗️", label: "Arrow",       shortcut: "A" },
    { id: "freehand",    icon: "✏️", label: "Freehand",    shortcut: "F" },
    { id: "inspect",     icon: "🔍", label: "Inspect",     shortcut: "I" },
    { id: "colorpicker", icon: "💧", label: "Color Picker","shortcut": "C" },
    { id: "measure",     icon: "📏", label: "Measure",     shortcut: "M" },
  ];

  const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#ffffff"];

  function buildToolbar() {
    toolbar.innerHTML = "";

    // Drag handle
    const handle = document.createElement("div");
    handle.style.cssText = "text-align:center;color:#4b5563;font-size:10px;letter-spacing:2px;cursor:move;padding:2px 0 6px;user-select:none;";
    handle.textContent = "⋮⋮";
    toolbar.appendChild(handle);

    // Tool buttons
    const section = document.createElement("div");
    section.className = "qa-toolbar-section";
    TOOLS.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "qa-tool-btn" + (t.id === activeTool ? " active" : "");
      btn.dataset.tool = t.id;
      btn.innerHTML = `${t.icon}<span class="qa-tooltip">${t.label} <kbd style="font-size:9px;opacity:0.6">${t.shortcut}</kbd></span>`;
      btn.addEventListener("click", () => setTool(t.id));
      section.appendChild(btn);
    });
    toolbar.appendChild(section);

    // Divider
    const div1 = document.createElement("div");
    div1.className = "qa-toolbar-divider";
    toolbar.appendChild(div1);

    // Color swatches
    const colorSection = document.createElement("div");
    colorSection.className = "qa-toolbar-section";
    colorSection.style.gap = "4px";
    COLORS.forEach((c) => {
      const swatch = document.createElement("span");
      swatch.className = "qa-color-swatch";
      swatch.style.background = c;
      swatch.style.outline = c === activeColor ? "2px solid white" : "none";
      swatch.style.outlineOffset = "1px";
      swatch.title = c;
      swatch.addEventListener("click", () => setColor(c));
      colorSection.appendChild(swatch);
    });
    toolbar.appendChild(colorSection);

    // Divider
    const div2 = document.createElement("div");
    div2.className = "qa-toolbar-divider";
    toolbar.appendChild(div2);

    // Panel toggle
    const panelBtn = document.createElement("button");
    panelBtn.className = "qa-tool-btn";
    panelBtn.innerHTML = `📋<span class="qa-tooltip">Annotations panel <kbd style="font-size:9px;opacity:0.6">P</kbd></span>`;
    panelBtn.addEventListener("click", togglePanel);
    toolbar.appendChild(panelBtn);

    // Toggle off
    const offBtn = document.createElement("button");
    offBtn.className = "qa-tool-btn";
    offBtn.innerHTML = `👁<span class="qa-tooltip">Hide/Show <kbd style="font-size:9px;opacity:0.6">H</kbd></span>`;
    offBtn.addEventListener("click", toggleEnabled);
    toolbar.appendChild(offBtn);
  }

  // ── Tool switching ─────────────────────────────────────────────────────────
  function setTool(tool: ToolType) {
    activeTool = tool;
    canvasMgr.setTool(tool);
    inspector.disable();
    colorPicker.disable();
    measureTool.disable();

    if (tool === "inspect") inspector.enable((info) => {
      // Flash inspect result in panel
      renderPanel();
    });
    if (tool === "colorpicker") colorPicker.enable();
    if (tool === "measure") measureTool.enable();

    buildToolbar();
  }

  function setColor(color: string) {
    activeColor = color;
    canvasMgr.setColor(color);
    buildToolbar();
  }

  // ── Panel ──────────────────────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.id = "qa-side-panel";
  root.appendChild(panel);

  let panelOpen = false;

  function togglePanel() {
    panelOpen = !panelOpen;
    panel.classList.toggle("open", panelOpen);
    renderPanel();
  }

  function renderPanel() {
    const annotations = store.getAll();
    panel.innerHTML = `
      <div class="qa-panel-header">
        <h3>Annotations</h3>
        <span class="qa-panel-count">${annotations.length}</span>
      </div>
      <div class="qa-panel-actions">
        <button class="qa-export-btn" id="qa-export-png">PNG</button>
        <button class="qa-export-btn" id="qa-export-pdf">PDF</button>
        <button class="qa-export-btn" id="qa-clear-all" style="color:#fca5a5">Clear</button>
      </div>
      <div class="qa-panel-list" id="qa-panel-list">
        ${annotations.length === 0
          ? `<div class="qa-empty-state">
               <div class="qa-empty-icon">📝</div>
               <p>No annotations yet.<br>Use drawing tools to mark up the page.</p>
             </div>`
          : annotations.map((ann, i) => `
              <div class="qa-annotation-item" data-id="${ann.id}">
                <div class="qa-item-top">
                  <span class="qa-item-type-badge qa-badge-${ann.type}">${ann.type}</span>
                  <span class="qa-item-color-dot" style="background:${ann.color}"></span>
                  <span class="qa-item-tool">${ann.tool}</span>
                  <span style="flex:1"></span>
                  <span class="qa-item-tool">#${i + 1}</span>
                </div>
                ${ann.comment
                  ? `<div class="qa-item-comment">${escapeHtml(ann.comment)}</div>`
                  : `<div class="qa-item-no-comment">No comment</div>`}
                <button class="qa-item-delete" data-delete="${ann.id}">✕</button>
              </div>
            `).join("")}
      </div>
    `;

    panel.querySelector("#qa-export-png")?.addEventListener("click", async () => {
      await exportPNG(store.getAll());
    });

    panel.querySelector("#qa-export-pdf")?.addEventListener("click", async () => {
      await exportPDF(store.getAll());
    });

    panel.querySelector("#qa-clear-all")?.addEventListener("click", () => {
      if (confirm("Delete all annotations?")) {
        store.clear();
        canvasMgr.setAnnotations([]);
        renderPanel();
      }
    });

    panel.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.delete!;
        store.remove(id);
        canvasMgr.setAnnotations(store.getAll());
        renderPanel();
      });
    });
  }

  // ── Comment dialog ─────────────────────────────────────────────────────────
  function showCommentDialog(partial: Partial<Annotation>, x: number, y: number) {
    let selectedType: AnnotationType = "bug";

    const dialog = document.createElement("div");
    dialog.id = "qa-comment-dialog";
    dialog.innerHTML = `
      <h4>Add Annotation</h4>
      <div class="qa-type-row">
        <button class="qa-type-btn active-bug" data-type="bug">🐛 Bug</button>
        <button class="qa-type-btn" data-type="improvement">✨ Improve</button>
        <button class="qa-type-btn" data-type="question">❓ Question</button>
      </div>
      <textarea class="qa-dialog-textarea" rows="3" placeholder="Add a comment (optional)…"></textarea>
      <div class="qa-dialog-actions">
        <button class="qa-btn-cancel">Cancel</button>
        <button class="qa-btn-save">Save</button>
      </div>
    `;

    // Position near drawn shape
    let dx = x + 16;
    let dy = y;
    if (dx + 280 > window.innerWidth) dx = x - 296;
    if (dy + 200 > window.innerHeight) dy = window.innerHeight - 210;
    dialog.style.left = Math.max(8, dx) + "px";
    dialog.style.top = Math.max(8, dy) + "px";
    root.appendChild(dialog);

    // Type buttons
    dialog.querySelectorAll(".qa-type-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        dialog.querySelectorAll(".qa-type-btn").forEach((b) => {
          b.className = "qa-type-btn";
        });
        const type = (btn as HTMLElement).dataset.type as AnnotationType;
        btn.classList.add(`active-${type}`);
        selectedType = type;
      });
    });

    dialog.querySelector(".qa-btn-cancel")?.addEventListener("click", () => {
      dialog.remove();
    });

    dialog.querySelector(".qa-btn-save")?.addEventListener("click", () => {
      const comment = (dialog.querySelector(".qa-dialog-textarea") as HTMLTextAreaElement).value.trim();
      const annotation: Annotation = {
        id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: selectedType,
        comment,
        color: activeColor,
        createdAt: Date.now(),
        pageUrl: window.location.href,
        ...partial,
      } as Annotation;

      store.add(annotation);
      canvasMgr.setAnnotations(store.getAll());
      if (panelOpen) renderPanel();
      dialog.remove();
    });

    // Auto-focus textarea
    setTimeout(() => (dialog.querySelector(".qa-dialog-textarea") as HTMLTextAreaElement)?.focus(), 50);
  }

  // ── Canvas events ──────────────────────────────────────────────────────────
  canvasMgr.onComplete((partial) => {
    pendingAnnotation = partial;
    const cx = partial.x ?? partial.x1 ?? partial.points?.[0]?.x ?? window.innerWidth / 2;
    const cy = partial.y ?? partial.y1 ?? partial.points?.[0]?.y ?? window.innerHeight / 2;
    showCommentDialog(partial, cx, cy);
  });

  canvas.addEventListener("mousedown", (e) => canvasMgr.handleMouseDown(e));
  canvas.addEventListener("mousemove", (e) => canvasMgr.handleMouseMove(e));
  canvas.addEventListener("mouseup", (e) => canvasMgr.handleMouseUp(e));

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  document.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const key = e.key.toLowerCase();
    const map: Record<string, ToolType> = {
      s: "select", r: "rect", o: "circle", a: "arrow",
      f: "freehand", i: "inspect", c: "colorpicker", m: "measure",
    };
    if (map[key]) setTool(map[key]);
    if (key === "p") togglePanel();
    if (key === "h") toggleEnabled();
    if (key === "escape") {
      setTool("select");
      document.getElementById("qa-comment-dialog")?.remove();
    }
  });

  // ── Toggle ─────────────────────────────────────────────────────────────────
  function toggleEnabled() {
    enabled = !enabled;
    canvas.style.display = enabled ? "block" : "none";
    toolbar.classList.toggle("qa-hidden", !enabled);
    if (!enabled) {
      inspector.disable();
      colorPicker.disable();
      measureTool.disable();
      panel.classList.remove("open");
      panelOpen = false;
    }
  }

  // ── Drag toolbar ───────────────────────────────────────────────────────────
  let dragOffX = 0, dragOffY = 0, draggingToolbar = false;
  toolbar.addEventListener("mousedown", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest(".qa-tool-btn") || target.closest(".qa-color-swatch")) return;
    draggingToolbar = true;
    const rect = toolbar.getBoundingClientRect();
    dragOffX = e.clientX - rect.left;
    dragOffY = e.clientY - rect.top;
    e.preventDefault();
  });
  document.addEventListener("mousemove", (e) => {
    if (!draggingToolbar) return;
    toolbar.style.left = e.clientX - dragOffX + "px";
    toolbar.style.top = e.clientY - dragOffY + "px";
    toolbar.style.transform = "none";
  });
  document.addEventListener("mouseup", () => { draggingToolbar = false; });

  // ── Init ───────────────────────────────────────────────────────────────────
  canvasMgr.setColor(activeColor);
  setTool("rect"); // Start with rect tool selected
  buildToolbar();
  renderPanel();

  // Notify popup
  chrome.runtime.sendMessage({ type: "TOOL_READY" }).catch(() => {});
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

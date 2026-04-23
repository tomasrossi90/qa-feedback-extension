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
  // ── SVG Icons ───────────────────────────────────────────────────────────────
  const icons = {
    select: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 2L14 8L8 9L6 14L2 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    rect: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="4" width="10" height="8" stroke="currentColor" stroke-width="1.5" rx="1"/></svg>',
    circle: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/></svg>',
    arrow: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 13L13 3M13 3H7M13 3V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    freehand: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 14C3 10 4 8 6 6C7 5 9 3 11 2M11 2L8 3M11 2L12 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    inspect: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M10 10L14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    colorpicker: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 14C11.314 14 14 11.314 14 8C14 4.686 11.314 2 8 2C4.686 2 2 4.686 2 8C2 9 2.5 10 3 10.5L5 12.5C5.5 13 6.5 14 8 14Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="6" r="1.5" fill="currentColor"/></svg>',
    measure: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 13L13 3M5 13L5 11M7 13L7 10M9 13L9 10M11 13L11 11M3 11L5 11M3 9L6 9M3 7L6 7M3 5L5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    panel: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M2 6H14" stroke="currentColor" stroke-width="1.5"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8C1 8 3.5 3 8 3C12.5 3 15 8 15 8C15 8 12.5 13 8 13C3.5 13 1 8 1 8Z" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.5"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 4H13M5 4V3C5 2.448 5.448 2 6 2H10C10.552 2 11 2.448 11 3V4M12 4V13C12 13.552 11.552 14 11 14H5C4.448 14 4 13.552 4 13V4H12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    layoutVertical: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="2" width="10" height="12" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 5H13M3 8H13M3 11H13" stroke="currentColor" stroke-width="1.5"/></svg>',
    layoutHorizontal: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5 3V13M8 3V13M11 3V13" stroke="currentColor" stroke-width="1.5"/></svg>',
    note: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2H10L13 5V13C13 13.552 12.552 14 12 14H3C2.448 14 2 13.552 2 13V3C2 2.448 2.448 2 3 2Z" stroke="currentColor" stroke-width="1.5"/><path d="M10 2V5H13" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 7H10M5 9H10M5 11H8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    lightning: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M9 2L3 9H8L7 14L13 7H8L9 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };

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
  let activeFillColor = "#ef444433"; // Semi-transparent red
  let activeStrokeColor = "#ef4444";
  let activeStrokeStyle: "solid" | "dashed" | "dotted" = "solid";
  let pendingAnnotation: Partial<Annotation> | null = null;
  let enabled = true;
  let toolbarLayout: "vertical" | "horizontal" = localStorage.getItem("qa-toolbar-layout") as "vertical" | "horizontal" || "vertical";
  let quickDrawMode = localStorage.getItem("qa-quick-draw") !== "false"; // Default true

  // ── Toolbar ─────────────────────────────────────────────────────────────────
  const toolbar = document.createElement("div");
  toolbar.id = "qa-toolbar";
  root.appendChild(toolbar);

  const TOOLS: { id: ToolType; iconKey: string; label: string; shortcut: string }[] = [
    { id: "select",      iconKey: "select",      label: "Select",       shortcut: "S" },
    { id: "rect",        iconKey: "rect",        label: "Rectangle",    shortcut: "R" },
    { id: "circle",      iconKey: "circle",      label: "Circle",       shortcut: "O" },
    { id: "arrow",       iconKey: "arrow",       label: "Arrow",        shortcut: "A" },
    { id: "freehand",    iconKey: "freehand",    label: "Freehand",     shortcut: "F" },
    { id: "inspect",     iconKey: "inspect",     label: "Inspect",      shortcut: "I" },
    { id: "colorpicker", iconKey: "colorpicker", label: "Color Picker", shortcut: "C" },
    { id: "measure",     iconKey: "measure",     label: "Measure",      shortcut: "M" },
  ];

  const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#ffffff"];

  function buildToolbar() {
    toolbar.innerHTML = "";
    toolbar.className = toolbarLayout === "horizontal" ? "horizontal" : "";

    // Drag handle
    const handle = document.createElement("div");
    handle.className = "qa-drag-handle";
    handle.textContent = toolbarLayout === "horizontal" ? "⋮⋮⋮" : "⋮⋮";
    toolbar.appendChild(handle);

    // Layout toggle button
    const layoutBtn = document.createElement("button");
    layoutBtn.className = "qa-tool-btn qa-layout-toggle";
    layoutBtn.innerHTML = toolbarLayout === "vertical" ? icons.layoutHorizontal : icons.layoutVertical;
    layoutBtn.title = toolbarLayout === "vertical" ? "Switch to horizontal" : "Switch to vertical";
    layoutBtn.addEventListener("click", toggleLayout);
    toolbar.appendChild(layoutBtn);

    // Divider after layout toggle
    const divLayout = document.createElement("div");
    divLayout.className = "qa-toolbar-divider";
    toolbar.appendChild(divLayout);

    // Tool buttons
    const section = document.createElement("div");
    section.className = "qa-toolbar-section";
    TOOLS.forEach((t) => {
      const btn = document.createElement("button");
      btn.className = "qa-tool-btn" + (t.id === activeTool ? " active" : "");
      btn.dataset.tool = t.id;
      btn.innerHTML = `${icons[t.iconKey]}<span class="qa-tooltip">${t.label} <kbd style="font-size:9px;opacity:0.6">${t.shortcut}</kbd></span>`;
      btn.addEventListener("click", () => setTool(t.id));
      section.appendChild(btn);
    });
    toolbar.appendChild(section);

    // Drawing style controls (only show for drawing tools)
    const drawingTools = ["rect", "circle", "arrow", "freehand"];
    if (drawingTools.includes(activeTool)) {
      // Divider
      const div1 = document.createElement("div");
      div1.className = "qa-toolbar-divider";
      toolbar.appendChild(div1);
      const styleSection = document.createElement("div");
      styleSection.className = "qa-toolbar-section qa-style-section";

      // Fill color group
      const fillGroup = document.createElement("div");
      fillGroup.className = "qa-style-group";
      const fillLabel = document.createElement("div");
      fillLabel.className = "qa-style-label";
      fillLabel.textContent = "Fill";
      fillGroup.appendChild(fillLabel);

      const fillSwatches = document.createElement("div");
      fillSwatches.className = "qa-style-swatches";
      const fillColors = ["transparent", ...COLORS];
      fillColors.forEach((c) => {
        const swatch = document.createElement("span");
        swatch.className = "qa-color-swatch qa-small-swatch";
        if (c === "transparent") {
          swatch.style.background = "linear-gradient(135deg, #ef4444 25%, transparent 25%, transparent 75%, #ef4444 75%), linear-gradient(135deg, #ef4444 25%, #1f2937 25%, #1f2937 75%, #ef4444 75%)";
          swatch.style.backgroundSize = "6px 6px";
          swatch.style.backgroundPosition = "0 0, 3px 3px";
        } else {
          swatch.style.background = c;
        }
        swatch.style.outline = c === activeFillColor ? "2px solid white" : "none";
        swatch.style.outlineOffset = "1px";
        swatch.title = c === "transparent" ? "No fill" : c;
        swatch.addEventListener("click", () => setFillColor(c));
        fillSwatches.appendChild(swatch);
      });
      fillGroup.appendChild(fillSwatches);
      styleSection.appendChild(fillGroup);

      // Stroke color group
      const strokeGroup = document.createElement("div");
      strokeGroup.className = "qa-style-group";
      const strokeLabel = document.createElement("div");
      strokeLabel.className = "qa-style-label";
      strokeLabel.textContent = "Stroke";
      strokeGroup.appendChild(strokeLabel);

      const strokeSwatches = document.createElement("div");
      strokeSwatches.className = "qa-style-swatches";
      COLORS.forEach((c) => {
        const swatch = document.createElement("span");
        swatch.className = "qa-color-swatch qa-small-swatch";
        swatch.style.background = c;
        swatch.style.outline = c === activeStrokeColor ? "2px solid white" : "none";
        swatch.style.outlineOffset = "1px";
        swatch.title = c;
        swatch.addEventListener("click", () => setStrokeColor(c));
        strokeSwatches.appendChild(swatch);
      });
      strokeGroup.appendChild(strokeSwatches);
      styleSection.appendChild(strokeGroup);

      // Stroke style group
      const styleGroup = document.createElement("div");
      styleGroup.className = "qa-style-group";
      const strokeStyleLabel = document.createElement("div");
      strokeStyleLabel.className = "qa-style-label";
      strokeStyleLabel.textContent = "Style";
      styleGroup.appendChild(strokeStyleLabel);

      const styleButtons = document.createElement("div");
      styleButtons.className = "qa-stroke-style-buttons";
      const styles: Array<{id: "solid" | "dashed" | "dotted", label: string}> = [
        { id: "solid", label: "━" },
        { id: "dashed", label: "┉" },
        { id: "dotted", label: "┈" }
      ];
      styles.forEach((s) => {
        const btn = document.createElement("button");
        btn.className = "qa-stroke-style-btn" + (s.id === activeStrokeStyle ? " active" : "");
        btn.textContent = s.label;
        btn.title = s.id.charAt(0).toUpperCase() + s.id.slice(1);
        btn.addEventListener("click", () => setStrokeStyle(s.id));
        styleButtons.appendChild(btn);
      });
      styleGroup.appendChild(styleButtons);
      styleSection.appendChild(styleGroup);

      toolbar.appendChild(styleSection);
    }

    // Divider before action buttons
    const divAction = document.createElement("div");
    divAction.className = "qa-toolbar-divider";
    toolbar.appendChild(divAction);

    // Quick draw mode toggle
    const quickDrawBtn = document.createElement("button");
    quickDrawBtn.className = "qa-tool-btn" + (quickDrawMode ? " active" : "");
    quickDrawBtn.innerHTML = quickDrawMode
      ? `${icons.lightning}<span class="qa-tooltip">Quick Draw ON (no dialogs) <kbd style="font-size:9px;opacity:0.6">Q</kbd></span>`
      : `${icons.note}<span class="qa-tooltip">Add Notes ON (show dialog) <kbd style="font-size:9px;opacity:0.6">Q</kbd></span>`;
    quickDrawBtn.addEventListener("click", toggleQuickDraw);
    toolbar.appendChild(quickDrawBtn);

    // Clear all button
    const clearBtn = document.createElement("button");
    clearBtn.className = "qa-tool-btn";
    clearBtn.innerHTML = `${icons.trash}<span class="qa-tooltip">Clear all drawings <kbd style="font-size:9px;opacity:0.6">X</kbd></span>`;
    clearBtn.addEventListener("click", () => {
      if (store.count() > 0 && confirm(`Delete all ${store.count()} annotation(s)?`)) {
        store.clear();
        canvasMgr.setAnnotations([]);
        if (panelOpen) renderPanel();
      }
    });
    toolbar.appendChild(clearBtn);

    // Panel toggle
    const panelBtn = document.createElement("button");
    panelBtn.className = "qa-tool-btn";
    panelBtn.innerHTML = `${icons.panel}<span class="qa-tooltip">Annotations panel <kbd style="font-size:9px;opacity:0.6">P</kbd></span>`;
    panelBtn.addEventListener("click", togglePanel);
    toolbar.appendChild(panelBtn);

    // Toggle off
    const offBtn = document.createElement("button");
    offBtn.className = "qa-tool-btn";
    offBtn.innerHTML = `${icons.eye}<span class="qa-tooltip">Hide/Show <kbd style="font-size:9px;opacity:0.6">H</kbd></span>`;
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

  function setFillColor(color: string) {
    activeFillColor = color;
    canvasMgr.setFillColor(color);
    buildToolbar();
  }

  function setStrokeColor(color: string) {
    activeStrokeColor = color;
    activeColor = color; // Update active color too for backward compatibility
    canvasMgr.setColor(color);
    canvasMgr.setStrokeColor(color);
    buildToolbar();
  }

  function setStrokeStyle(style: "solid" | "dashed" | "dotted") {
    activeStrokeStyle = style;
    canvasMgr.setStrokeStyle(style);
    buildToolbar();
  }

  function toggleLayout() {
    toolbarLayout = toolbarLayout === "vertical" ? "horizontal" : "vertical";
    localStorage.setItem("qa-toolbar-layout", toolbarLayout);

    // Reset toolbar position to default
    if (toolbarLayout === "horizontal") {
      toolbar.style.left = "50%";
      toolbar.style.top = "16px";
      toolbar.style.transform = "translateX(-50%)";
    } else {
      toolbar.style.left = "16px";
      toolbar.style.top = "50%";
      toolbar.style.transform = "translateY(-50%)";
    }

    buildToolbar();
  }

  function toggleQuickDraw() {
    quickDrawMode = !quickDrawMode;
    localStorage.setItem("qa-quick-draw", quickDrawMode.toString());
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
               <div class="qa-empty-icon">
                 <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                   <rect x="10" y="8" width="28" height="32" rx="2" stroke="currentColor" stroke-width="2"/>
                   <path d="M16 16H32M16 22H32M16 28H24" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                 </svg>
               </div>
               <p>No annotations yet.<br>Use drawing tools to mark up the page.</p>
             </div>`
          : annotations.map((ann, i) => `
              <div class="qa-annotation-item" data-id="${ann.id}">
                <div class="qa-item-top">
                  ${ann.type ? `<span class="qa-item-type-badge qa-badge-${ann.type}">${ann.type}</span>` : `<span class="qa-item-type-badge" style="background:#6b7280">draw</span>`}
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
    let selectedType: AnnotationType | null = null;

    const dialog = document.createElement("div");
    dialog.id = "qa-comment-dialog";
    const dialogIcons = {
      bug: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M8 2C6.895 2 6 2.895 6 4C6 4.74 6.402 5.387 7 5.732V7H5.5C5.224 7 5 7.224 5 7.5V8.5C5 8.776 5.224 9 5.5 9H7V10H5.5C5.224 10 5 10.224 5 10.5V11.5C5 11.776 5.224 12 5.5 12H7C7 13.105 7.895 14 9 14C10.105 14 11 13.105 11 12H12.5C12.776 12 13 11.776 13 11.5V10.5C13 10.224 12.776 10 12.5 10H11V9H12.5C12.776 9 13 8.776 13 8.5V7.5C13 7.224 12.776 7 12.5 7H11V5.732C11.598 5.387 12 4.74 12 4C12 2.895 11.105 2 10 2C9.5 2 9.065 2.196 8.732 2.5C8.535 2.187 8.287 1.913 8 1.686C7.713 1.913 7.465 2.187 7.268 2.5C6.935 2.196 6.5 2 6 2Z"/></svg>',
      improvement: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1L9.5 5.5L14 7L9.5 8.5L8 13L6.5 8.5L2 7L6.5 5.5L8 1Z"/></svg>',
      question: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="12" r="1"/><path d="M8 2C5.791 2 4 3.791 4 6H6C6 4.895 6.895 4 8 4C9.105 4 10 4.895 10 6C10 7 9 7.5 8.5 8.5C8 9.5 8 10 8 10H10C10 10 10 9.5 10.5 8.5C11 7.5 12 7 12 6C12 3.791 10.209 2 8 2Z"/></svg>',
      draw: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M11.5 2L14 4.5L5.5 13H3V10.5L11.5 2Z"/></svg>'
    };

    dialog.innerHTML = `
      <h4>Add Annotation</h4>
      <div class="qa-type-row">
        <button class="qa-type-btn" data-type="bug">${dialogIcons.bug} Bug</button>
        <button class="qa-type-btn" data-type="improvement">${dialogIcons.improvement} Improve</button>
        <button class="qa-type-btn" data-type="question">${dialogIcons.question} Question</button>
        <button class="qa-type-btn" data-type="none">${dialogIcons.draw} Draw Only</button>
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
        const type = (btn as HTMLElement).dataset.type;
        if (type === "none") {
          selectedType = null;
          btn.classList.add("active-none");
        } else {
          selectedType = type as AnnotationType;
          btn.classList.add(`active-${type}`);
        }
      });
    });

    dialog.querySelector(".qa-btn-cancel")?.addEventListener("click", () => {
      dialog.remove();
    });

    dialog.querySelector(".qa-btn-save")?.addEventListener("click", () => {
      const comment = (dialog.querySelector(".qa-dialog-textarea") as HTMLTextAreaElement).value.trim();
      const annotation: Annotation = {
        id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...(selectedType && { type: selectedType }),
        comment,
        color: activeColor,
        fillColor: activeFillColor,
        strokeColor: activeStrokeColor,
        strokeStyle: activeStrokeStyle,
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

    if (quickDrawMode) {
      // Quick draw mode: save immediately without dialog
      const annotation: Annotation = {
        id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        comment: "",
        color: activeColor,
        fillColor: activeFillColor,
        strokeColor: activeStrokeColor,
        strokeStyle: activeStrokeStyle,
        createdAt: Date.now(),
        pageUrl: window.location.href,
        ...partial,
      } as Annotation;

      store.add(annotation);
      canvasMgr.setAnnotations(store.getAll());
      if (panelOpen) renderPanel();
    } else {
      // Show dialog for adding notes
      const cx = partial.x ?? partial.x1 ?? partial.points?.[0]?.x ?? window.innerWidth / 2;
      const cy = partial.y ?? partial.y1 ?? partial.points?.[0]?.y ?? window.innerHeight / 2;
      showCommentDialog(partial, cx, cy);
    }
  });

  canvasMgr.onUpdate((annotation) => {
    // Update annotation in store when resized/modified
    store.update(annotation);
    if (panelOpen) renderPanel();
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
    if (key === "q") toggleQuickDraw();
    if (key === "x") {
      if (store.count() > 0 && confirm(`Delete all ${store.count()} annotation(s)?`)) {
        store.clear();
        canvasMgr.setAnnotations([]);
        if (panelOpen) renderPanel();
      }
    }
    if (key === "escape") {
      setTool("select");
      document.getElementById("qa-comment-dialog")?.remove();
    }
    // Quick delete selected annotation
    if (key === "delete" || key === "backspace") {
      const selected = canvasMgr.getSelectedAnnotation();
      if (selected) {
        canvasMgr.deleteSelected();
        store.remove(selected.id);
        canvasMgr.setAnnotations(store.getAll());
        if (panelOpen) renderPanel();
      }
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
    if (target.closest(".qa-tool-btn") || target.closest(".qa-color-swatch") || target.closest(".qa-stroke-style-btn")) return;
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
  canvasMgr.setFillColor(activeFillColor);
  canvasMgr.setStrokeColor(activeStrokeColor);
  canvasMgr.setStrokeStyle(activeStrokeStyle);

  // Set initial toolbar position based on layout
  if (toolbarLayout === "horizontal") {
    toolbar.style.left = "50%";
    toolbar.style.top = "16px";
    toolbar.style.transform = "translateX(-50%)";
  }

  setTool("rect"); // Start with rect tool selected
  buildToolbar();
  renderPanel();

  // Notify popup
  chrome.runtime.sendMessage({ type: "TOOL_READY" }).catch(() => {});
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

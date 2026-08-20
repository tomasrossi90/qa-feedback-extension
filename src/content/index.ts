import { INJECTED_STYLES } from "./styles";
import { AnnotationStore } from "./annotations";
import { CanvasManager } from "./canvas-manager";
import { Inspector } from "./inspector";
import { ColorPicker } from "./color-picker";
import { MeasureTool } from "./measure";
import { Typography } from "./typography";
import { StyleEditor } from "./style-editor";
import { exportPNG, exportPDF } from "./exporter";
import { Annotation, AnnotationType, Severity, ToolType } from "../types";

// Prevent double-injection. Reset on teardown so re-activation works.
if (!(window as any).__qaToolInjected) {
  (window as any).__qaToolInjected = true;
  initQATool();
}

function initQATool() {
  // All document-level listeners go through this so teardown is clean.
  const ac = new AbortController();
  const signal = ac.signal;

  // ── SVG Icons ───────────────────────────────────────────────────────────────
  const icons = {
    select: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 2L14 8L8 9L6 14L2 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    rect: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="4" width="10" height="8" stroke="currentColor" stroke-width="1.5" rx="1"/></svg>',
    circle: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/></svg>',
    arrow: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 13L13 3M13 3H7M13 3V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    freehand: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10.5 2.5l3 3-7.3 7.3-3.2.6.6-3.2 7.3-7.3z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 4l3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    inspect: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M10 10L14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    colorpicker: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 2.6a1.7 1.7 0 0 1 2.9 1.2 1.7 1.7 0 0 1-.5 1.2l-.9.9 1 1-1 1-1-1-5 5c-.2.2-.4.3-.6.35l-2 .5.5-2c.05-.2.15-.4.35-.6l5-5-1-1 1-1 1 1 .8-.9z"/></svg>',
    measure: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 13L13 3M5 13L5 11M7 13L7 10M9 13L9 10M11 13L11 11M3 11L5 11M3 9L6 9M3 7L6 7M3 5L5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    typography: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 4V3H13V4M8 3V13M6 13H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    coloreditor: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2a6 6 0 1 0 0 12c.83 0 1.5-.67 1.5-1.5 0-.4-.15-.75-.4-1.02-.24-.27-.35-.55-.35-.86 0-.62.5-1.12 1.12-1.12H11a3 3 0 0 0 3-3c0-2.8-2.7-4.5-6-4.5Z" stroke="currentColor" stroke-width="1.3"/><circle cx="5.5" cy="7" r="1" fill="currentColor"/><circle cx="8" cy="5" r="1" fill="currentColor"/><circle cx="10.5" cy="7" r="1" fill="currentColor"/></svg>',
    panel: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M2 6H14" stroke="currentColor" stroke-width="1.5"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1 8C1 8 3.5 3 8 3C12.5 3 15 8 15 8C15 8 12.5 13 8 13C3.5 13 1 8 1 8Z" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.5"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 4H13M5 4V3C5 2.448 5.448 2 6 2H10C10.552 2 11 2.448 11 3V4M12 4V13C12 13.552 11.552 14 11 14H5C4.448 14 4 13.552 4 13V4H12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    layoutVertical: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="3" y="2" width="10" height="12" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 5H13M3 8H13M3 11H13" stroke="currentColor" stroke-width="1.5"/></svg>',
    layoutHorizontal: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5 3V13M8 3V13M11 3V13" stroke="currentColor" stroke-width="1.5"/></svg>',
    note: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 2H10L13 5V13C13 13.552 12.552 14 12 14H3C2.448 14 2 13.552 2 13V3C2 2.448 2.448 2 3 2Z" stroke="currentColor" stroke-width="1.5"/><path d="M10 2V5H13" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 7H10M5 9H10M5 11H8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    lightning: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M9 2L3 9H8L7 14L13 7H8L9 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    palette: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5" height="5" rx="1" fill="currentColor"/><rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" stroke-width="1.5"/><rect x="9" y="9" width="5" height="5" rx="1" fill="currentColor"/></svg>',
    undo: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5 4L2.5 6.5L5 9M2.5 6.5H10C12 6.5 13.5 8 13.5 10C13.5 12 12 13.5 10 13.5H6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    redo: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M11 4L13.5 6.5L11 9M13.5 6.5H6C4 6.5 2.5 8 2.5 10C2.5 12 4 13.5 6 13.5H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    collapse: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 10l4-4 4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    expand: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pinOn: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><text x="8" y="11" font-size="8" font-weight="700" text-anchor="middle" fill="currentColor">1</text></svg>',
    pinOff: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><text x="8" y="11" font-size="8" font-weight="700" text-anchor="middle" fill="currentColor">1</text><path d="M2.5 13.5L13.5 2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    more: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="12.5" cy="8" r="1.4"/></svg>'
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

  const canvasMgr = new CanvasManager(canvas, signal);

  // ── Sub-tools ───────────────────────────────────────────────────────────────
  const inspector = new Inspector();
  const colorPicker = new ColorPicker();
  const measureTool = new MeasureTool();
  const typography = new Typography();
  const styleEditor = new StyleEditor();

  // ── State ───────────────────────────────────────────────────────────────────
  let activeTool: ToolType = "select";
  let activeColor = "#ef4444";
  let activeFillColor = "transparent";
  let activeStrokeColor = "#ef4444";
  let activeStrokeStyle: "solid" | "dashed" | "dotted" = "solid";
  let enabled = true;
  let toolbarLayout: "vertical" | "horizontal" = (localStorage.getItem("qa-toolbar-layout") as "vertical" | "horizontal") || "vertical";
  // v2 key resets any stale preference so drawing defaults to quick-draw (no dialog).
  let quickDrawMode = localStorage.getItem("qa-quick-draw-v2") !== "false";
  let collapsed = localStorage.getItem("qa-toolbar-collapsed") === "true";
  let showPins = localStorage.getItem("qa-show-pins") === "true"; // default off
  let stylePopoverOpen = false;
  let overflowOpen = false;
  let selectedId: string | null = null;

  // ── Toolbar ─────────────────────────────────────────────────────────────────
  const toolbar = document.createElement("div");
  toolbar.id = "qa-toolbar";
  root.appendChild(toolbar);

  // Style popover (separate element so the toolbar layout never jumps)
  const stylePopover = document.createElement("div");
  stylePopover.id = "qa-style-popover";
  stylePopover.style.display = "none";
  root.appendChild(stylePopover);

  // Overflow menu for secondary actions ("⋯")
  const overflowMenu = document.createElement("div");
  overflowMenu.id = "qa-overflow-menu";
  overflowMenu.style.display = "none";
  root.appendChild(overflowMenu);

  const TOOLS: { id: ToolType; iconKey: string; label: string; shortcut: string }[] = [
    { id: "select",      iconKey: "select",      label: "Select / Move", shortcut: "V" },
    { id: "rect",        iconKey: "rect",        label: "Rectangle",    shortcut: "R" },
    { id: "circle",      iconKey: "circle",      label: "Circle",       shortcut: "O" },
    { id: "arrow",       iconKey: "arrow",       label: "Arrow",        shortcut: "A" },
    { id: "freehand",    iconKey: "freehand",    label: "Freehand",     shortcut: "F" },
    { id: "inspect",     iconKey: "inspect",     label: "Inspect",      shortcut: "I" },
    { id: "colorpicker", iconKey: "colorpicker", label: "Color Picker", shortcut: "C" },
    { id: "measure",     iconKey: "measure",     label: "Measure",      shortcut: "M" },
    { id: "typography",  iconKey: "typography",  label: "Typography",   shortcut: "T" },
    { id: "coloreditor", iconKey: "coloreditor", label: "Style Editor", shortcut: "E" },
  ];

  const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#ffffff"];

  function makeBtn(html: string, title: string, onClick: () => void, opts?: { active?: boolean; disabled?: boolean; shortcut?: string }) {
    const btn = document.createElement("button");
    btn.className = "qa-tool-btn" + (opts?.active ? " active" : "");
    if (opts?.disabled) btn.classList.add("qa-disabled");
    // Native title tooltip — reliable and never clipped by the toolbar's overflow.
    btn.title = title + (opts?.shortcut ? ` (${opts.shortcut})` : "");
    btn.innerHTML = html;
    btn.addEventListener("click", () => { if (!opts?.disabled) onClick(); });
    return btn;
  }

  function divider() {
    const d = document.createElement("div");
    d.className = "qa-toolbar-divider";
    return d;
  }

  function makeHandle() {
    const handle = document.createElement("div");
    handle.className = "qa-drag-handle";
    handle.title = "Drag to move";
    // 2×3 dot grid like a standard drag affordance
    for (let i = 0; i < 6; i++) handle.appendChild(document.createElement("span"));
    return handle;
  }

  // Empty/no-fill visual (diagonal stripe over dark) used when a swatch is transparent.
  const EMPTY_SWATCH_BG = "linear-gradient(135deg, #ef4444 25%, transparent 25%, transparent 75%, #ef4444 75%), linear-gradient(135deg, #ef4444 25%, #1f2937 25%, #1f2937 75%, #ef4444 75%)";

  function makeSwatchBtn(kind: "stroke" | "fill") {
    const isStroke = kind === "stroke";
    const value = isStroke ? activeStrokeColor : activeFillColor;
    const isEmpty = !isStroke && (value === "transparent" || !value);

    const btn = document.createElement("button");
    btn.className = "qa-tool-btn qa-swatch-btn";
    btn.dataset.swatch = kind;

    const dot = document.createElement("span");
    dot.className = "qa-swatch-dot" + (isStroke ? " qa-swatch-stroke" : "");
    if (isEmpty) {
      dot.classList.add("qa-swatch-empty");
      dot.style.background = EMPTY_SWATCH_BG;
      dot.style.backgroundSize = "6px 6px";
      dot.style.backgroundPosition = "0 0, 3px 3px";
    } else if (isStroke) {
      // Stroke shows as a ring so it reads differently from the solid fill swatch.
      dot.style.borderColor = value;
    } else {
      dot.style.background = value;
    }

    // No tooltip on the color swatches — the swatch itself communicates its purpose.
    btn.innerHTML = "";
    btn.appendChild(dot);

    btn.addEventListener("click", toggleStylePopover);
    return btn;
  }

  function buildToolbar() {
    toolbar.innerHTML = "";
    toolbar.className = (toolbarLayout === "horizontal" ? "horizontal" : "") + (collapsed ? " qa-collapsed" : "");

    // Drag handle (dot grid)
    toolbar.appendChild(makeHandle());

    // Collapse / expand
    const collapseBtn = makeBtn(
      collapsed ? icons.expand : icons.collapse,
      collapsed ? "Expand toolbar" : "Collapse toolbar",
      toggleCollapsed
    );
    collapseBtn.classList.add("qa-collapse-toggle");
    toolbar.appendChild(collapseBtn);

    if (collapsed) return; // puck mode shows only handle + expand

    toolbar.appendChild(divider());

    // Primary tools
    const section = document.createElement("div");
    section.className = "qa-toolbar-section";
    TOOLS.forEach((t) => {
      const btn = makeBtn(icons[t.iconKey], t.label, () => setTool(t.id), { active: t.id === activeTool, shortcut: t.shortcut });
      btn.dataset.tool = t.id;
      section.appendChild(btn);
    });
    toolbar.appendChild(section);

    toolbar.appendChild(divider());

    // Live color swatches (stroke + fill) — show current color without opening the picker
    const drawingTools = ["rect", "circle", "arrow", "freehand"];
    const strokeSwatch = makeSwatchBtn("stroke");
    const fillSwatch = makeSwatchBtn("fill");
    if (!drawingTools.includes(activeTool)) {
      strokeSwatch.classList.add("qa-dim");
      fillSwatch.classList.add("qa-dim");
    }
    toolbar.appendChild(strokeSwatch);
    toolbar.appendChild(fillSwatch);

    // Quick draw toggle
    toolbar.appendChild(makeBtn(
      quickDrawMode ? icons.lightning : icons.note,
      quickDrawMode ? "Quick Draw ON (no dialog)" : "Add Notes ON (dialog)",
      toggleQuickDraw,
      { active: quickDrawMode, shortcut: "Q" }
    ));

    // Number-pin visibility toggle
    toolbar.appendChild(makeBtn(
      showPins ? icons.pinOn : icons.pinOff,
      showPins ? "Number pins shown — click to hide" : "Number pins hidden — click to show",
      toggleShowPins,
      { active: showPins, shortcut: "N" }
    ));

    toolbar.appendChild(divider());

    // Undo / redo + panel (frequent actions stay inline)
    toolbar.appendChild(makeBtn(icons.undo, "Undo", doUndo, { disabled: !store.canUndo(), shortcut: "⌘Z" }));
    toolbar.appendChild(makeBtn(icons.redo, "Redo", doRedo, { disabled: !store.canRedo(), shortcut: "⇧⌘Z" }));
    toolbar.appendChild(makeBtn(icons.panel, "Annotations panel", togglePanel, { active: panelOpen, shortcut: "P" }));

    toolbar.appendChild(divider());

    // Overflow "⋯" — secondary actions
    const moreBtn = makeBtn(icons.more, "More", toggleOverflow, { active: overflowOpen });
    moreBtn.classList.add("qa-more-btn");
    toolbar.appendChild(moreBtn);

    if (stylePopoverOpen && drawingTools.includes(activeTool)) {
      renderStylePopover();
    } else {
      stylePopover.style.display = "none";
      stylePopoverOpen = false;
    }
    if (overflowOpen) renderOverflow(); else overflowMenu.style.display = "none";
  }

  // ── Overflow menu (secondary actions) ────────────────────────────────────────
  function toggleOverflow() {
    overflowOpen = !overflowOpen;
    if (overflowOpen) stylePopoverOpen = false;
    buildToolbar();
  }

  function renderOverflow() {
    const rows: Array<{ icon: string; label: string; onClick: () => void; danger?: boolean }> = [
      {
        icon: toolbarLayout === "vertical" ? icons.layoutHorizontal : icons.layoutVertical,
        label: toolbarLayout === "vertical" ? "Horizontal layout" : "Vertical layout",
        onClick: () => { overflowOpen = false; toggleLayout(); },
      },
      { icon: icons.eye, label: "Hide overlay  (H)", onClick: () => { overflowOpen = false; toggleEnabled(); } },
      { icon: icons.trash, label: `Clear all${store.count() ? " (" + store.count() + ")" : ""}`, danger: true, onClick: () => {
          if (store.count() > 0) { store.clear(); refreshAfterMutation(); }
          overflowOpen = false; renderOverflow();
        } },
    ];

    overflowMenu.innerHTML = "";
    rows.forEach((r) => {
      const row = document.createElement("button");
      row.className = "qa-overflow-row" + (r.danger ? " qa-danger" : "");
      row.innerHTML = `<span class="qa-overflow-ic">${r.icon}</span><span>${r.label}</span>`;
      row.addEventListener("click", () => { r.onClick(); if (!overflowOpen) buildToolbar(); });
      overflowMenu.appendChild(row);
    });

    overflowMenu.style.display = "block";
    const tb = toolbar.getBoundingClientRect();
    // Anchor near the toolbar; flip side if needed.
    if (toolbarLayout === "vertical") {
      const left = tb.right + 8 + 200 > window.innerWidth ? tb.left - 208 : tb.right + 8;
      overflowMenu.style.left = Math.max(8, left) + "px";
      overflowMenu.style.top = Math.min(tb.top, window.innerHeight - 160) + "px";
    } else {
      overflowMenu.style.left = Math.min(tb.right - 200, window.innerWidth - 208) + "px";
      const top = tb.bottom + 8 + 160 > window.innerHeight ? tb.top - 168 : tb.bottom + 8;
      overflowMenu.style.top = Math.max(8, top) + "px";
    }
  }

  // ── Style popover ────────────────────────────────────────────────────────────
  function toggleStylePopover() {
    const drawingTools = ["rect", "circle", "arrow", "freehand"];
    if (!drawingTools.includes(activeTool)) {
      // Jump to a drawing tool so the style controls are meaningful.
      setTool("rect");
    }
    stylePopoverOpen = !stylePopoverOpen;
    buildToolbar();
  }

  function renderStylePopover() {
    const swatch = (c: string, selected: boolean, onClick: () => void, isTransparent = false) => {
      const s = document.createElement("span");
      s.className = "qa-color-swatch qa-small-swatch";
      if (isTransparent) {
        s.style.background = "linear-gradient(135deg, #ef4444 25%, transparent 25%, transparent 75%, #ef4444 75%), linear-gradient(135deg, #ef4444 25%, #1f2937 25%, #1f2937 75%, #ef4444 75%)";
        s.style.backgroundSize = "6px 6px";
        s.style.backgroundPosition = "0 0, 3px 3px";
        s.title = "No fill";
      } else {
        s.style.background = c;
        s.title = c;
      }
      s.style.outline = selected ? "2px solid white" : "none";
      s.style.outlineOffset = "1px";
      s.addEventListener("click", onClick);
      return s;
    };

    stylePopover.innerHTML = "";

    const strokeGroup = document.createElement("div");
    strokeGroup.className = "qa-style-group";
    strokeGroup.innerHTML = `<div class="qa-style-label">Stroke</div>`;
    const strokeRow = document.createElement("div");
    strokeRow.className = "qa-style-swatches";
    COLORS.forEach((c) => strokeRow.appendChild(swatch(c, c === activeStrokeColor, () => setStrokeColor(c))));
    strokeGroup.appendChild(strokeRow);
    stylePopover.appendChild(strokeGroup);

    const fillGroup = document.createElement("div");
    fillGroup.className = "qa-style-group";
    fillGroup.innerHTML = `<div class="qa-style-label">Fill</div>`;
    const fillRow = document.createElement("div");
    fillRow.className = "qa-style-swatches";
    fillRow.appendChild(swatch("transparent", activeFillColor === "transparent", () => setFillColor("transparent"), true));
    COLORS.forEach((c) => {
      const fillVal = c + "33";
      fillRow.appendChild(swatch(c, activeFillColor === fillVal, () => setFillColor(fillVal)));
    });
    fillGroup.appendChild(fillRow);
    stylePopover.appendChild(fillGroup);

    const styleGroup = document.createElement("div");
    styleGroup.className = "qa-style-group";
    styleGroup.innerHTML = `<div class="qa-style-label">Line</div>`;
    const styleRow = document.createElement("div");
    styleRow.className = "qa-stroke-style-buttons";
    ([{ id: "solid", label: "━" }, { id: "dashed", label: "┉" }, { id: "dotted", label: "┈" }] as Array<{ id: "solid" | "dashed" | "dotted", label: string }>).forEach((s) => {
      const b = document.createElement("button");
      b.className = "qa-stroke-style-btn" + (s.id === activeStrokeStyle ? " active" : "");
      b.textContent = s.label;
      b.title = s.id;
      b.addEventListener("click", () => setStrokeStyle(s.id));
      styleRow.appendChild(b);
    });
    styleGroup.appendChild(styleRow);
    stylePopover.appendChild(styleGroup);

    // Position next to the toolbar
    stylePopover.style.display = "block";
    const tb = toolbar.getBoundingClientRect();
    if (toolbarLayout === "vertical") {
      stylePopover.style.left = Math.min(tb.right + 8, window.innerWidth - 180) + "px";
      stylePopover.style.top = tb.top + "px";
    } else {
      stylePopover.style.left = tb.left + "px";
      stylePopover.style.top = (tb.bottom + 8) + "px";
    }
  }

  // ── Tool switching ─────────────────────────────────────────────────────────
  function setTool(tool: ToolType) {
    activeTool = tool;
    canvasMgr.setTool(tool);
    inspector.disable();
    colorPicker.disable();
    measureTool.disable();
    typography.disable();
    styleEditor.disable();

    if (tool === "inspect") inspector.enable(() => { if (panelOpen) renderPanel(); });
    if (tool === "colorpicker") colorPicker.enable();
    if (tool === "measure") measureTool.enable();
    if (tool === "typography") typography.enable();
    if (tool === "coloreditor") styleEditor.enable();

    const drawingTools = ["rect", "circle", "arrow", "freehand"];
    if (!drawingTools.includes(tool) && stylePopoverOpen) stylePopoverOpen = false;

    buildToolbar();
  }

  function setFillColor(color: string) {
    activeFillColor = color;
    canvasMgr.setFillColor(color);
    buildToolbar(); // refresh the live fill swatch (also re-renders the popover if open)
  }

  function setStrokeColor(color: string) {
    activeStrokeColor = color;
    activeColor = color;
    canvasMgr.setColor(color);
    canvasMgr.setStrokeColor(color);
    buildToolbar(); // refresh the live stroke swatch (also re-renders the popover if open)
  }

  function setStrokeStyle(style: "solid" | "dashed" | "dotted") {
    activeStrokeStyle = style;
    canvasMgr.setStrokeStyle(style);
    if (stylePopoverOpen) renderStylePopover();
  }

  function toggleLayout() {
    toolbarLayout = toolbarLayout === "vertical" ? "horizontal" : "vertical";
    localStorage.setItem("qa-toolbar-layout", toolbarLayout);
    // Reset to a sane default anchor for the new orientation.
    localStorage.removeItem("qa-toolbar-pos");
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
    requestAnimationFrame(clampToolbar);
  }

  function toggleQuickDraw() {
    quickDrawMode = !quickDrawMode;
    localStorage.setItem("qa-quick-draw-v2", quickDrawMode.toString());
    buildToolbar();
  }

  function toggleShowPins() {
    showPins = !showPins;
    localStorage.setItem("qa-show-pins", showPins.toString());
    canvasMgr.setShowPins(showPins);
    buildToolbar();
  }

  function toggleCollapsed() {
    collapsed = !collapsed;
    localStorage.setItem("qa-toolbar-collapsed", collapsed.toString());
    if (collapsed) { stylePopoverOpen = false; stylePopover.style.display = "none"; }
    buildToolbar();
    requestAnimationFrame(clampToolbar);
  }

  // ── Undo / redo ──────────────────────────────────────────────────────────────
  function refreshAfterMutation() {
    canvasMgr.setAnnotations(store.getAll());
    if (panelOpen) renderPanel();
    buildToolbar();
  }

  function doUndo() {
    if (store.undo()) refreshAfterMutation();
  }
  function doRedo() {
    if (store.redo()) refreshAfterMutation();
  }

  // ── Clear with inline confirm ──────────────────────────────────────────────
  let clearTimer: number | null = null;
  function requestClear(btn: HTMLButtonElement) {
    if (store.count() === 0) return;
    if (btn.dataset.confirm === "1") {
      store.clear();
      refreshAfterMutation();
      return;
    }
    btn.dataset.confirm = "1";
    btn.classList.add("qa-confirm");
    btn.innerHTML = icons.trash;
    btn.title = `Click again to clear ${store.count()}`;
    if (clearTimer) window.clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => { btn.dataset.confirm = "0"; btn.classList.remove("qa-confirm"); buildToolbar(); }, 2500);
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
    buildToolbar();
  }

  function renderPanel() {
    const annotations = store.getAll();
    panel.innerHTML = `
      <div class="qa-panel-header">
        <h3>Annotations</h3>
        <span class="qa-panel-count">${annotations.length}</span>
      </div>
      <div class="qa-panel-actions">
        <button class="qa-export-btn primary" id="qa-export-png">⬇ PNG</button>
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
               <p>No annotations yet.<br>Draw on the page to mark up issues.</p>
             </div>`
          : annotations.map((ann, i) => `
              <div class="qa-annotation-item${ann.id === selectedId ? " qa-active" : ""}" data-id="${ann.id}">
                <div class="qa-item-top">
                  <span class="qa-item-num">${i + 1}</span>
                  ${ann.type ? `<span class="qa-item-type-badge qa-badge-${ann.type}">${ann.type}</span>` : ``}
                  ${ann.severity ? `<span class="qa-item-sev qa-sev-${ann.severity}">${ann.severity}</span>` : ``}
                  <span style="flex:1"></span>
                  <span class="qa-item-tool">${ann.tool}</span>
                </div>
                ${ann.comment
                  ? `<div class="qa-item-comment">${escapeHtml(ann.comment)}</div>`
                  : `<div class="qa-item-no-comment">No comment — click ✎ to add</div>`}
                <div class="qa-item-buttons">
                  <button class="qa-item-edit" data-edit="${ann.id}" title="Edit">✎</button>
                  <button class="qa-item-delete" data-delete="${ann.id}" title="Delete">✕</button>
                </div>
              </div>
            `).join("")}
      </div>
    `;

    panel.querySelector("#qa-export-png")?.addEventListener("click", async () => { await exportPNG(store.getAll()); });
    panel.querySelector("#qa-export-pdf")?.addEventListener("click", async () => { await exportPDF(store.getAll()); });
    panel.querySelector("#qa-clear-all")?.addEventListener("click", (e) => {
      const b = e.currentTarget as HTMLButtonElement;
      if (store.count() === 0) return;
      if (b.dataset.confirm === "1") { store.clear(); refreshAfterMutation(); return; }
      b.dataset.confirm = "1";
      b.textContent = `Confirm clear ${store.count()}?`;
      window.setTimeout(() => { if (b.isConnected) { b.dataset.confirm = "0"; b.textContent = "Clear"; } }, 2500);
    });

    panel.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.delete!;
        store.remove(id);
        if (selectedId === id) selectedId = null;
        refreshAfterMutation();
      });
    });

    panel.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = (btn as HTMLElement).dataset.edit!;
        const ann = store.getAll().find((a) => a.id === id);
        if (ann) openEditDialog(ann);
      });
    });

    // Click item → scroll into view + select
    panel.querySelectorAll(".qa-annotation-item").forEach((item) => {
      item.addEventListener("click", () => {
        const id = (item as HTMLElement).dataset.id!;
        focusAnnotation(id);
      });
    });
  }

  function focusAnnotation(id: string) {
    const ann = store.getAll().find((a) => a.id === id);
    if (!ann) return;
    selectedId = id;
    setTool("select");
    canvasMgr.selectById(id);

    // Scroll the mark to roughly the viewport center (doc coords).
    const docX = ann.x ?? ann.x1 ?? ann.points?.[0]?.x ?? 0;
    const docY = ann.y ?? ann.y1 ?? ann.points?.[0]?.y ?? 0;
    window.scrollTo({
      left: Math.max(0, docX - window.innerWidth / 2),
      top: Math.max(0, docY - window.innerHeight / 2),
      behavior: "smooth",
    });
    renderPanel();
  }

  // ── Annotation dialog (create + edit) ────────────────────────────────────────
  const dialogIcons = {
    bug: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M8 2C6.895 2 6 2.895 6 4C6 4.74 6.402 5.387 7 5.732V7H5.5C5.224 7 5 7.224 5 7.5V8.5C5 8.776 5.224 9 5.5 9H7V10H5.5C5.224 10 5 10.224 5 10.5V11.5C5 11.776 5.224 12 5.5 12H7C7 13.105 7.895 14 9 14C10.105 14 11 13.105 11 12H12.5C12.776 12 13 11.776 13 11.5V10.5C13 10.224 12.776 10 12.5 10H11V9H12.5C12.776 9 13 8.776 13 8.5V7.5C13 7.224 12.776 7 12.5 7H11V5.732C11.598 5.387 12 4.74 12 4C12 2.895 11.105 2 10 2C9.5 2 9.065 2.196 8.732 2.5C8.535 2.187 8.287 1.913 8 1.686C7.713 1.913 7.465 2.187 7.268 2.5C6.935 2.196 6.5 2 6 2Z"/></svg>',
    improvement: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1L9.5 5.5L14 7L9.5 8.5L8 13L6.5 8.5L2 7L6.5 5.5L8 1Z"/></svg>',
    question: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="12" r="1"/><path d="M8 2C5.791 2 4 3.791 4 6H6C6 4.895 6.895 4 8 4C9.105 4 10 4.895 10 6C10 7 9 7.5 8.5 8.5C8 9.5 8 10 8 10H10C10 10 10 9.5 10.5 8.5C11 7.5 12 7 12 6C12 3.791 10.209 2 8 2Z"/></svg>',
    draw: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M11.5 2L14 4.5L5.5 13H3V10.5L11.5 2Z"/></svg>'
  };

  function buildDialog(opts: {
    initialType: AnnotationType | null;
    initialSeverity: Severity | null;
    initialComment: string;
    docX: number;
    docY: number;
    onSave: (type: AnnotationType | null, severity: Severity | null, comment: string) => void;
  }) {
    document.getElementById("qa-comment-dialog")?.remove();
    let selectedType = opts.initialType;
    let selectedSeverity = opts.initialSeverity;

    const dialog = document.createElement("div");
    dialog.id = "qa-comment-dialog";
    dialog.innerHTML = `
      <h4>Annotation</h4>
      <div class="qa-type-row">
        <button class="qa-type-btn" data-type="bug">${dialogIcons.bug} Bug</button>
        <button class="qa-type-btn" data-type="improvement">${dialogIcons.improvement} Improve</button>
        <button class="qa-type-btn" data-type="question">${dialogIcons.question} Question</button>
        <button class="qa-type-btn" data-type="none">${dialogIcons.draw} Draw Only</button>
      </div>
      <div class="qa-sev-label">Severity</div>
      <div class="qa-sev-row">
        <button class="qa-sev-btn" data-sev="critical">Critical</button>
        <button class="qa-sev-btn" data-sev="major">Major</button>
        <button class="qa-sev-btn" data-sev="minor">Minor</button>
        <button class="qa-sev-btn" data-sev="none">None</button>
      </div>
      <textarea class="qa-dialog-textarea" rows="3" placeholder="Describe the issue…"></textarea>
      <div class="qa-dialog-actions">
        <button class="qa-btn-cancel">Cancel</button>
        <button class="qa-btn-save">Save</button>
      </div>
    `;

    // Convert doc coords → viewport for placement.
    const x = opts.docX - window.scrollX;
    const y = opts.docY - window.scrollY;
    let dx = x + 16;
    let dy = y;
    if (dx + 280 > window.innerWidth) dx = x - 296;
    if (dy + 260 > window.innerHeight) dy = window.innerHeight - 270;
    dialog.style.left = Math.max(8, dx) + "px";
    dialog.style.top = Math.max(8, dy) + "px";
    root.appendChild(dialog);

    const syncType = () => {
      dialog.querySelectorAll(".qa-type-btn").forEach((b) => {
        const t = (b as HTMLElement).dataset.type;
        b.className = "qa-type-btn";
        if ((t === "none" && !selectedType) || t === selectedType) {
          b.classList.add(t === "none" ? "active-none" : `active-${t}`);
        }
      });
    };
    const syncSev = () => {
      dialog.querySelectorAll(".qa-sev-btn").forEach((b) => {
        const s = (b as HTMLElement).dataset.sev;
        b.classList.toggle("active", (s === "none" && !selectedSeverity) || s === selectedSeverity);
      });
    };

    dialog.querySelectorAll(".qa-type-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = (btn as HTMLElement).dataset.type;
        selectedType = t === "none" ? null : (t as AnnotationType);
        syncType();
      });
    });
    dialog.querySelectorAll(".qa-sev-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = (btn as HTMLElement).dataset.sev;
        selectedSeverity = s === "none" ? null : (s as Severity);
        syncSev();
      });
    });

    const textarea = dialog.querySelector(".qa-dialog-textarea") as HTMLTextAreaElement;
    textarea.value = opts.initialComment;

    dialog.querySelector(".qa-btn-cancel")?.addEventListener("click", () => dialog.remove());
    dialog.querySelector(".qa-btn-save")?.addEventListener("click", () => {
      opts.onSave(selectedType, selectedSeverity, textarea.value.trim());
      dialog.remove();
    });

    syncType();
    syncSev();
    setTimeout(() => textarea.focus(), 50);
  }

  function showCreateDialog(partial: Partial<Annotation>, docX: number, docY: number) {
    buildDialog({
      initialType: null,
      initialSeverity: null,
      initialComment: "",
      docX, docY,
      onSave: (type, severity, comment) => {
        const annotation: Annotation = {
          id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...(type && { type }),
          ...(severity && { severity }),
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
        refreshAfterMutation();
      },
    });
  }

  function openEditDialog(ann: Annotation) {
    const docX = ann.x ?? ann.x1 ?? ann.points?.[0]?.x ?? window.scrollX + window.innerWidth / 2;
    const docY = ann.y ?? ann.y1 ?? ann.points?.[0]?.y ?? window.scrollY + window.innerHeight / 2;
    buildDialog({
      initialType: ann.type ?? null,
      initialSeverity: ann.severity ?? null,
      initialComment: ann.comment ?? "",
      docX, docY,
      onSave: (type, severity, comment) => {
        store.snapshot();
        const updated: Annotation = { ...ann, comment };
        if (type) updated.type = type; else delete updated.type;
        if (severity) updated.severity = severity; else delete updated.severity;
        store.update(updated);
        refreshAfterMutation();
      },
    });
  }

  // ── Canvas events ──────────────────────────────────────────────────────────
  canvasMgr.onComplete((partial) => {
    if (quickDrawMode) {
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
      refreshAfterMutation();
    } else {
      const cx = partial.x ?? partial.x1 ?? partial.points?.[0]?.x ?? window.scrollX + window.innerWidth / 2;
      const cy = partial.y ?? partial.y1 ?? partial.points?.[0]?.y ?? window.scrollY + window.innerHeight / 2;
      showCreateDialog(partial, cx, cy);
    }
  });

  canvasMgr.onUpdate((annotation) => {
    store.update(annotation);
    if (panelOpen) renderPanel();
  });

  // Snapshot once at the start of a move/resize gesture so it can be undone.
  canvasMgr.onGesture(() => store.snapshot());

  // Keep panel highlight in sync with canvas selection.
  canvasMgr.onSelect((ann) => {
    selectedId = ann ? ann.id : null;
    if (panelOpen) renderPanel();
  });

  canvas.addEventListener("mousedown", (e) => canvasMgr.handleMouseDown(e));
  canvas.addEventListener("mousemove", (e) => canvasMgr.handleMouseMove(e));
  canvas.addEventListener("mouseup", (e) => canvasMgr.handleMouseUp(e));

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  document.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable) return;

    // Undo / redo (don't let letter shortcuts fire with modifiers held)
    if (e.metaKey || e.ctrlKey) {
      const k = e.key.toLowerCase();
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      } else if (k === "y") {
        e.preventDefault();
        doRedo();
      }
      return;
    }

    const key = e.key.toLowerCase();
    const map: Record<string, ToolType> = {
      v: "select", s: "select", r: "rect", o: "circle", a: "arrow",
      f: "freehand", i: "inspect", c: "colorpicker", m: "measure", t: "typography",
      e: "coloreditor",
    };
    if (map[key]) setTool(map[key]);
    if (key === "p") togglePanel();
    if (key === "h") toggleEnabled();
    if (key === "q") toggleQuickDraw();
    if (key === "n") toggleShowPins();
    if (key === "x") {
      if (store.count() > 0) { store.clear(); refreshAfterMutation(); }
    }
    if (key === "delete" || key === "backspace") {
      const selected = canvasMgr.getSelectedAnnotation();
      if (selected) {
        canvasMgr.deleteSelected();
        store.remove(selected.id);
        if (selectedId === selected.id) selectedId = null;
        refreshAfterMutation();
      }
    }
  }, { signal });

  // ── Progressive Esc (capture phase so page handlers can't swallow it) ─────────
  // Stage 1: close any open dialog / popover / overflow.
  // Stage 2: clear all drawings.
  // Stage 3: close the toolbar and stop the tool entirely.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const t = e.target as HTMLElement;
    const dialog = document.getElementById("qa-comment-dialog");
    const inOurDialog = !!dialog && dialog.contains(t);
    // Ignore typing in page inputs, but always allow Esc to cancel our own dialog.
    if (!inOurDialog && (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable)) return;

    if (dialog) { dialog.remove(); e.preventDefault(); e.stopPropagation(); return; }
    if (stylePopoverOpen || overflowOpen) {
      stylePopoverOpen = false; overflowOpen = false; buildToolbar();
      e.preventDefault(); e.stopPropagation(); return;
    }
    if (store.count() > 0) {
      store.clear(); refreshAfterMutation(); setTool("select");
      e.preventDefault(); e.stopPropagation(); return;
    }
    teardown();
    e.preventDefault(); e.stopPropagation();
  }, { signal, capture: true });

  // ── Toggle visibility ────────────────────────────────────────────────────────
  function toggleEnabled() {
    enabled = !enabled;
    canvas.style.display = enabled ? "block" : "none";
    toolbar.classList.toggle("qa-hidden", !enabled);
    if (!enabled) {
      inspector.disable();
      colorPicker.disable();
      measureTool.disable();
      typography.disable();
      styleEditor.disable();
      panel.classList.remove("open");
      panelOpen = false;
      stylePopover.style.display = "none";
      stylePopoverOpen = false;
      overflowMenu.style.display = "none";
      overflowOpen = false;
    }
  }

  // Close popover / overflow when clicking outside them and the toolbar.
  document.addEventListener("mousedown", (e) => {
    const t = e.target as HTMLElement;
    if (toolbar.contains(t) || stylePopover.contains(t) || overflowMenu.contains(t)) return;
    if (overflowOpen || stylePopoverOpen) { overflowOpen = false; stylePopoverOpen = false; buildToolbar(); }
  }, { signal });

  // ── Drag toolbar (clamped so it can never be lost) ───────────────────────────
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
    toolbar.style.transform = "none";
    toolbar.style.left = e.clientX - dragOffX + "px";
    toolbar.style.top = e.clientY - dragOffY + "px";
    if (stylePopoverOpen) renderStylePopover();
  }, { signal });
  document.addEventListener("mouseup", () => {
    if (!draggingToolbar) return;
    draggingToolbar = false;
    clampToolbar();
    saveToolbarPos();
  }, { signal });

  function clampToolbar() {
    const rect = toolbar.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    let left = rect.left;
    let top = rect.top;
    left = Math.min(Math.max(8, left), maxLeft);
    top = Math.min(Math.max(8, top), maxTop);
    toolbar.style.transform = "none";
    toolbar.style.left = left + "px";
    toolbar.style.top = top + "px";
  }

  function saveToolbarPos() {
    try {
      localStorage.setItem("qa-toolbar-pos", JSON.stringify({ left: toolbar.style.left, top: toolbar.style.top }));
    } catch { /* ignore */ }
  }

  function restoreToolbarPos() {
    const raw = localStorage.getItem("qa-toolbar-pos");
    if (raw) {
      try {
        const pos = JSON.parse(raw);
        if (pos.left && pos.top) {
          toolbar.style.transform = "none";
          toolbar.style.left = pos.left;
          toolbar.style.top = pos.top;
          return;
        }
      } catch { /* ignore */ }
    }
    if (toolbarLayout === "horizontal") {
      toolbar.style.left = "50%";
      toolbar.style.top = "16px";
      toolbar.style.transform = "translateX(-50%)";
    }
  }

  // Re-clamp on window resize so the toolbar stays reachable.
  window.addEventListener("resize", () => requestAnimationFrame(clampToolbar), { signal });

  // ── Init ───────────────────────────────────────────────────────────────────
  canvasMgr.setColor(activeColor);
  canvasMgr.setFillColor(activeFillColor);
  canvasMgr.setStrokeColor(activeStrokeColor);
  canvasMgr.setStrokeStyle(activeStrokeStyle);
  canvasMgr.setShowPins(showPins);

  restoreToolbarPos();
  setTool("rect"); // start ready to draw
  buildToolbar();
  renderPanel();
  canvasMgr.setAnnotations(store.getAll()); // restore persisted marks
  requestAnimationFrame(clampToolbar);

  chrome.runtime.sendMessage({ type: "TOOL_READY" }).catch(() => {});

  // ── Teardown / messaging ─────────────────────────────────────────────────────
  let tornDown = false;
  function teardown() {
    if (tornDown) return;
    tornDown = true;
    ac.abort();                       // removes all signal-bound document/window listeners
    inspector.destroy();
    colorPicker.destroy();
    measureTool.destroy();
    typography.destroy();
    styleEditor.destroy();
    if (clearTimer) window.clearTimeout(clearTimer);
    root.remove();
    styleEl.remove();
    document.body.style.cursor = "";
    // Remove our message listener so a deactivated instance stops answering
    // PING (otherwise the popup would still report "active") and so listeners
    // don't accumulate across activate/deactivate cycles.
    chrome.runtime.onMessage.removeListener(messageHandler);
    (window as any).__qaToolInjected = false;   // allow clean re-activation
  }

  function messageHandler(message: any, _sender: any, sendResponse: (r: any) => void) {
    if (message.type === "REMOVE_EXTENSION") {
      teardown();
      sendResponse({ removed: true });
      return true;
    }
    if (message.type === "PING") {
      sendResponse({ active: true });
      return true;
    }
  }

  chrome.runtime.onMessage.addListener(messageHandler);
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

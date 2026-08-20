// Live style editor — click a component and tweak its styles in the browser
// to sanity-check UX changes without touching source. Also supports copying a
// component's full style (class + inline + matched CSS incl. states) onto
// another one, so you can e.g. make one button look exactly like another.

interface Snapshot {
  cssText: string;              // element's own inline style before we touched it
  className: string | null;     // element's class attribute before we touched it
}

interface CopiedStyle {
  appearance: Array<[string, string]>;          // computed visual props (base look)
  states: Array<{ pseudo: string; decls: string }>; // :hover/:focus/:active rules
  label: string;
}

// Visual properties copied on paste. Layout props (width/height/display/position)
// are deliberately excluded so pasting can't break the target's layout.
const APPEARANCE_PROPS = [
  "color", "background-color", "background-image", "background-size",
  "background-position", "background-repeat", "background-origin", "background-clip",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
  "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius",
  "border-bottom-left-radius", "border-bottom-right-radius",
  "box-shadow", "outline", "outline-offset", "text-shadow",
  "padding-top", "padding-right", "padding-bottom", "padding-left",
  "font-family", "font-size", "font-weight", "font-style",
  "line-height", "letter-spacing", "text-transform", "text-align", "text-decoration",
  "cursor", "opacity", "transition",
];

// Color properties get a native color picker; box properties get a text field.
const COLOR_PROPS: Array<{ label: string; css: string }> = [
  { label: "Background", css: "backgroundColor" },
  { label: "Text", css: "color" },
  { label: "Border", css: "borderColor" },
];

const TEXT_PROPS: Array<{ label: string; css: string; placeholder: string }> = [
  { label: "Border", css: "border", placeholder: "2px solid #333" },
  { label: "Radius", css: "borderRadius", placeholder: "8px" },
  { label: "Shadow", css: "boxShadow", placeholder: "0 2px 6px rgba(0,0,0,.2)" },
  { label: "Outline", css: "outline", placeholder: "2px solid #38f" },
];

export class StyleEditor {
  private highlight: HTMLElement;
  private panel: HTMLElement;
  private active = false;
  private target: HTMLElement | null = null;
  private snapshots = new Map<HTMLElement, Snapshot>();
  private copied: CopiedStyle | null = null;
  private mode: "edit" | "paste" = "edit";
  private stateStyleEl: HTMLStyleElement;
  private pasteCounter = 0;
  private justPasted = false;

  constructor() {
    this.highlight = document.createElement("div");
    this.highlight.className = "qa-inspect-highlight qa-edit-highlight";
    this.highlight.style.display = "none";
    this.mount(this.highlight);

    this.panel = document.createElement("div");
    this.panel.id = "qa-edit-panel";
    this.panel.style.display = "none";
    this.mount(this.panel);

    // Holds injected :hover/:focus/:active rules for pasted components.
    this.stateStyleEl = document.createElement("style");
    this.stateStyleEl.id = "qa-edit-state-styles";
    document.head.appendChild(this.stateStyleEl);
  }

  private mount(el: HTMLElement) {
    (document.getElementById("qa-tool-root") || document.body).appendChild(el);
  }

  enable() {
    this.active = true;
    this.mode = "edit";
    document.addEventListener("mousemove", this.onMove, true);
    document.addEventListener("click", this.onClick, true);
  }

  disable() {
    this.active = false;
    this.mode = "edit";
    document.removeEventListener("mousemove", this.onMove, true);
    document.removeEventListener("click", this.onClick, true);
    this.highlight.style.display = "none";
    this.panel.style.display = "none";
    this.target = null;
  }

  private onMove = (e: MouseEvent) => {
    if (!this.active) return;
    // In paste mode keep tracking the cursor so you can pick a target.
    if (this.target && this.mode === "edit") return;
    const raw = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (!raw || raw.closest("#qa-tool-root")) return;
    // Highlight the real component, unless Alt is held (exact element).
    this.frame(e.altKey ? raw : this.resolveComponent(raw));
  };

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    const raw = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    // Clicks on our own panel pass through so its inputs/buttons work.
    if (!raw || raw.closest("#qa-tool-root")) return;
    e.preventDefault();
    e.stopPropagation();

    // Alt-click bypasses smart selection to grab the exact element clicked.
    const el = e.altKey ? raw : this.resolveComponent(raw);

    if (this.mode === "paste" && this.copied) {
      this.pasteOnto(el);
      this.mode = "edit";
      this.justPasted = true;
      this.selectTarget(el, e.clientX, e.clientY);
      return;
    }
    this.selectTarget(el, e.clientX, e.clientY);
  };

  // Resolve the clicked node to the "component" a designer means: the nearest
  // interactive ancestor (button/link/etc.), or failing that the nearest
  // ancestor that actually paints a box (background or border). This keeps
  // copy/paste anchored to the styled element, not an inner text span or icon.
  private resolveComponent(el: HTMLElement): HTMLElement {
    const INTERACTIVE =
      'button, a[href], [role="button"], input, select, label, ' +
      '[class*="btn"], [class*="Btn"], [class*="button"], [class*="Button"], [class*="chip"], [class*="Chip"]';
    const hit = el.closest<HTMLElement>(INTERACTIVE);
    // Only promote to an interactive ancestor when it's close by (a few levels),
    // so we grab the real button without ever selecting a huge page container.
    if (hit && hit !== document.body && hit !== document.documentElement) {
      let depth = 0;
      let cur: HTMLElement | null = el;
      while (cur && cur !== hit && depth < 4) { cur = cur.parentElement; depth++; }
      if (cur === hit) return hit;
    }
    // Otherwise keep the exact element the user clicked (use ⤴ to widen).
    return el;
  }

  private frame(el: HTMLElement) {
    const rect = el.getBoundingClientRect();
    this.highlight.style.display = "block";
    this.highlight.style.left = rect.left + "px";
    this.highlight.style.top = rect.top + "px";
    this.highlight.style.width = rect.width + "px";
    this.highlight.style.height = rect.height + "px";
  }

  private selectTarget(el: HTMLElement, mx: number, my: number) {
    this.target = el;
    this.frame(el);
    this.renderPanel(mx, my);
  }

  private labelFor(el: HTMLElement): string {
    const cls = typeof el.className === "string" ? el.className.split(" ").filter(Boolean)[0] : "";
    return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : cls ? `.${cls}` : "");
  }

  private toHex(color: string): string {
    const m = color.match(/rgba?\(([^)]+)\)/);
    if (!m) return "#000000";
    const [r, g, b] = m[1].split(",").map((v) => parseInt(v.trim(), 10));
    const h = (n: number) => Math.max(0, Math.min(255, n || 0)).toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
  }

  // Snapshot an element's own inline style + class the first time we touch it,
  // so Reset restores exactly what was there.
  private ensureSnapshot(el: HTMLElement) {
    if (!this.snapshots.has(el)) {
      this.snapshots.set(el, {
        cssText: el.style.cssText,
        className: el.getAttribute("class"),
      });
    }
  }

  private applyStyle(css: string, value: string) {
    if (!this.target) return;
    const el = this.target;
    this.ensureSnapshot(el);
    (el.style as any)[css] = value;
    if (css === "borderColor") {
      const cs = getComputedStyle(el);
      if (cs.borderStyle === "none" || parseFloat(cs.borderWidth) === 0) {
        el.style.borderStyle = "solid";
        el.style.borderWidth = "2px";
      }
    }
  }

  private resetTarget() {
    if (!this.target) return;
    const snap = this.snapshots.get(this.target);
    if (!snap) return;
    this.target.style.cssText = snap.cssText;
    if (snap.className === null) this.target.removeAttribute("class");
    else this.target.setAttribute("class", snap.className);
    this.snapshots.delete(this.target);
  }

  // Collect every CSS rule whose selector (stripped of state pseudo-classes)
  // matches the element — so :hover/:focus/:active rules come along too.
  private extractMatchedCss(el: HTMLElement): string {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | null = null;
      try { rules = sheet.cssRules; } catch { continue; } // cross-origin
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (!(rule instanceof CSSStyleRule)) continue;
        const selectors = rule.selectorText.split(",").map((s) => s.trim());
        for (const sel of selectors) {
          const base = sel
            .replace(/:(hover|focus|active|focus-visible|focus-within|visited|disabled)\b/g, "")
            .replace(/::[a-z-]+/g, "")
            .trim();
          if (!base) continue;
          try {
            if (el.matches(base) && !seen.has(rule.cssText)) {
              seen.add(rule.cssText);
              out.push(rule.cssText);
              break;
            }
          } catch { /* invalid selector */ }
        }
      }
    }
    return out.join("\n\n");
  }

  // Snapshot the source's computed appearance (the resolved base look) so paste
  // is reliable regardless of the target's DOM context or CSS specificity.
  private getComputedAppearance(el: HTMLElement): Array<[string, string]> {
    const cs = getComputedStyle(el);
    const out: Array<[string, string]> = [];
    for (const prop of APPEARANCE_PROPS) {
      const v = cs.getPropertyValue(prop);
      if (v && v !== "none" && v !== "normal" && v !== "auto") out.push([prop, v]);
    }
    return out;
  }

  // Collect declarations from rules that target this element in a hover/focus/
  // active state, so those states can be re-created on the paste target.
  private extractStateRules(el: HTMLElement): Array<{ pseudo: string; decls: string }> {
    const res: Array<{ pseudo: string; decls: string }> = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | null = null;
      try { rules = sheet.cssRules; } catch { continue; }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (!(rule instanceof CSSStyleRule)) continue;
        for (const sel of rule.selectorText.split(",").map((s) => s.trim())) {
          const m = sel.match(/:(hover|focus|active|focus-visible)/);
          if (!m) continue;
          const base = sel
            .replace(/:(hover|focus|active|focus-visible|focus-within|visited|disabled)\b/g, "")
            .replace(/::[a-z-]+/g, "")
            .trim();
          if (!base) continue;
          try {
            if (el.matches(base) && rule.style.cssText) {
              res.push({ pseudo: ":" + m[1], decls: rule.style.cssText });
            }
          } catch { /* invalid selector */ }
        }
      }
    }
    return res;
  }

  private copyFromTarget() {
    if (!this.target) return;
    this.copied = {
      appearance: this.getComputedAppearance(this.target),
      states: this.extractStateRules(this.target),
      label: this.labelFor(this.target),
    };
  }

  private pasteOnto(el: HTMLElement) {
    if (!this.copied) return;
    this.ensureSnapshot(el);

    // Base look: apply the source's computed appearance inline. This always
    // renders, independent of the target's location or CSS specificity.
    for (const [prop, value] of this.copied.appearance) {
      el.style.setProperty(prop, value);
    }

    // States: inject rescoped :hover/:focus/:active rules under a unique class.
    // Declarations are forced !important so they win over the inline base above.
    if (this.copied.states.length) {
      const cls = `qa-pasted-${++this.pasteCounter}`;
      el.classList.add(cls);
      const css = this.copied.states.map(({ pseudo, decls }) => {
        const important = decls
          .split(";")
          .map((d) => d.trim())
          .filter(Boolean)
          .map((d) => (d.includes("!important") ? d : d + " !important"))
          .join("; ");
        return `.${cls}${pseudo} { ${important} }`;
      }).join("\n");
      this.stateStyleEl.textContent += "\n" + css;
    }
  }

  private renderPanel(mx: number, my: number) {
    const el = this.target!;
    const cs = getComputedStyle(el);

    const prefill = (css: string): string => {
      if (css === "border") return `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`;
      if (css === "outline") return cs.outlineStyle === "none" ? "" : `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`;
      const v = cs.getPropertyValue(css.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()));
      return v === "none" ? "" : v;
    };

    const colorRows = COLOR_PROPS.map((p) => {
      const hex = this.toHex(cs[p.css as any] as string);
      return `
        <div class="qa-edit-row">
          <span class="qa-edit-label">${p.label}</span>
          <input type="color" class="qa-edit-color" data-css="${p.css}" value="${hex}">
          <input type="text" class="qa-edit-hex" data-css="${p.css}" value="${hex}" spellcheck="false">
        </div>`;
    }).join("");

    const textRows = TEXT_PROPS.map((p) => `
        <div class="qa-edit-row">
          <span class="qa-edit-label">${p.label}</span>
          <input type="text" class="qa-edit-field" data-css="${p.css}" value="${escapeAttr(prefill(p.css))}" placeholder="${p.placeholder}" spellcheck="false">
        </div>`).join("");

    const pastedNote = this.justPasted
      ? `<div class="qa-edit-ok">✓ Style pasted here</div>`
      : "";
    this.justPasted = false;

    this.panel.innerHTML = `
      <div class="qa-edit-title">🎨 Style editor
        <span class="qa-edit-sel">${escapeHtml(this.labelFor(el))}</span>
        <button class="qa-edit-parent" title="Select parent element">⤴</button>
      </div>
      <div class="qa-edit-tip">Alt-click a component to pick the exact element</div>
      ${pastedNote}
      <div class="qa-edit-section">Colors</div>
      ${colorRows}
      <div class="qa-edit-section">Box</div>
      ${textRows}
      <div class="qa-edit-section">Copy this style to another component</div>
      <button class="qa-edit-copy qa-edit-primary">📋 Copy style, then click a target</button>
      <div class="qa-edit-actions">
        <button class="qa-edit-copycss">⧉ Copy CSS code</button>
        <button class="qa-edit-reset">↺ Reset</button>
      </div>
    `;

    // Color pickers
    this.panel.querySelectorAll<HTMLInputElement>(".qa-edit-color").forEach((input) => {
      input.addEventListener("input", () => {
        const css = input.dataset.css!;
        this.applyStyle(css, input.value);
        const hex = this.panel.querySelector<HTMLInputElement>(`.qa-edit-hex[data-css="${css}"]`);
        if (hex) hex.value = input.value;
      });
    });
    this.panel.querySelectorAll<HTMLInputElement>(".qa-edit-hex").forEach((input) => {
      input.addEventListener("change", () => {
        const css = input.dataset.css!;
        this.applyStyle(css, input.value.trim());
        const sw = this.panel.querySelector<HTMLInputElement>(`.qa-edit-color[data-css="${css}"]`);
        if (sw && /^#[0-9a-f]{6}$/i.test(input.value.trim())) sw.value = input.value.trim();
      });
    });

    // Free-text box fields
    this.panel.querySelectorAll<HTMLInputElement>(".qa-edit-field").forEach((input) => {
      input.addEventListener("change", () => {
        this.applyStyle(input.dataset.css!, input.value.trim());
      });
    });

    const stop = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };

    // Climb to the parent element to widen the selection.
    this.panel.querySelector(".qa-edit-parent")?.addEventListener("click", (ev) => {
      stop(ev);
      const p = this.target?.parentElement;
      if (p && p !== document.body && p !== document.documentElement) {
        this.selectTarget(p, parseInt(this.panel.style.left) || mx, parseInt(this.panel.style.top) || my);
      }
    });

    // Copy → immediately arm paste mode so the next click applies it.
    this.panel.querySelector(".qa-edit-copy")?.addEventListener("click", (ev) => {
      stop(ev);
      this.copyFromTarget();
      this.mode = "paste";
      this.target = null;
      this.renderArmed(mx, my);
    });

    this.panel.querySelector(".qa-edit-copycss")?.addEventListener("click", async (ev) => {
      stop(ev);
      const btn = ev.currentTarget as HTMLButtonElement;
      const css = this.extractMatchedCss(el) || "/* no matching CSS rules found */";
      try {
        await navigator.clipboard.writeText(css);
        btn.textContent = "✓ CSS copied";
      } catch {
        btn.textContent = "Copy failed";
      }
      window.setTimeout(() => { if (btn.isConnected) btn.textContent = "Copy CSS (+states)"; }, 1500);
    });

    this.panel.querySelector(".qa-edit-reset")?.addEventListener("click", (ev) => {
      stop(ev);
      this.resetTarget();
      this.renderPanel(
        parseInt(this.panel.style.left) || mx,
        parseInt(this.panel.style.top) || my
      );
    });

    this.position(mx, my);
  }

  // After copying, this armed banner tells the user exactly what to do next.
  private renderArmed(mx: number, my: number) {
    this.panel.innerHTML = `
      <div class="qa-edit-title">📋 Style copied</div>
      <div class="qa-edit-mode">Copied from <b>${this.copied ? escapeHtml(this.copied.label) : ""}</b>.<br>
        Now <b>click the component</b> you want to apply it to.</div>
      <div class="qa-edit-actions">
        <button class="qa-edit-cancel">Cancel</button>
      </div>
    `;
    this.panel.querySelector(".qa-edit-cancel")?.addEventListener("click", (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      this.mode = "edit";
      this.panel.style.display = "none";
    });
    this.position(mx, my);
  }

  private position(mx: number, my: number) {
    this.panel.style.display = "block";
    this.panel.style.pointerEvents = "auto";
    const pw = 270;
    const ph = this.panel.offsetHeight || 320;
    let tx = mx + 16;
    let ty = my + 16;
    if (tx + pw > window.innerWidth - 8) tx = mx - pw - 16;
    if (ty + ph > window.innerHeight - 8) ty = Math.max(8, window.innerHeight - ph - 8);
    this.panel.style.left = Math.max(8, tx) + "px";
    this.panel.style.top = ty + "px";
  }

  destroy() {
    this.disable();
    this.highlight.remove();
    this.panel.remove();
    this.stateStyleEl.remove();
  }
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(str: string): string {
  return escapeHtml(str).replace(/"/g, "&quot;");
}

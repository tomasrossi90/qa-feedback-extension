import { TypographyResult } from "../types";

// Maps numeric font-weight → human-readable name.
const WEIGHT_NAMES: Record<string, string> = {
  "100": "Thin",
  "200": "Extra Light",
  "300": "Light",
  "400": "Regular",
  "500": "Medium",
  "600": "Semibold",
  "700": "Bold",
  "800": "Extra Bold",
  "900": "Black",
};

export class Typography {
  private highlight: HTMLElement;
  private card: HTMLElement;
  private active = false;
  private pinned = false;

  constructor() {
    this.highlight = document.createElement("div");
    this.highlight.className = "qa-inspect-highlight qa-type-highlight";
    this.highlight.style.display = "none";
    this.mount(this.highlight);

    this.card = document.createElement("div");
    this.card.id = "qa-type-card";
    this.card.style.display = "none";
    this.mount(this.card);
  }

  // Append inside the tool root when possible so click guards (#qa-tool-root)
  // treat the card as our own UI and let its buttons work.
  private mount(el: HTMLElement) {
    (document.getElementById("qa-tool-root") || document.body).appendChild(el);
  }

  enable() {
    this.active = true;
    this.pinned = false;
    document.addEventListener("mousemove", this.onMove, true);
    document.addEventListener("click", this.onClick, true);
  }

  disable() {
    this.active = false;
    this.pinned = false;
    document.removeEventListener("mousemove", this.onMove, true);
    document.removeEventListener("click", this.onClick, true);
    this.highlight.style.display = "none";
    this.card.style.display = "none";
  }

  private onMove = (e: MouseEvent) => {
    if (!this.active || this.pinned) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (!target || target.closest("#qa-tool-root")) return;

    const el = this.resolveTextElement(target);
    const rect = el.getBoundingClientRect();
    this.highlight.style.display = "block";
    this.highlight.style.left = rect.left + "px";
    this.highlight.style.top = rect.top + "px";
    this.highlight.style.width = rect.width + "px";
    this.highlight.style.height = rect.height + "px";

    this.renderCard(this.getInfo(el), e.clientX, e.clientY, false);
  };

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    // Clicks on our own card (e.g. the Copy button) pass through untouched.
    if (!target || target.closest("#qa-tool-root")) return;
    e.preventDefault();
    e.stopPropagation();

    const el = this.resolveTextElement(target);
    this.pinned = true;
    this.renderCard(this.getInfo(el), e.clientX, e.clientY, true);
  };

  // If the hovered element has no direct text, drill into the nearest child
  // that actually renders text so we report the real type styles.
  private resolveTextElement(el: HTMLElement): HTMLElement {
    const hasOwnText = Array.from(el.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || "").trim().length > 0
    );
    if (hasOwnText) return el;
    const child = el.querySelector<HTMLElement>("*");
    if (child && (child.textContent || "").trim().length > 0) {
      const inner = Array.from(child.childNodes).some(
        (n) => n.nodeType === Node.TEXT_NODE && (n.textContent || "").trim().length > 0
      );
      if (inner) return child;
    }
    return el;
  }

  private getInfo(el: HTMLElement): TypographyResult {
    const cs = window.getComputedStyle(el);
    const rootPx = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
    const sizePx = parseFloat(cs.fontSize) || 0;

    const stack = cs.fontFamily;
    const family = stack.split(",")[0].replace(/['"]/g, "").trim();

    const sample = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60) || family;

    return {
      tagName: el.tagName.toLowerCase(),
      sample,
      fontFamily: family,
      fontStack: stack,
      fontSizePx: Math.round(sizePx * 100) / 100 + "px",
      fontSizeRem: rootPx ? Math.round((sizePx / rootPx) * 1000) / 1000 + "rem" : "—",
      fontWeight: cs.fontWeight,
      fontWeightName: WEIGHT_NAMES[cs.fontWeight] || "",
      fontStyle: cs.fontStyle,
      lineHeight: cs.lineHeight === "normal" ? "normal" : Math.round(parseFloat(cs.lineHeight) * 100) / 100 + "px",
      letterSpacing: cs.letterSpacing === "normal" ? "normal" : cs.letterSpacing,
      textTransform: cs.textTransform,
      textAlign: cs.textAlign,
      textDecoration: (cs.textDecorationLine && cs.textDecorationLine !== "none") ? cs.textDecorationLine : "none",
      color: cs.color,
    };
  }

  private cssText(info: TypographyResult): string {
    const lines = [
      `font-family: ${info.fontStack};`,
      `font-size: ${info.fontSizePx};`,
      `font-weight: ${info.fontWeight};`,
      `line-height: ${info.lineHeight};`,
      `letter-spacing: ${info.letterSpacing};`,
      `color: ${info.color};`,
    ];
    if (info.fontStyle !== "normal") lines.push(`font-style: ${info.fontStyle};`);
    if (info.textTransform !== "none") lines.push(`text-transform: ${info.textTransform};`);
    if (info.textDecoration !== "none") lines.push(`text-decoration: ${info.textDecoration};`);
    return lines.join("\n");
  }

  private renderCard(info: TypographyResult, mx: number, my: number, pinned: boolean) {
    const weight = info.fontWeightName ? `${info.fontWeight} · ${info.fontWeightName}` : info.fontWeight;
    const previewStyle = `font-family:${info.fontStack};font-size:${info.fontSizePx};font-weight:${info.fontWeight};font-style:${info.fontStyle};letter-spacing:${info.letterSpacing};text-transform:${info.textTransform};color:${info.color};`;

    const row = (label: string, value: string, extra = "") =>
      `<div class="qa-inspect-row"><span class="qa-inspect-label">${label}</span><span class="qa-inspect-value">${extra}${value}</span></div>`;

    this.card.innerHTML = `
      <div class="qa-inspect-title">Aa Typography &lt;${info.tagName}&gt;${pinned ? '<span class="qa-type-pin">📌</span>' : ""}</div>
      <div class="qa-type-preview" style="${previewStyle}">${escapeHtml(info.sample) || "AaBbCc 123"}</div>
      ${row("Font", info.fontFamily)}
      ${row("Size", `${info.fontSizePx} / ${info.fontSizeRem}`)}
      ${row("Weight", weight)}
      ${row("Line height", info.lineHeight)}
      ${row("Letter spacing", info.letterSpacing)}
      ${row("Style", info.fontStyle)}
      ${row("Transform", info.textTransform)}
      ${row("Align", info.textAlign)}
      ${row("Decoration", info.textDecoration)}
      ${row("Color", info.color, `<span class="qa-color-dot" style="background:${info.color}"></span>`)}
      ${pinned ? `<div class="qa-type-actions"><button class="qa-type-copy">Copy CSS</button><span class="qa-type-hint">click text to re-pin</span></div>` : `<div class="qa-type-hint qa-type-hint-hover">Click to pin & copy</div>`}
    `;

    if (pinned) {
      const copyBtn = this.card.querySelector(".qa-type-copy") as HTMLButtonElement | null;
      copyBtn?.addEventListener("click", async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
          await navigator.clipboard.writeText(this.cssText(info));
          copyBtn.textContent = "✓ Copied";
          window.setTimeout(() => { if (copyBtn.isConnected) copyBtn.textContent = "Copy CSS"; }, 1500);
        } catch {
          copyBtn.textContent = "Copy failed";
        }
      });
    }

    this.card.style.display = "block";
    const cw = 280;
    const ch = this.card.offsetHeight || 300;
    let tx = mx + 16;
    let ty = my + 16;
    if (tx + cw > window.innerWidth - 8) tx = mx - cw - 16;
    if (ty + ch > window.innerHeight - 8) ty = Math.max(8, window.innerHeight - ch - 8);
    this.card.style.left = Math.max(8, tx) + "px";
    this.card.style.top = ty + "px";
    // Pinned card is interactive; hover card stays click-through.
    this.card.style.pointerEvents = pinned ? "auto" : "none";
  }

  destroy() {
    this.disable();
    this.highlight.remove();
    this.card.remove();
  }
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

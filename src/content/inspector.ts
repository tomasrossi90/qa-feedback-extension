import { InspectResult } from "../types";

export class Inspector {
  private highlight: HTMLElement;
  private tooltip: HTMLElement;
  private active = false;
  private onInspect: ((result: InspectResult) => void) | null = null;

  constructor() {
    this.highlight = document.createElement("div");
    this.highlight.className = "qa-inspect-highlight";
    this.highlight.style.display = "none";
    document.body.appendChild(this.highlight);

    this.tooltip = document.createElement("div");
    this.tooltip.id = "qa-inspect-tooltip";
    this.tooltip.style.display = "none";
    document.body.appendChild(this.tooltip);
  }

  enable(cb: (result: InspectResult) => void) {
    this.active = true;
    this.onInspect = cb;
    document.addEventListener("mousemove", this.onMove, true);
    document.addEventListener("click", this.onClick, true);
  }

  disable() {
    this.active = false;
    this.onInspect = null;
    document.removeEventListener("mousemove", this.onMove, true);
    document.removeEventListener("click", this.onClick, true);
    this.highlight.style.display = "none";
    this.tooltip.style.display = "none";
  }

  private onMove = (e: MouseEvent) => {
    if (!this.active) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (!target || target.closest("#qa-tool-root")) return;

    const rect = target.getBoundingClientRect();
    this.highlight.style.display = "block";
    this.highlight.style.left = rect.left + "px";
    this.highlight.style.top = rect.top + "px";
    this.highlight.style.width = rect.width + "px";
    this.highlight.style.height = rect.height + "px";

    const info = this.getInfo(target);
    this.renderTooltip(info, e.clientX, e.clientY);
  };

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    // Let clicks on our own toolbar / popover pass through so tools stay switchable.
    if (!target || target.closest("#qa-tool-root")) return;
    e.preventDefault();
    e.stopPropagation();
    const info = this.getInfo(target);
    if (this.onInspect) this.onInspect(info);
  };

  private getInfo(el: HTMLElement): InspectResult {
    const cs = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      tagName: el.tagName.toLowerCase(),
      id: el.id,
      className: el.className.toString().split(" ").filter(Boolean).slice(0, 3).join(" "),
      backgroundColor: cs.backgroundColor,
      color: cs.color,
      fontSize: cs.fontSize,
      fontFamily: cs.fontFamily.split(",")[0].replace(/['"]/g, "").trim(),
      fontWeight: cs.fontWeight,
      lineHeight: cs.lineHeight,
      padding: cs.padding,
      margin: cs.margin,
      width: Math.round(rect.width) + "px",
      height: Math.round(rect.height) + "px",
      borderRadius: cs.borderRadius,
      opacity: cs.opacity,
      x: Math.round(rect.left),
      y: Math.round(rect.top),
    };
  }

  private renderTooltip(info: InspectResult, mx: number, my: number) {
    const selector = info.id
      ? `#${info.id}`
      : info.className
      ? `.${info.className.split(" ")[0]}`
      : info.tagName;

    this.tooltip.innerHTML = `
      <div class="qa-inspect-title">&lt;${info.tagName}&gt; ${selector}</div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Size</span>
        <span class="qa-inspect-value">${info.width} × ${info.height}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Position</span>
        <span class="qa-inspect-value">${info.x}, ${info.y}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">BG</span>
        <span class="qa-inspect-value"><span class="qa-color-dot" style="background:${info.backgroundColor}"></span>${info.backgroundColor}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Color</span>
        <span class="qa-inspect-value"><span class="qa-color-dot" style="background:${info.color}"></span>${info.color}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Font</span>
        <span class="qa-inspect-value">${info.fontFamily} ${info.fontSize} / ${info.fontWeight}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Padding</span>
        <span class="qa-inspect-value">${info.padding}</span>
      </div>
      <div class="qa-inspect-row">
        <span class="qa-inspect-label">Margin</span>
        <span class="qa-inspect-value">${info.margin}</span>
      </div>
    `;

    this.tooltip.style.display = "block";
    const tw = 260;
    const th = this.tooltip.offsetHeight || 180;
    let tx = mx + 16;
    let ty = my + 16;
    if (tx + tw > window.innerWidth - 8) tx = mx - tw - 16;
    if (ty + th > window.innerHeight - 8) ty = my - th - 16;
    this.tooltip.style.left = tx + "px";
    this.tooltip.style.top = ty + "px";
  }

  destroy() {
    this.disable();
    this.highlight.remove();
    this.tooltip.remove();
  }
}

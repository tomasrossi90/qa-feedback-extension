import { MeasureResult } from "../types";

export class MeasureTool {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tooltip: HTMLElement;
  private active = false;
  private startEl: HTMLElement | null = null;
  private startRect: DOMRect | null = null;
  private phase: "pick-first" | "pick-second" = "pick-first";
  private highlight1: HTMLElement;
  private highlight2: HTMLElement;

  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.style.cssText = `position:fixed;inset:0;z-index:2147483628;pointer-events:none;`;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx = this.canvas.getContext("2d")!;
    document.body.appendChild(this.canvas);

    this.tooltip = document.createElement("div");
    this.tooltip.id = "qa-measure-tooltip";
    this.tooltip.style.display = "none";
    document.body.appendChild(this.tooltip);

    this.highlight1 = this.makeHighlight("#63b3ff");
    this.highlight2 = this.makeHighlight("#f59e0b");

    window.addEventListener("resize", () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    });
  }

  private makeHighlight(color: string): HTMLElement {
    const el = document.createElement("div");
    el.style.cssText = `position:fixed;pointer-events:none;z-index:2147483627;border:2px dashed ${color};background:${color}22;display:none;`;
    document.body.appendChild(el);
    return el;
  }

  enable() {
    this.active = true;
    this.phase = "pick-first";
    document.addEventListener("mousemove", this.onMove, true);
    document.addEventListener("click", this.onClick, true);
  }

  disable() {
    this.active = false;
    document.removeEventListener("mousemove", this.onMove, true);
    document.removeEventListener("click", this.onClick, true);
    this.clear();
  }

  private clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.tooltip.style.display = "none";
    this.highlight1.style.display = "none";
    this.highlight2.style.display = "none";
    this.startEl = null;
    this.startRect = null;
    this.phase = "pick-first";
  }

  private onMove = (e: MouseEvent) => {
    if (!this.active) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (!target || target.closest("#qa-tool-root")) return;

    const rect = target.getBoundingClientRect();
    const hl = this.phase === "pick-first" ? this.highlight1 : this.highlight2;
    hl.style.display = "block";
    hl.style.left = rect.left + "px";
    hl.style.top = rect.top + "px";
    hl.style.width = rect.width + "px";
    hl.style.height = rect.height + "px";

    if (this.phase === "pick-second" && this.startRect) {
      const r = this.startRect;
      const cx1 = r.left + r.width / 2;
      const cy1 = r.top + r.height / 2;
      const cx2 = rect.left + rect.width / 2;
      const cy2 = rect.top + rect.height / 2;
      this.drawLine(cx1, cy1, cx2, cy2, e.clientX, e.clientY);
    }
  };

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    // Let clicks on our own toolbar / popover pass through so tools stay switchable.
    if (!target || target.closest("#qa-tool-root")) return;
    e.preventDefault();
    e.stopPropagation();

    if (this.phase === "pick-first") {
      this.startEl = target;
      this.startRect = target.getBoundingClientRect();
      this.phase = "pick-second";
      this.tooltip.textContent = "Click second element…";
      this.tooltip.style.display = "block";
      this.tooltip.style.left = e.clientX + 14 + "px";
      this.tooltip.style.top = e.clientY + 14 + "px";
    } else {
      const endRect = target.getBoundingClientRect();
      if (this.startRect) {
        const result = this.computeDistance(this.startRect, endRect);
        // Non-blocking result toast (replaces alert) that lingers briefly.
        this.tooltip.textContent = `${result.distance}px  ·  Δx ${result.dx}  Δy ${result.dy}`;
        this.tooltip.style.display = "block";
        this.tooltip.style.left = e.clientX + 14 + "px";
        this.tooltip.style.top = e.clientY + 14 + "px";
        const keep = this.tooltip;
        window.setTimeout(() => {
          if (keep.textContent?.startsWith(`${result.distance}px`)) keep.style.display = "none";
        }, 2200);
      }
      // Reset for the next measurement but keep the result toast visible.
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.highlight1.style.display = "none";
      this.highlight2.style.display = "none";
      this.startEl = null;
      this.startRect = null;
      this.phase = "pick-first";
    }
  };

  private computeDistance(r1: DOMRect, r2: DOMRect): MeasureResult {
    const cx1 = r1.left + r1.width / 2;
    const cy1 = r1.top + r1.height / 2;
    const cx2 = r2.left + r2.width / 2;
    const cy2 = r2.top + r2.height / 2;
    const dx = Math.round(Math.abs(cx2 - cx1));
    const dy = Math.round(Math.abs(cy2 - cy1));
    const distance = Math.round(Math.hypot(dx, dy));
    return { dx, dy, distance };
  }

  private drawLine(x1: number, y1: number, x2: number, y2: number, mx: number, my: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Main line
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Dimension caps
    ctx.setLineDash([]);
    [{ x: x1, y: y1 }, { x: x2, y: y2 }].forEach(({ x, y }) => {
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.stroke();
    });

    const dx = Math.round(Math.abs(x2 - x1));
    const dy = Math.round(Math.abs(y2 - y1));
    const dist = Math.round(Math.hypot(dx, dy));

    this.tooltip.textContent = `${dist}px  (Δx:${dx}  Δy:${dy})`;
    this.tooltip.style.display = "block";
    this.tooltip.style.left = mx + 14 + "px";
    this.tooltip.style.top = my + 14 + "px";
  }

  destroy() {
    this.disable();
    this.canvas.remove();
    this.tooltip.remove();
    this.highlight1.remove();
    this.highlight2.remove();
  }
}

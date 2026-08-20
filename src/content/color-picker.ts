import { ColorResult } from "../types";

export class ColorPicker {
  private magnifier: HTMLElement;
  private magCanvas: HTMLCanvasElement;
  private colorInfo: HTMLElement;
  private cursor: HTMLElement;
  private screenshotCanvas: HTMLCanvasElement | null = null;
  private screenshotCtx: CanvasRenderingContext2D | null = null;
  private active = false;
  private onPick: ((result: ColorResult) => void) | null = null;

  constructor() {
    this.magnifier = document.createElement("div");
    this.magnifier.id = "qa-color-magnifier";
    this.magnifier.style.display = "none";

    this.magCanvas = document.createElement("canvas");
    this.magCanvas.width = 120;
    this.magCanvas.height = 80;

    this.colorInfo = document.createElement("div");
    this.colorInfo.id = "qa-color-info";

    this.magnifier.appendChild(this.magCanvas);
    this.magnifier.appendChild(this.colorInfo);
    document.body.appendChild(this.magnifier);

    // Custom cursor element
    this.cursor = document.createElement("div");
    this.cursor.id = "qa-color-cursor";
    this.cursor.style.display = "none";
    document.body.appendChild(this.cursor);
  }

  enable(cb?: (result: ColorResult) => void) {
    this.active = true;
    this.onPick = cb ?? null;
    // Request screenshot for pixel sampling
    this.captureScreen();
    document.addEventListener("mousemove", this.onMove);
    document.addEventListener("click", this.onClick, true);
    this.cursor.style.display = "block";
  }

  disable() {
    this.active = false;
    this.onPick = null;
    document.removeEventListener("mousemove", this.onMove);
    document.removeEventListener("click", this.onClick, true);
    this.magnifier.style.display = "none";
    this.cursor.style.display = "none";
  }

  private captureScreen() {
    chrome.runtime.sendMessage({ type: "CAPTURE_SCREENSHOT" }, (response) => {
      if (!response?.dataUrl) return;
      const img = new Image();
      img.onload = () => {
        this.screenshotCanvas = document.createElement("canvas");
        this.screenshotCanvas.width = window.innerWidth;
        this.screenshotCanvas.height = window.innerHeight;
        this.screenshotCtx = this.screenshotCanvas.getContext("2d")!;
        // Scale image to viewport
        const scaleX = window.innerWidth / img.naturalWidth;
        const scaleY = window.innerHeight / img.naturalHeight;
        const scale = Math.min(scaleX, scaleY);
        this.screenshotCtx.drawImage(img, 0, 0, img.naturalWidth * scale, img.naturalHeight * scale);
      };
      img.src = response.dataUrl;
    });
  }

  private onMove = (e: MouseEvent) => {
    if (!this.active) return;
    const mx = e.clientX;
    const my = e.clientY;

    // Over our own UI (toolbar / popover): stand down so the buttons stay usable.
    if ((e.target as HTMLElement)?.closest?.("#qa-tool-root")) {
      this.magnifier.style.display = "none";
      this.cursor.style.display = "none";
      return;
    }
    this.cursor.style.display = "block";
    this.magnifier.style.display = "block";

    // Position custom cursor
    this.cursor.style.left = (mx - 10) + "px";
    this.cursor.style.top = (my - 10) + "px";

    // Position magnifier
    let lx = mx + 20;
    let ly = my + 20;
    if (lx + 120 > window.innerWidth) lx = mx - 140;
    if (ly + 110 > window.innerHeight) ly = my - 120;
    this.magnifier.style.left = lx + "px";
    this.magnifier.style.top = ly + "px";

    if (this.screenshotCtx && this.screenshotCanvas) {
      // Draw zoomed area
      const zoom = 8;
      const sw = Math.ceil(this.magCanvas.width / zoom);
      const sh = Math.ceil(this.magCanvas.height / zoom);
      const sx = Math.max(0, mx - sw / 2);
      const sy = Math.max(0, my - sh / 2);

      const mctx = this.magCanvas.getContext("2d")!;
      mctx.clearRect(0, 0, this.magCanvas.width, this.magCanvas.height);
      mctx.drawImage(this.screenshotCanvas, sx, sy, sw, sh, 0, 0, this.magCanvas.width, this.magCanvas.height);

      // Crosshair with contrasting outline for visibility
      const cx = this.magCanvas.width / 2;
      const cy = this.magCanvas.height / 2;

      // Draw black outline first
      mctx.strokeStyle = "rgba(0,0,0,0.8)";
      mctx.lineWidth = 3;
      mctx.beginPath();
      mctx.moveTo(cx, 0); mctx.lineTo(cx, this.magCanvas.height);
      mctx.moveTo(0, cy); mctx.lineTo(this.magCanvas.width, cy);
      mctx.stroke();

      // Draw white crosshair on top
      mctx.strokeStyle = "rgba(255,255,255,0.9)";
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.moveTo(cx, 0); mctx.lineTo(cx, this.magCanvas.height);
      mctx.moveTo(0, cy); mctx.lineTo(this.magCanvas.width, cy);
      mctx.stroke();

      // Center pixel indicator - black outline
      const centerSize = 8;
      mctx.strokeStyle = "rgba(0,0,0,0.9)";
      mctx.lineWidth = 3;
      mctx.strokeRect(cx - centerSize/2, cy - centerSize/2, centerSize, centerSize);

      // Center pixel indicator - white border
      mctx.strokeStyle = "rgba(255,255,255,0.9)";
      mctx.lineWidth = 1.5;
      mctx.strokeRect(cx - centerSize/2, cy - centerSize/2, centerSize, centerSize);

      // Get pixel color
      const pixel = this.screenshotCtx.getImageData(mx, my, 1, 1).data;
      const color = this.parseColor(pixel[0], pixel[1], pixel[2]);
      this.colorInfo.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
          <div style="width:14px;height:14px;background:${color.hex};border-radius:3px;border:1px solid rgba(255,255,255,0.3);flex-shrink:0"></div>
          <span style="font-weight:700">${color.hex}</span>
        </div>
        <div style="color:#9ca3af">${color.rgb}</div>
        <div style="color:#9ca3af">${color.hsl}</div>
      `;
    } else {
      // Fallback: read from element color
      const el = document.elementFromPoint(mx, my) as HTMLElement;
      if (el && !el.closest("#qa-tool-root")) {
        const cs = window.getComputedStyle(el);
        const bgColor = cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : cs.color;
        const mctx = this.magCanvas.getContext("2d")!;
        mctx.fillStyle = bgColor;
        mctx.fillRect(0, 0, this.magCanvas.width, this.magCanvas.height);
        this.colorInfo.innerHTML = `<div style="color:#9ca3af;font-size:10px">Screenshot loading…</div><div>${bgColor}</div>`;
      }
    }
  };

  private onClick = (e: MouseEvent) => {
    if (!this.active) return;
    // Let clicks on our own toolbar / popover pass through untouched.
    if ((e.target as HTMLElement)?.closest?.("#qa-tool-root")) return;
    e.preventDefault();
    e.stopPropagation();

    if (!this.screenshotCtx) return;
    const pixel = this.screenshotCtx.getImageData(e.clientX, e.clientY, 1, 1).data;
    const color = this.parseColor(pixel[0], pixel[1], pixel[2]);

    // Copy to clipboard
    navigator.clipboard.writeText(color.hex).catch(() => {});

    if (this.onPick) this.onPick(color);

    // Visual flash
    const flash = document.createElement("div");
    flash.style.cssText = `position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:white;opacity:0.3;`;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 150);
  };

  private parseColor(r: number, g: number, b: number): ColorResult {
    const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
    const rgb = `rgb(${r}, ${g}, ${b})`;

    // Convert to HSL
    const nr = r / 255, ng = g / 255, nb = b / 255;
    const max = Math.max(nr, ng, nb), min = Math.min(nr, ng, nb);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === nr) h = ((ng - nb) / d + (ng < nb ? 6 : 0)) / 6;
      else if (max === ng) h = ((nb - nr) / d + 2) / 6;
      else h = ((nr - ng) / d + 4) / 6;
    }

    const hsl = `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
    return { hex, rgb, hsl, r, g, b };
  }

  destroy() {
    this.disable();
    this.magnifier.remove();
    this.cursor.remove();
  }
}

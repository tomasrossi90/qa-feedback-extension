import { Annotation, Point, ToolType } from "../types";

export class CanvasManager {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private annotations: Annotation[] = [];
  private activeTool: ToolType = "select";
  private activeColor = "#ef4444";

  // Drawing state
  private isDrawing = false;
  private startX = 0;
  private startY = 0;
  private freehandPoints: Point[] = [];

  // Preview (ghost while drawing)
  private previewX = 0;
  private previewY = 0;

  private onDrawComplete: ((annotation: Partial<Annotation>) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.redraw();
  }

  setTool(tool: ToolType) {
    this.activeTool = tool;
    const drawingTools: ToolType[] = ["rect", "circle", "arrow", "freehand"];
    const isDrawing = drawingTools.includes(tool);

    // Only intercept pointer events for drawing tools.
    // Inspect/measure/colorpicker need pointer-events:none so that
    // document.elementFromPoint() returns actual page elements, not the canvas.
    this.canvas.style.pointerEvents = isDrawing ? "all" : "none";
    this.canvas.style.cursor = isDrawing ? "crosshair" : "";

    // Drive cursor via body for non-drawing tools
    const cursors: Partial<Record<ToolType, string>> = {
      inspect: "cell",
      colorpicker: "none",
      measure: "crosshair",
      select: "default",
    };
    document.body.style.cursor = cursors[tool] ?? "";
  }

  setColor(color: string) {
    this.activeColor = color;
  }

  setAnnotations(annotations: Annotation[]) {
    this.annotations = annotations;
    this.redraw();
  }

  onComplete(cb: (annotation: Partial<Annotation>) => void) {
    this.onDrawComplete = cb;
  }

  handleMouseDown(e: MouseEvent) {
    if (!["rect", "circle", "arrow", "freehand"].includes(this.activeTool)) return;
    this.isDrawing = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    if (this.activeTool === "freehand") {
      this.freehandPoints = [{ x: e.clientX, y: e.clientY }];
    }
  }

  handleMouseMove(e: MouseEvent) {
    if (!this.isDrawing) return;
    this.previewX = e.clientX;
    this.previewY = e.clientY;
    if (this.activeTool === "freehand") {
      this.freehandPoints.push({ x: e.clientX, y: e.clientY });
    }
    this.redraw();
    this.drawPreview();
  }

  handleMouseUp(e: MouseEvent) {
    if (!this.isDrawing) return;
    this.isDrawing = false;

    const endX = e.clientX;
    const endY = e.clientY;

    let partial: Partial<Annotation> | null = null;

    switch (this.activeTool) {
      case "rect": {
        const x = Math.min(this.startX, endX);
        const y = Math.min(this.startY, endY);
        const w = Math.abs(endX - this.startX);
        const h = Math.abs(endY - this.startY);
        if (w < 4 || h < 4) break;
        partial = { tool: "rect", x, y, width: w, height: h, color: this.activeColor };
        break;
      }
      case "circle": {
        const x = Math.min(this.startX, endX);
        const y = Math.min(this.startY, endY);
        const w = Math.abs(endX - this.startX);
        const h = Math.abs(endY - this.startY);
        if (w < 4 || h < 4) break;
        partial = { tool: "circle", x, y, width: w, height: h, color: this.activeColor };
        break;
      }
      case "arrow": {
        const dist = Math.hypot(endX - this.startX, endY - this.startY);
        if (dist < 8) break;
        partial = { tool: "arrow", x1: this.startX, y1: this.startY, x2: endX, y2: endY, color: this.activeColor };
        break;
      }
      case "freehand": {
        if (this.freehandPoints.length < 3) break;
        partial = { tool: "freehand", points: [...this.freehandPoints], color: this.activeColor };
        break;
      }
    }

    if (partial && this.onDrawComplete) {
      this.onDrawComplete(partial);
    }
  }

  private drawPreview() {
    const { ctx, startX, startY, previewX, previewY } = this;
    ctx.save();
    ctx.strokeStyle = this.activeColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.globalAlpha = 0.85;

    switch (this.activeTool) {
      case "rect": {
        const x = Math.min(startX, previewX);
        const y = Math.min(startY, previewY);
        ctx.strokeRect(x, y, Math.abs(previewX - startX), Math.abs(previewY - startY));
        break;
      }
      case "circle": {
        const cx = (startX + previewX) / 2;
        const cy = (startY + previewY) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(previewX - startX) / 2, Math.abs(previewY - startY) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "arrow": {
        this.drawArrow(ctx, startX, startY, previewX, previewY);
        break;
      }
      case "freehand": {
        if (this.freehandPoints.length < 2) break;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(this.freehandPoints[0].x, this.freehandPoints[0].y);
        for (let i = 1; i < this.freehandPoints.length; i++) {
          ctx.lineTo(this.freehandPoints[i].x, this.freehandPoints[i].y);
        }
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  redraw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const ann of this.annotations) {
      this.drawAnnotation(ann);
    }
  }

  private drawAnnotation(ann: Annotation) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;

    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          ctx.fillStyle = ann.color + "22";
          ctx.fillRect(ann.x, ann.y, ann.width, ann.height);
          ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
          this.drawLabel(ann, ann.x, ann.y - 6);
        }
        break;
      case "circle":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          const cx = ann.x + ann.width / 2;
          const cy = ann.y + ann.height / 2;
          ctx.fillStyle = ann.color + "22";
          ctx.beginPath();
          ctx.ellipse(cx, cy, ann.width / 2, ann.height / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          this.drawLabel(ann, ann.x, ann.y - 6);
        }
        break;
      case "arrow":
        if (ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
          this.drawArrow(ctx, ann.x1, ann.y1, ann.x2, ann.y2);
          this.drawLabel(ann, ann.x1, ann.y1 - 6);
        }
        break;
      case "freehand":
        if (ann.points && ann.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ann.points[0].x, ann.points[0].y);
          for (let i = 1; i < ann.points.length; i++) {
            ctx.lineTo(ann.points[i].x, ann.points[i].y);
          }
          ctx.stroke();
          this.drawLabel(ann, ann.points[0].x, ann.points[0].y - 6);
        }
        break;
    }

    ctx.restore();
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
    const headLen = 14;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  }

  private drawLabel(ann: Annotation, x: number, y: number) {
    if (!ann.comment && !ann.type) return;
    const { ctx } = this;
    const typeColors: Record<string, string> = { bug: "#ef4444", improvement: "#22c55e", question: "#eab308" };
    const color = typeColors[ann.type] ?? "#63b3ff";
    const label = ann.type.charAt(0).toUpperCase() + ann.type.slice(1);

    ctx.save();
    ctx.font = "bold 10px -apple-system, sans-serif";
    const textW = ctx.measureText(label).width + 10;
    ctx.fillStyle = color + "dd";
    this.roundRect(ctx, x, y - 14, textW, 14, 4);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x + 5, y - 3);
    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  highlightAnnotation(id: string | null) {
    this.redraw();
    if (!id) return;
    const ann = this.annotations.find((a) => a.id === id);
    if (!ann) return;
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 3]);
    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height)
          ctx.strokeRect(ann.x - 3, ann.y - 3, ann.width + 6, ann.height + 6);
        break;
    }
    ctx.restore();
  }
}

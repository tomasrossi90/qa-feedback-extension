import { Annotation, Point, ToolType } from "../types";

export class CanvasManager {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private annotations: Annotation[] = [];
  private activeTool: ToolType = "select";
  private activeColor = "#ef4444";
  private activeFillColor = "#ef444433";
  private activeStrokeColor = "#ef4444";
  private activeStrokeStyle: "solid" | "dashed" | "dotted" = "solid";
  private showPins = true;

  // Drawing state — all coordinates below are in DOCUMENT space
  // (clientX + scrollX, clientY + scrollY).
  private isDrawing = false;
  private startX = 0;
  private startY = 0;
  private freehandPoints: Point[] = [];

  // Preview (ghost while drawing)
  private previewX = 0;
  private previewY = 0;

  // Selection, resize and move
  private selectedAnnotation: Annotation | null = null;
  private resizeHandle: string | null = null;
  private isResizing = false;
  private isMoving = false;
  private moveLastX = 0;
  private moveLastY = 0;
  private gestureSnapshotted = false;

  private onDrawComplete: ((annotation: Partial<Annotation>) => void) | null = null;
  private onAnnotationUpdate: ((annotation: Annotation) => void) | null = null;
  private onSelectionChange: ((annotation: Annotation | null) => void) | null = null;
  private onGestureStart: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement, signal?: AbortSignal) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.resize();
    window.addEventListener("resize", () => this.resize(), { signal });
    // Marks are stored in document space, so re-render on scroll to keep
    // them visually anchored to the page content.
    window.addEventListener("scroll", () => this.redraw(), { passive: true, signal });
  }

  private get scrollX() { return window.scrollX; }
  private get scrollY() { return window.scrollY; }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.redraw();
  }

  setTool(tool: ToolType) {
    this.activeTool = tool;
    const drawingTools: ToolType[] = ["rect", "circle", "arrow", "freehand"];
    const isDrawing = drawingTools.includes(tool);
    const isSelect = tool === "select";

    // Intercept pointer events for drawing tools and select tool.
    // Inspect/measure/colorpicker need pointer-events:none so that
    // document.elementFromPoint() returns actual page elements, not the canvas.
    this.canvas.style.pointerEvents = (isDrawing || isSelect) ? "all" : "none";
    this.canvas.style.cursor = isDrawing ? "crosshair" : isSelect ? "default" : "";

    // Drive cursor via body for non-drawing tools
    const cursors: Partial<Record<ToolType, string>> = {
      inspect: "cell",
      colorpicker: "none",
      measure: "crosshair",
    };
    document.body.style.cursor = cursors[tool] ?? "";

    // Leaving select clears the active selection.
    if (!isSelect && this.selectedAnnotation) {
      this.selectedAnnotation = null;
      this.onSelectionChange?.(null);
      this.redraw();
    }
  }

  setColor(color: string) {
    this.activeColor = color;
  }

  setFillColor(color: string) {
    this.activeFillColor = color;
  }

  setStrokeColor(color: string) {
    this.activeStrokeColor = color;
  }

  setStrokeStyle(style: "solid" | "dashed" | "dotted") {
    this.activeStrokeStyle = style;
  }

  setShowPins(show: boolean) {
    this.showPins = show;
    this.redraw();
  }

  setAnnotations(annotations: Annotation[]) {
    this.annotations = annotations;
    // Keep selection pointer valid against the new array.
    if (this.selectedAnnotation) {
      this.selectedAnnotation =
        annotations.find((a) => a.id === this.selectedAnnotation!.id) ?? null;
    }
    this.redraw();
  }

  onComplete(cb: (annotation: Partial<Annotation>) => void) {
    this.onDrawComplete = cb;
  }

  onUpdate(cb: (annotation: Annotation) => void) {
    this.onAnnotationUpdate = cb;
  }

  onSelect(cb: (annotation: Annotation | null) => void) {
    this.onSelectionChange = cb;
  }

  onGesture(cb: () => void) {
    this.onGestureStart = cb;
  }

  getSelectedAnnotation(): Annotation | null {
    return this.selectedAnnotation;
  }

  selectById(id: string | null) {
    this.selectedAnnotation = id ? this.annotations.find((a) => a.id === id) ?? null : null;
    this.redraw();
  }

  deleteSelected(): boolean {
    if (!this.selectedAnnotation) return false;
    this.selectedAnnotation = null;
    this.redraw();
    return true;
  }

  /** Snapshot once per gesture, lazily on the first real movement. */
  private ensureGestureSnapshot() {
    if (!this.gestureSnapshotted) {
      this.onGestureStart?.();
      this.gestureSnapshotted = true;
    }
  }

  handleMouseDown(e: MouseEvent) {
    const mx = e.clientX + this.scrollX;
    const my = e.clientY + this.scrollY;

    // Select mode: resize handle → move → selection
    if (this.activeTool === "select") {
      this.gestureSnapshotted = false;

      if (this.selectedAnnotation) {
        const handle = this.getResizeHandle(mx, my, this.selectedAnnotation);
        if (handle) {
          this.resizeHandle = handle;
          this.isResizing = true;
          this.startX = mx;
          this.startY = my;
          return;
        }
      }

      const clicked = this.getAnnotationAtPoint(mx, my);
      if (clicked) {
        const changed = clicked !== this.selectedAnnotation;
        this.selectedAnnotation = clicked;
        // Begin a potential move; snapshot deferred until actual drag.
        this.isMoving = true;
        this.moveLastX = mx;
        this.moveLastY = my;
        if (changed) this.onSelectionChange?.(clicked);
        this.redraw();
        return;
      }

      if (this.selectedAnnotation) {
        this.selectedAnnotation = null;
        this.onSelectionChange?.(null);
      }
      this.redraw();
      return;
    }

    // Drawing tools
    if (!["rect", "circle", "arrow", "freehand"].includes(this.activeTool)) return;
    this.isDrawing = true;
    this.startX = mx;
    this.startY = my;
    if (this.activeTool === "freehand") {
      this.freehandPoints = [{ x: mx, y: my }];
    }
  }

  handleMouseMove(e: MouseEvent) {
    const mx = e.clientX + this.scrollX;
    const my = e.clientY + this.scrollY;

    // Resizing
    if (this.isResizing && this.selectedAnnotation && this.resizeHandle) {
      this.ensureGestureSnapshot();
      this.performResize(mx, my);
      this.redraw();
      return;
    }

    // Moving a whole annotation
    if (this.isMoving && this.selectedAnnotation) {
      const dx = mx - this.moveLastX;
      const dy = my - this.moveLastY;
      if (dx !== 0 || dy !== 0) {
        this.ensureGestureSnapshot();
        this.translateAnnotation(this.selectedAnnotation, dx, dy);
        this.moveLastX = mx;
        this.moveLastY = my;
        this.redraw();
      }
      return;
    }

    // Cursor feedback over handles / body in select mode
    if (this.activeTool === "select" && this.selectedAnnotation && !this.isDrawing) {
      const handle = this.getResizeHandle(mx, my, this.selectedAnnotation);
      if (handle) {
        this.canvas.style.cursor = this.getResizeCursor(handle);
      } else if (this.isPointInAnnotation(mx, my, this.selectedAnnotation)) {
        this.canvas.style.cursor = "move";
      } else {
        this.canvas.style.cursor = "default";
      }
    }

    if (!this.isDrawing) return;
    this.previewX = mx;
    this.previewY = my;
    if (this.activeTool === "freehand") {
      this.freehandPoints.push({ x: mx, y: my });
    }
    this.redraw();
    this.drawPreview();
  }

  handleMouseUp(e: MouseEvent) {
    // End resize
    if (this.isResizing) {
      this.isResizing = false;
      this.resizeHandle = null;
      if (this.gestureSnapshotted && this.selectedAnnotation) {
        this.onAnnotationUpdate?.(this.selectedAnnotation);
      }
      this.gestureSnapshotted = false;
      return;
    }

    // End move
    if (this.isMoving) {
      this.isMoving = false;
      if (this.gestureSnapshotted && this.selectedAnnotation) {
        this.onAnnotationUpdate?.(this.selectedAnnotation);
      }
      this.gestureSnapshotted = false;
      return;
    }

    if (!this.isDrawing) return;
    this.isDrawing = false;

    const endX = e.clientX + this.scrollX;
    const endY = e.clientY + this.scrollY;

    let partial: Partial<Annotation> | null = null;

    switch (this.activeTool) {
      case "rect": {
        const x = Math.min(this.startX, endX);
        const y = Math.min(this.startY, endY);
        const w = Math.abs(endX - this.startX);
        const h = Math.abs(endY - this.startY);
        if (w < 4 || h < 4) break;
        partial = {
          tool: "rect",
          x, y, width: w, height: h,
          color: this.activeColor,
          fillColor: this.activeFillColor,
          strokeColor: this.activeStrokeColor,
          strokeStyle: this.activeStrokeStyle
        };
        break;
      }
      case "circle": {
        const x = Math.min(this.startX, endX);
        const y = Math.min(this.startY, endY);
        const w = Math.abs(endX - this.startX);
        const h = Math.abs(endY - this.startY);
        if (w < 4 || h < 4) break;
        partial = {
          tool: "circle",
          x, y, width: w, height: h,
          color: this.activeColor,
          fillColor: this.activeFillColor,
          strokeColor: this.activeStrokeColor,
          strokeStyle: this.activeStrokeStyle
        };
        break;
      }
      case "arrow": {
        const dist = Math.hypot(endX - this.startX, endY - this.startY);
        if (dist < 8) break;
        partial = {
          tool: "arrow",
          x1: this.startX, y1: this.startY, x2: endX, y2: endY,
          color: this.activeColor,
          strokeColor: this.activeStrokeColor,
          strokeStyle: this.activeStrokeStyle
        };
        break;
      }
      case "freehand": {
        if (this.freehandPoints.length < 3) break;
        partial = {
          tool: "freehand",
          points: [...this.freehandPoints],
          color: this.activeColor,
          strokeColor: this.activeStrokeColor,
          strokeStyle: this.activeStrokeStyle
        };
        break;
      }
    }

    if (partial && this.onDrawComplete) {
      this.onDrawComplete(partial);
    }
  }

  private translateAnnotation(ann: Annotation, dx: number, dy: number) {
    if (ann.x !== undefined) ann.x += dx;
    if (ann.y !== undefined) ann.y += dy;
    if (ann.x1 !== undefined) ann.x1 += dx;
    if (ann.y1 !== undefined) ann.y1 += dy;
    if (ann.x2 !== undefined) ann.x2 += dx;
    if (ann.y2 !== undefined) ann.y2 += dy;
    if (ann.points) ann.points = ann.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  }

  private drawPreview() {
    const { ctx, startX, startY, previewX, previewY } = this;
    ctx.save();
    ctx.translate(-this.scrollX, -this.scrollY);
    ctx.strokeStyle = this.activeStrokeColor;
    ctx.lineWidth = 2.5;

    switch (this.activeStrokeStyle) {
      case "dashed":
        ctx.setLineDash([8, 4]);
        break;
      case "dotted":
        ctx.setLineDash([2, 4]);
        break;
      default:
        ctx.setLineDash([6, 4]);
    }

    ctx.globalAlpha = 0.85;

    switch (this.activeTool) {
      case "rect": {
        const x = Math.min(startX, previewX);
        const y = Math.min(startY, previewY);
        const w = Math.abs(previewX - startX);
        const h = Math.abs(previewY - startY);
        if (this.activeFillColor !== "transparent") {
          ctx.fillStyle = this.activeFillColor;
          ctx.fillRect(x, y, w, h);
        }
        ctx.strokeRect(x, y, w, h);
        break;
      }
      case "circle": {
        const cx = (startX + previewX) / 2;
        const cy = (startY + previewY) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(previewX - startX) / 2, Math.abs(previewY - startY) / 2, 0, 0, Math.PI * 2);
        if (this.activeFillColor !== "transparent") {
          ctx.fillStyle = this.activeFillColor;
          ctx.fill();
        }
        ctx.stroke();
        break;
      }
      case "arrow": {
        this.drawArrow(ctx, startX, startY, previewX, previewY);
        break;
      }
      case "freehand": {
        if (this.freehandPoints.length < 2) break;
        ctx.setLineDash(this.activeStrokeStyle === "dashed" ? [8, 4] : this.activeStrokeStyle === "dotted" ? [2, 4] : []);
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

  private drawAnnotation(ann: Annotation, index: number) {
    const { ctx } = this;
    ctx.save();

    const strokeColor = ann.strokeColor || ann.color;
    const fillColor = ann.fillColor !== undefined ? ann.fillColor : ann.color + "22";
    const strokeStyle = ann.strokeStyle || "solid";

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;

    switch (strokeStyle) {
      case "dashed":
        ctx.setLineDash([8, 4]);
        break;
      case "dotted":
        ctx.setLineDash([2, 4]);
        break;
      default:
        ctx.setLineDash([]);
    }

    ctx.globalAlpha = 0.9;

    let pinX = 0;
    let pinY = 0;

    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          if (fillColor !== "transparent") {
            ctx.fillStyle = fillColor;
            ctx.fillRect(ann.x, ann.y, ann.width, ann.height);
          }
          ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
          pinX = ann.x; pinY = ann.y;
        }
        break;
      case "circle":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          const cx = ann.x + ann.width / 2;
          const cy = ann.y + ann.height / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, ann.width / 2, ann.height / 2, 0, 0, Math.PI * 2);
          if (fillColor !== "transparent") {
            ctx.fillStyle = fillColor;
            ctx.fill();
          }
          ctx.stroke();
          pinX = ann.x; pinY = ann.y;
        }
        break;
      case "arrow":
        if (ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
          this.drawArrow(ctx, ann.x1, ann.y1, ann.x2, ann.y2);
          pinX = ann.x1; pinY = ann.y1;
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
          pinX = ann.points[0].x; pinY = ann.points[0].y;
        }
        break;
    }

    if (this.showPins) this.drawPin(ann, index, pinX, pinY);
    ctx.restore();
  }

  private drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
    const headLen = 14;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  }

  /** Numbered badge that matches the panel order; severity tints the pin. */
  private drawPin(ann: Annotation, index: number, x: number, y: number) {
    const { ctx } = this;
    const severityColors: Record<string, string> = {
      critical: "#ef4444", major: "#f97316", minor: "#eab308",
    };
    const typeColors: Record<string, string> = {
      bug: "#ef4444", improvement: "#22c55e", question: "#eab308",
    };
    const badgeColor =
      (ann.severity && severityColors[ann.severity]) ||
      (ann.type && typeColors[ann.type]) ||
      ann.strokeColor || ann.color || "#2563eb";

    const r = 10;
    const cx = x + r;
    const cy = y - r - 2;
    const label = String(index + 1);

    ctx.save();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 0.5);
    ctx.restore();
  }

  private getAnnotationAtPoint(x: number, y: number): Annotation | null {
    for (let i = this.annotations.length - 1; i >= 0; i--) {
      const ann = this.annotations[i];
      if (this.isPointInAnnotation(x, y, ann)) {
        return ann;
      }
    }
    return null;
  }

  private isPointInAnnotation(x: number, y: number, ann: Annotation): boolean {
    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          return x >= ann.x && x <= ann.x + ann.width && y >= ann.y && y <= ann.y + ann.height;
        }
        break;
      case "circle":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          const cx = ann.x + ann.width / 2;
          const cy = ann.y + ann.height / 2;
          const rx = ann.width / 2;
          const ry = ann.height / 2;
          return ((x - cx) ** 2) / (rx ** 2) + ((y - cy) ** 2) / (ry ** 2) <= 1;
        }
        break;
      case "arrow":
        if (ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
          const dist = this.distanceToLineSegment(x, y, ann.x1, ann.y1, ann.x2, ann.y2);
          return dist < 10;
        }
        break;
      case "freehand":
        if (ann.points && ann.points.length > 1) {
          for (let i = 0; i < ann.points.length - 1; i++) {
            const dist = this.distanceToLineSegment(x, y, ann.points[i].x, ann.points[i].y, ann.points[i + 1].x, ann.points[i + 1].y);
            if (dist < 10) return true;
          }
        }
        break;
    }
    return false;
  }

  private distanceToLineSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const A = px - x1;
    const B = py - y1;
    const C = x2 - x1;
    const D = y2 - y1;
    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;
    if (lenSq !== 0) param = dot / lenSq;
    let xx, yy;
    if (param < 0) {
      xx = x1;
      yy = y1;
    } else if (param > 1) {
      xx = x2;
      yy = y2;
    } else {
      xx = x1 + param * C;
      yy = y1 + param * D;
    }
    const dx = px - xx;
    const dy = py - yy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private getResizeHandle(x: number, y: number, ann: Annotation): string | null {
    const handleSize = 8;

    if (ann.tool === "rect" || ann.tool === "circle") {
      if (ann.x === undefined || ann.y === undefined || !ann.width || !ann.height) return null;

      const x1 = ann.x;
      const y1 = ann.y;
      const x2 = ann.x + ann.width;
      const y2 = ann.y + ann.height;
      const cx = ann.x + ann.width / 2;
      const cy = ann.y + ann.height / 2;

      if (Math.abs(x - x1) < handleSize && Math.abs(y - y1) < handleSize) return "nw";
      if (Math.abs(x - x2) < handleSize && Math.abs(y - y1) < handleSize) return "ne";
      if (Math.abs(x - x1) < handleSize && Math.abs(y - y2) < handleSize) return "sw";
      if (Math.abs(x - x2) < handleSize && Math.abs(y - y2) < handleSize) return "se";

      if (Math.abs(x - cx) < handleSize && Math.abs(y - y1) < handleSize) return "n";
      if (Math.abs(x - cx) < handleSize && Math.abs(y - y2) < handleSize) return "s";
      if (Math.abs(x - x1) < handleSize && Math.abs(y - cy) < handleSize) return "w";
      if (Math.abs(x - x2) < handleSize && Math.abs(y - cy) < handleSize) return "e";
    } else if (ann.tool === "arrow") {
      if (ann.x1 === undefined || ann.y1 === undefined || ann.x2 === undefined || ann.y2 === undefined) return null;

      if (Math.abs(x - ann.x1) < handleSize && Math.abs(y - ann.y1) < handleSize) return "start";
      if (Math.abs(x - ann.x2) < handleSize && Math.abs(y - ann.y2) < handleSize) return "end";
    }

    return null;
  }

  private getResizeCursor(handle: string): string {
    const cursors: Record<string, string> = {
      nw: "nw-resize", ne: "ne-resize", sw: "sw-resize", se: "se-resize",
      n: "n-resize", s: "s-resize", w: "w-resize", e: "e-resize",
      start: "move", end: "move"
    };
    return cursors[handle] || "default";
  }

  private performResize(mx: number, my: number) {
    if (!this.selectedAnnotation || !this.resizeHandle) return;

    const ann = this.selectedAnnotation;
    const dx = mx - this.startX;
    const dy = my - this.startY;

    if (ann.tool === "rect" || ann.tool === "circle") {
      if (ann.x === undefined || ann.y === undefined || !ann.width || !ann.height) return;

      const origX = ann.x;
      const origY = ann.y;
      const origW = ann.width;
      const origH = ann.height;

      switch (this.resizeHandle) {
        case "nw":
          ann.x = origX + dx;
          ann.y = origY + dy;
          ann.width = origW - dx;
          ann.height = origH - dy;
          break;
        case "ne":
          ann.y = origY + dy;
          ann.width = origW + dx;
          ann.height = origH - dy;
          break;
        case "sw":
          ann.x = origX + dx;
          ann.width = origW - dx;
          ann.height = origH + dy;
          break;
        case "se":
          ann.width = origW + dx;
          ann.height = origH + dy;
          break;
        case "n":
          ann.y = origY + dy;
          ann.height = origH - dy;
          break;
        case "s":
          ann.height = origH + dy;
          break;
        case "w":
          ann.x = origX + dx;
          ann.width = origW - dx;
          break;
        case "e":
          ann.width = origW + dx;
          break;
      }

      if (ann.width < 10) {
        ann.width = 10;
        if (this.resizeHandle.includes("w")) ann.x = origX + origW - 10;
      }
      if (ann.height < 10) {
        ann.height = 10;
        if (this.resizeHandle.includes("n")) ann.y = origY + origH - 10;
      }

      this.startX = mx;
      this.startY = my;
    } else if (ann.tool === "arrow") {
      if (this.resizeHandle === "start" && ann.x1 !== undefined && ann.y1 !== undefined) {
        ann.x1 += dx;
        ann.y1 += dy;
        this.startX = mx;
        this.startY = my;
      } else if (this.resizeHandle === "end" && ann.x2 !== undefined && ann.y2 !== undefined) {
        ann.x2 += dx;
        ann.y2 += dy;
        this.startX = mx;
        this.startY = my;
      }
    }
  }

  private drawSelectionAndHandles() {
    if (!this.selectedAnnotation) return;

    const ann = this.selectedAnnotation;
    const { ctx } = this;
    ctx.save();

    ctx.strokeStyle = "#63b3ff";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    if (ann.tool === "rect" && ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
      ctx.strokeRect(ann.x - 2, ann.y - 2, ann.width + 4, ann.height + 4);
      this.drawRectHandles(ann.x, ann.y, ann.width, ann.height);
    } else if (ann.tool === "circle" && ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
      const cx = ann.x + ann.width / 2;
      const cy = ann.y + ann.height / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, ann.width / 2 + 2, ann.height / 2 + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      this.drawRectHandles(ann.x, ann.y, ann.width, ann.height);
    } else if (ann.tool === "arrow" && ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
      this.drawHandle(ann.x1, ann.y1);
      this.drawHandle(ann.x2, ann.y2);
    }

    ctx.restore();
  }

  private drawRectHandles(x: number, y: number, w: number, h: number) {
    const x1 = x;
    const y1 = y;
    const x2 = x + w;
    const y2 = y + h;
    const cx = x + w / 2;
    const cy = y + h / 2;

    this.drawHandle(x1, y1);
    this.drawHandle(x2, y1);
    this.drawHandle(x1, y2);
    this.drawHandle(x2, y2);

    this.drawHandle(cx, y1);
    this.drawHandle(cx, y2);
    this.drawHandle(x1, cy);
    this.drawHandle(x2, cy);
  }

  private drawHandle(x: number, y: number) {
    const { ctx } = this;
    const size = 6;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#63b3ff";
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    ctx.strokeRect(x - size / 2, y - size / 2, size, size);
  }

  redraw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw everything translated by the current scroll so document-space
    // marks render at the correct on-screen position.
    ctx.save();
    ctx.translate(-this.scrollX, -this.scrollY);
    this.annotations.forEach((ann, i) => this.drawAnnotation(ann, i));
    this.drawSelectionAndHandles();
    ctx.restore();
  }
}

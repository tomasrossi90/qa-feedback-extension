import { Annotation } from "../types";

export async function exportPNG(annotations: Annotation[]): Promise<void> {
  const dataUrl = await captureScreenshot();
  if (!dataUrl) {
    alert("Could not capture screenshot. Make sure the page is in focus and try again.");
    return;
  }

  const img = new Image();
  img.src = dataUrl;
  await new Promise((res) => (img.onload = res));

  // Render at device pixel ratio for a crisp shareable image.
  const dpr = window.devicePixelRatio || 1;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);

  // The screenshot already covers the visible viewport — draw it to fill.
  ctx.drawImage(img, 0, 0, vw, vh);

  // Annotations are stored in document space; convert to viewport space.
  drawAnnotationsOnCanvas(ctx, annotations, window.scrollX, window.scrollY);

  const link = document.createElement("a");
  link.download = `qa-feedback-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export async function exportPDF(annotations: Annotation[]): Promise<void> {
  const dataUrl = await captureScreenshot();

  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [window.innerWidth, window.innerHeight] });

  // Page 1: annotated screenshot
  if (dataUrl) {
    const img = new Image();
    img.src = dataUrl;
    await new Promise((res) => (img.onload = res));

    const dpr = window.devicePixelRatio || 1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.drawImage(img, 0, 0, vw, vh);
    drawAnnotationsOnCanvas(ctx, annotations, window.scrollX, window.scrollY);
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, vw, vh);
  }

  // Page 2: issues list
  pdf.addPage();
  const pageW = pdf.internal.pageSize.getWidth();
  let y = 40;

  pdf.setFillColor(17, 24, 39);
  pdf.rect(0, 0, pageW, pdf.internal.pageSize.getHeight(), "F");

  pdf.setFontSize(20);
  pdf.setTextColor(249, 250, 251);
  pdf.text("QA Feedback Report", 40, y);
  y += 10;

  pdf.setFontSize(10);
  pdf.setTextColor(107, 114, 128);
  pdf.text(`Page: ${window.location.href}`, 40, y + 10);
  pdf.text(`Generated: ${new Date().toLocaleString()}`, 40, y + 22);
  pdf.text(`Viewport: ${window.innerWidth} × ${window.innerHeight}`, 40, y + 34);
  pdf.text(`Total annotations: ${annotations.length}`, 40, y + 46);
  y += 62;

  if (annotations.length === 0) {
    pdf.setFontSize(12);
    pdf.setTextColor(107, 114, 128);
    pdf.text("No annotations found.", 40, y);
  } else {
    const typeColors: Record<string, number[]> = {
      bug: [239, 68, 68],
      improvement: [34, 197, 94],
      question: [234, 179, 8],
    };
    const severityColors: Record<string, number[]> = {
      critical: [239, 68, 68],
      major: [249, 115, 22],
      minor: [234, 179, 8],
    };

    annotations.forEach((ann, i) => {
      if (y > pdf.internal.pageSize.getHeight() - 60) {
        pdf.addPage();
        pdf.setFillColor(17, 24, 39);
        pdf.rect(0, 0, pageW, pdf.internal.pageSize.getHeight(), "F");
        y = 40;
      }

      // Numbered badge (matches on-image pins)
      const badge =
        (ann.severity && severityColors[ann.severity]) ||
        (ann.type && typeColors[ann.type]) ||
        [37, 99, 235];
      pdf.setFillColor(badge[0], badge[1], badge[2]);
      pdf.circle(50, y, 9, "F");
      pdf.setFontSize(10);
      pdf.setTextColor(255, 255, 255);
      pdf.text(String(i + 1), 50, y + 3.5, { align: "center" });

      // Type / severity tags
      pdf.setFontSize(9);
      pdf.setTextColor(209, 213, 219);
      const tags: string[] = [];
      if (ann.type) tags.push(ann.type.toUpperCase());
      if (ann.severity) tags.push(ann.severity.toUpperCase());
      tags.push(ann.tool);
      pdf.text(tags.join(" · "), 68, y + 3.5);

      y += 16;
      pdf.setFontSize(10);
      pdf.setTextColor(249, 250, 251);
      const comment = ann.comment || "(no comment)";
      const lines = pdf.splitTextToSize(comment, pageW - 100);
      pdf.text(lines, 68, y);
      y += lines.length * 12 + 8;

      pdf.setDrawColor(60, 70, 90);
      pdf.line(40, y, pageW - 40, y);
      y += 12;
    });
  }

  pdf.save(`qa-report-${Date.now()}.pdf`);
}

function captureScreenshot(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "CAPTURE_SCREENSHOT" }, (response) => {
      resolve(response?.dataUrl ?? null);
    });
  });
}

function drawAnnotationsOnCanvas(
  ctx: CanvasRenderingContext2D,
  annotations: Annotation[],
  offsetX = 0,
  offsetY = 0,
) {
  const typeColors: Record<string, string> = { bug: "#ef4444", improvement: "#22c55e", question: "#eab308" };
  const severityColors: Record<string, string> = { critical: "#ef4444", major: "#f97316", minor: "#eab308" };
  // Match the on-screen "show number pins" preference.
  const showPins = (() => {
    try { return localStorage.getItem("qa-show-pins") !== "false"; } catch { return true; }
  })();

  annotations.forEach((ann, index) => {
    // Convert document coords → viewport coords for this capture.
    const ox = offsetX;
    const oy = offsetY;

    const strokeColor = ann.strokeColor || ann.color;
    const fillColor = ann.fillColor !== undefined && ann.fillColor !== "transparent"
      ? ann.fillColor
      : (ann.fillColor === "transparent" ? null : (ann.color + "33"));
    const strokeStyle = ann.strokeStyle || "solid";

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(strokeStyle === "dashed" ? [8, 4] : strokeStyle === "dotted" ? [2, 4] : []);
    ctx.globalAlpha = 0.9;

    let pinX = 0;
    let pinY = 0;

    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          const x = ann.x - ox, yy = ann.y - oy;
          if (fillColor) { ctx.fillStyle = fillColor; ctx.fillRect(x, yy, ann.width, ann.height); }
          ctx.strokeRect(x, yy, ann.width, ann.height);
          pinX = x; pinY = yy;
        }
        break;
      case "circle":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          const x = ann.x - ox, yy = ann.y - oy;
          ctx.beginPath();
          ctx.ellipse(x + ann.width / 2, yy + ann.height / 2, ann.width / 2, ann.height / 2, 0, 0, Math.PI * 2);
          if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
          ctx.stroke();
          pinX = x; pinY = yy;
        }
        break;
      case "arrow":
        if (ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
          const x1 = ann.x1 - ox, y1 = ann.y1 - oy, x2 = ann.x2 - ox, y2 = ann.y2 - oy;
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const hl = 14;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - hl * Math.cos(angle - Math.PI / 6), y2 - hl * Math.sin(angle - Math.PI / 6));
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - hl * Math.cos(angle + Math.PI / 6), y2 - hl * Math.sin(angle + Math.PI / 6));
          ctx.stroke();
          pinX = x1; pinY = y1;
        }
        break;
      case "freehand":
        if (ann.points && ann.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ann.points[0].x - ox, ann.points[0].y - oy);
          ann.points.forEach((p) => ctx.lineTo(p.x - ox, p.y - oy));
          ctx.stroke();
          pinX = ann.points[0].x - ox; pinY = ann.points[0].y - oy;
        }
        break;
    }

    // Numbered pin badge (matches the panel + PDF list)
    if (showPins) {
      const badgeColor =
        (ann.severity && severityColors[ann.severity]) ||
        (ann.type && typeColors[ann.type]) ||
        strokeColor || "#2563eb";
      const r = 10;
      const cx = pinX + r;
      const cy = pinY - r - 2;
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
      ctx.font = "bold 11px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(index + 1), cx, cy + 0.5);
    }

    ctx.restore();
  });
}

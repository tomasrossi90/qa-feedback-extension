import { Annotation } from "../types";

export async function exportPNG(annotations: Annotation[]): Promise<void> {
  // Capture page screenshot
  const dataUrl = await captureScreenshot();
  if (!dataUrl) {
    alert("Could not capture screenshot.");
    return;
  }

  const img = new Image();
  img.src = dataUrl;
  await new Promise((res) => (img.onload = res));

  const canvas = document.createElement("canvas");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext("2d")!;

  // Draw page screenshot scaled to viewport
  const scaleX = window.innerWidth / img.naturalWidth;
  const scaleY = window.innerHeight / img.naturalHeight;
  const scale = Math.min(scaleX, scaleY);
  ctx.drawImage(img, 0, 0, img.naturalWidth * scale, img.naturalHeight * scale);

  // Draw annotations on top
  drawAnnotationsOnCanvas(ctx, annotations);

  // Download
  const link = document.createElement("a");
  link.download = `qa-feedback-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export async function exportPDF(annotations: Annotation[]): Promise<void> {
  const dataUrl = await captureScreenshot();

  // Dynamically import jspdf to keep bundle manageable
  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [window.innerWidth, window.innerHeight] });

  // Page 1: annotated screenshot
  if (dataUrl) {
    const img = new Image();
    img.src = dataUrl;
    await new Promise((res) => (img.onload = res));

    // Draw on canvas for overlay
    const canvas = document.createElement("canvas");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d")!;
    const scale = Math.min(window.innerWidth / img.naturalWidth, window.innerHeight / img.naturalHeight);
    ctx.drawImage(img, 0, 0, img.naturalWidth * scale, img.naturalHeight * scale);
    drawAnnotationsOnCanvas(ctx, annotations);
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, window.innerWidth, window.innerHeight);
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
  pdf.text(`Total annotations: ${annotations.length}`, 40, y + 34);
  y += 50;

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

    annotations.forEach((ann, i) => {
      if (y > pdf.internal.pageSize.getHeight() - 60) {
        pdf.addPage();
        pdf.setFillColor(17, 24, 39);
        pdf.rect(0, 0, pageW, pdf.internal.pageSize.getHeight(), "F");
        y = 40;
      }

      const tc = typeColors[ann.type] ?? [99, 179, 255];
      pdf.setFillColor(tc[0], tc[1], tc[2]);
      pdf.roundedRect(40, y - 6, 60, 14, 3, 3, "F");
      pdf.setFontSize(9);
      pdf.setTextColor(255, 255, 255);
      pdf.text(ann.type.toUpperCase(), 70, y + 4, { align: "center" });

      pdf.setFontSize(10);
      pdf.setTextColor(209, 213, 219);
      const toolLabel = `[${ann.tool}] ${i + 1}`;
      pdf.text(toolLabel, 110, y + 4);

      y += 18;
      pdf.setFontSize(10);
      pdf.setTextColor(249, 250, 251);
      const comment = ann.comment || "(no comment)";
      const lines = pdf.splitTextToSize(comment, pageW - 80);
      pdf.text(lines, 50, y);
      y += lines.length * 12 + 8;

      pdf.setDrawColor(255, 255, 255, 0.1);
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

function drawAnnotationsOnCanvas(ctx: CanvasRenderingContext2D, annotations: Annotation[]) {
  const typeColors: Record<string, string> = { bug: "#ef4444", improvement: "#22c55e", question: "#eab308" };

  for (const ann of annotations) {
    ctx.save();
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;

    switch (ann.tool) {
      case "rect":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          ctx.fillStyle = ann.color + "33";
          ctx.fillRect(ann.x, ann.y, ann.width, ann.height);
          ctx.strokeRect(ann.x, ann.y, ann.width, ann.height);
        }
        break;
      case "circle":
        if (ann.x !== undefined && ann.y !== undefined && ann.width && ann.height) {
          ctx.beginPath();
          ctx.ellipse(ann.x + ann.width / 2, ann.y + ann.height / 2, ann.width / 2, ann.height / 2, 0, 0, Math.PI * 2);
          ctx.fillStyle = ann.color + "33";
          ctx.fill();
          ctx.stroke();
        }
        break;
      case "arrow":
        if (ann.x1 !== undefined && ann.y1 !== undefined && ann.x2 !== undefined && ann.y2 !== undefined) {
          const angle = Math.atan2(ann.y2 - ann.y1, ann.x2 - ann.x1);
          const hl = 14;
          ctx.beginPath();
          ctx.moveTo(ann.x1, ann.y1);
          ctx.lineTo(ann.x2, ann.y2);
          ctx.moveTo(ann.x2, ann.y2);
          ctx.lineTo(ann.x2 - hl * Math.cos(angle - Math.PI / 6), ann.y2 - hl * Math.sin(angle - Math.PI / 6));
          ctx.moveTo(ann.x2, ann.y2);
          ctx.lineTo(ann.x2 - hl * Math.cos(angle + Math.PI / 6), ann.y2 - hl * Math.sin(angle + Math.PI / 6));
          ctx.stroke();
        }
        break;
      case "freehand":
        if (ann.points && ann.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ann.points[0].x, ann.points[0].y);
          ann.points.forEach((p) => ctx.lineTo(p.x, p.y));
          ctx.stroke();
        }
        break;
    }

    // Type badge
    const labelColor = typeColors[ann.type] ?? "#63b3ff";
    ctx.fillStyle = labelColor + "dd";
    const lx = (ann.x ?? ann.x1 ?? ann.points?.[0]?.x ?? 0);
    const ly = (ann.y ?? ann.y1 ?? ann.points?.[0]?.y ?? 0) - 4;
    ctx.font = "bold 10px Arial";
    const tw = ctx.measureText(ann.type.toUpperCase()).width + 10;
    ctx.beginPath();
    ctx.roundRect(lx, ly - 14, tw, 14, 3);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(ann.type.toUpperCase(), lx + 5, ly - 3);

    ctx.restore();
  }
}

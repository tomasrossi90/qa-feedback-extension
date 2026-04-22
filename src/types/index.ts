export type AnnotationType = "bug" | "improvement" | "question";
export type ToolType =
  | "select"
  | "rect"
  | "circle"
  | "arrow"
  | "freehand"
  | "inspect"
  | "colorpicker"
  | "measure";
export type StrokeStyle = "solid" | "dashed" | "dotted";

export interface Point {
  x: number;
  y: number;
}

export interface Annotation {
  id: string;
  tool: "rect" | "circle" | "arrow" | "freehand";
  type?: AnnotationType;
  color: string; // kept for backward compatibility
  fillColor?: string;
  strokeColor: string;
  strokeStyle: StrokeStyle;
  comment: string;
  // rect / circle
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  // arrow
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  // freehand
  points?: Point[];
  // metadata
  createdAt: number;
  pageUrl: string;
}

export interface InspectResult {
  tagName: string;
  id: string;
  className: string;
  backgroundColor: string;
  color: string;
  fontSize: string;
  fontFamily: string;
  fontWeight: string;
  lineHeight: string;
  padding: string;
  margin: string;
  width: string;
  height: string;
  borderRadius: string;
  opacity: string;
  x: number;
  y: number;
}

export interface ColorResult {
  hex: string;
  rgb: string;
  hsl: string;
  r: number;
  g: number;
  b: number;
}

export interface MeasureResult {
  dx: number;
  dy: number;
  distance: number;
}

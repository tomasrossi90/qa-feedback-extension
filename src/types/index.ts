export type AnnotationType = "bug" | "improvement" | "question";
export type Severity = "critical" | "major" | "minor";
export type ToolType =
  | "select"
  | "rect"
  | "circle"
  | "arrow"
  | "freehand"
  | "inspect"
  | "colorpicker"
  | "measure"
  | "typography"
  | "coloreditor";
export type StrokeStyle = "solid" | "dashed" | "dotted";

export interface Point {
  x: number;
  y: number;
}

export interface Annotation {
  id: string;
  tool: "rect" | "circle" | "arrow" | "freehand";
  type?: AnnotationType;
  severity?: Severity;
  color: string; // kept for backward compatibility
  fillColor?: string;
  strokeColor: string;
  strokeStyle: StrokeStyle;
  comment: string;
  // NOTE: all geometry below is stored in DOCUMENT coordinates
  // (clientX + window.scrollX, clientY + window.scrollY) so marks stay
  // anchored to page content while scrolling. The canvas translates by
  // the current scroll offset at draw time.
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

export interface TypographyResult {
  tagName: string;
  sample: string;
  fontFamily: string;
  fontStack: string;
  fontSizePx: string;
  fontSizeRem: string;
  fontWeight: string;
  fontWeightName: string;
  fontStyle: string;
  lineHeight: string;
  letterSpacing: string;
  textTransform: string;
  textAlign: string;
  textDecoration: string;
  color: string;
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

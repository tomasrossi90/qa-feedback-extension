import { Annotation } from "../types";

// Per-URL key so marks restore on the page they were made on and don't
// bleed across different pages in the same tab.
const STORAGE_PREFIX = "qa_annotations::";
const HISTORY_CAP = 50;

function storageKey(): string {
  try {
    return STORAGE_PREFIX + location.origin + location.pathname;
  } catch {
    return STORAGE_PREFIX + "unknown";
  }
}

export class AnnotationStore {
  private annotations: Annotation[] = [];
  private listeners: Array<() => void> = [];
  private history: Annotation[][] = [];
  private future: Annotation[][] = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      const raw = localStorage.getItem(storageKey());
      this.annotations = raw ? JSON.parse(raw) : [];
    } catch {
      this.annotations = [];
    }
  }

  private save() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(this.annotations));
    } catch {
      // Ignore storage errors (quota, disabled storage, etc.)
    }
  }

  /** Deep-clone current state onto the undo stack. Call before a mutation. */
  snapshot() {
    this.history.push(this.annotations.map((a) => ({ ...a })));
    if (this.history.length > HISTORY_CAP) this.history.shift();
    this.future = []; // any new action invalidates the redo stack
  }

  add(annotation: Annotation) {
    this.snapshot();
    this.annotations.push(annotation);
    this.save();
    this.notify();
  }

  /** Mutate-in-place update used during drag/resize — does NOT snapshot. */
  update(annotation: Annotation) {
    const index = this.annotations.findIndex((a) => a.id === annotation.id);
    if (index !== -1) {
      this.annotations[index] = annotation;
      this.save();
      this.notify();
    }
  }

  remove(id: string) {
    this.snapshot();
    this.annotations = this.annotations.filter((a) => a.id !== id);
    this.save();
    this.notify();
  }

  getAll(): Annotation[] {
    return [...this.annotations];
  }

  count(): number {
    return this.annotations.length;
  }

  clear() {
    if (this.annotations.length === 0) return;
    this.snapshot();
    this.annotations = [];
    this.save();
    this.notify();
  }

  canUndo(): boolean {
    return this.history.length > 0;
  }

  canRedo(): boolean {
    return this.future.length > 0;
  }

  undo(): boolean {
    const prev = this.history.pop();
    if (!prev) return false;
    this.future.push(this.annotations.map((a) => ({ ...a })));
    this.annotations = prev;
    this.save();
    this.notify();
    return true;
  }

  redo(): boolean {
    const next = this.future.pop();
    if (!next) return false;
    this.history.push(this.annotations.map((a) => ({ ...a })));
    this.annotations = next;
    this.save();
    this.notify();
    return true;
  }

  subscribe(fn: () => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }
}

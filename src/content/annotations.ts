import { Annotation } from "../types";

const STORAGE_KEY = "qa_annotations";

export class AnnotationStore {
  private annotations: Annotation[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      this.annotations = raw ? JSON.parse(raw) : [];
    } catch {
      this.annotations = [];
    }
  }

  private save() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.annotations));
    } catch {
      // Ignore storage errors
    }
  }

  add(annotation: Annotation) {
    this.annotations.push(annotation);
    this.save();
    this.notify();
  }

  update(annotation: Annotation) {
    const index = this.annotations.findIndex((a) => a.id === annotation.id);
    if (index !== -1) {
      this.annotations[index] = annotation;
      this.save();
      this.notify();
    }
  }

  remove(id: string) {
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
    this.annotations = [];
    this.save();
    this.notify();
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

import { create } from "zustand";

export type ToastTone = "info" | "success" | "warning" | "error";

interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
  description?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => get().dismiss(id), 4500);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Convenience helper — call from anywhere, no hook required. */
export const toast = {
  success: (message: string, description?: string) =>
    useToastStore.getState().push({ message, description, tone: "success" }),
  info: (message: string, description?: string) =>
    useToastStore.getState().push({ message, description, tone: "info" }),
  warning: (message: string, description?: string) =>
    useToastStore.getState().push({ message, description, tone: "warning" }),
  error: (message: string, description?: string) =>
    useToastStore.getState().push({ message, description, tone: "error" }),
};

export interface ToastInput {
  title: string;
  description?: string;
  /** ms until auto-dismiss; default 5000, `Infinity` disables the timer. */
  duration?: number;
  action?: { label: string; onClick: () => void };
}

export interface Toaster {
  show(input: ToastInput): HTMLElement;
  region: HTMLElement;
}

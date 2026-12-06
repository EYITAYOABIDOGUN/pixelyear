import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Logo } from '../ui/Logo';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('PixelYear hit an unexpected error', error, info);
  }

  override render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <Logo size={48} />
        <h1 className="mt-5 text-2xl font-extrabold">A square went missing</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Something broke while drawing the app. Your entries are still stored on this device — reload to try again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex min-h-12 items-center rounded-2xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-soft"
        >
          Reload PixelYear
        </button>
        <p className="mt-4 max-w-sm break-words text-[11px] text-muted">{this.state.error.message}</p>
      </div>
    );
  }
}

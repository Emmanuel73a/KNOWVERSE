import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('KNOWVERSE boundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] p-6">
          <div className="max-w-lg w-full border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-8 shadow-sm">
            <p className="text-xs font-mono tracking-wider uppercase text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
              Application Notice
            </p>
            <h1 className="font-serif text-2xl font-medium mb-3">Something interrupted this view</h1>
            <p className="text-sm leading-relaxed text-[#4E5D57] dark:text-[#9EB0A8] mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="kv-btn-primary px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
            >
              Reload KNOWVERSE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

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
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] p-6">
          <div className="max-w-lg w-full border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-8">
            <p className="text-xs font-mono tracking-wider uppercase text-[#525B6B] dark:text-[#9BA3B0] mb-3">
              Application Notice
            </p>
            <h1 className="font-serif text-2xl font-medium mb-3">Something interrupted this view</h1>
            <p className="text-sm leading-relaxed text-[#525B6B] dark:text-[#9BA3B0] mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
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

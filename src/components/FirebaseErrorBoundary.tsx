import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('BuildMode boundary caught error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0F14] p-6 text-[#F2F6FA]">
          <div className="w-full max-w-md rounded-2xl border border-[#222D3C] bg-[#141B24] p-6 text-center">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#93A4B8]">
              Your locally saved workouts remain safe. Reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bm-btn-primary mt-5 min-h-[42px] rounded-lg px-5 text-sm font-semibold"
            >
              Reload BUILDPLAN
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

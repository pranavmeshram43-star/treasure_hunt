import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(readable) as { error?: string; operationType?: string; path?: string };
      if (parsed && parsed.error) {
        readable = `Database permission or connectivity error (${parsed.operationType || 'read'} on ${
          parsed.path || 'resource'
        }): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  override componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F7F3] text-[#24364B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#24364B]/15 rounded-xl p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <ShieldAlert className="w-6 h-6 text-[#D6A84F] shrink-0" />
              <h1 className="text-xl font-semibold text-[#24364B]">Application Notice</h1>
            </div>
            <p className="text-sm text-[#24364B]/80 leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#24364B] text-[#F7F7F3] text-sm font-medium rounded-lg hover:bg-[#1B2939] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

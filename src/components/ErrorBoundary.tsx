import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while rendering this view.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAF7] px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#DCE1DA] p-8">
            <p className="text-xs font-mono text-[#A67B1B] tracking-wide mb-2">
              DILSE Smart Learning
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#0D3B26] mb-3">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#4A5952] mb-6 leading-relaxed">
              Please reload the page to return safely to your learning workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium hover:bg-[#082618] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

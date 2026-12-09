import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('RhythmicTunes caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D0E11] text-[#F4F4F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#16181E] border border-white/10 rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-xl font-semibold text-[#F4F4F6]">
              Something interrupted playback
            </h1>
            <p className="text-sm text-[#9BA1AE] leading-relaxed">
              We hit an unexpected issue while syncing your library. Reload to resume listening.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-lg bg-[#E5953A] text-[#111215] text-sm font-semibold hover:bg-[#F2AD58] transition-colors cursor-pointer"
            >
              Reload RhythmicTunes
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

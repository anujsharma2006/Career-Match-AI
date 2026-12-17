import React, { Component, useEffect, useState } from 'react';

export function useWebGLAndMotion() {
  const [state, setState] = useState<{
    supported: boolean;
    reducedMotion: boolean;
    isMobile: boolean;
  }>({
    supported: true,
    reducedMotion: false,
    isMobile: false,
  });

  useEffect(() => {
    let supported = false;
    try {
      const canvas = document.createElement('canvas');
      supported = Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
    } catch {
      supported = false;
    }

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isMobile = window.innerWidth < 768;

    const onResize = () => {
      setState((prev) => ({ ...prev, isMobile: window.innerWidth < 768 }));
    };
    setState({ supported, reducedMotion, isMobile });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return state;
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function Safe3DContainer({
  fallback,
  children,
}: {
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  const { supported, reducedMotion } = useWebGLAndMotion();
  if (!supported || reducedMotion) {
    return <>{fallback}</>;
  }
  return <CanvasErrorBoundary fallback={fallback}>{children}</CanvasErrorBoundary>;
}

export function StaticNeuralFallback({ label = 'AI Neural Match Engine' }: { label?: string }) {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className="w-56 h-56 rounded-full border border-blue-400/30 flex items-center justify-center relative"
        style={{
          background:
            'radial-gradient(circle at 35% 30%, rgba(96,165,250,0.35), rgba(139,92,246,0.18) 55%, rgba(7,11,20,0.9) 85%)',
          boxShadow: '0 0 60px -12px rgba(59, 130, 246, 0.45)',
        }}
      >
        <div className="w-40 h-40 rounded-full border border-cyan-400/25 flex items-center justify-center">
          <div className="w-24 h-24 rounded-full border border-violet-400/40 bg-blue-500/10 flex items-center justify-center">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-blue-300 text-center px-2">
              {label}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Component, type ErrorInfo, type ReactNode } from 'react';

declare const __RETAILOS_BUILD_ID__: string;

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error) => void;
};

type State = { hasError: boolean };

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RetailOS] React render failure:', error, info.componentStack);
    this.props.onError?.(error);
    if (document.documentElement.dataset.retailosBootHealthy !== 'true' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.controller?.postMessage({
        type: 'APP_BOOT_FAILED',
        buildId: __RETAILOS_BUILD_ID__,
      });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <main role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
          <section>
            <h1>RetailOS gặp sự cố</h1>
            <p>Giao diện không thể tải đầy đủ. Hãy tải lại ứng dụng để tiếp tục.</p>
            <button type="button" onClick={() => window.location.reload()}>Tải lại ứng dụng</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

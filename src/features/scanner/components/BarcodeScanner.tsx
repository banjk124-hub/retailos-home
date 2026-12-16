import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties } from 'react';
import '../barcode-scanner-presentation.css';
import '../scanner-shared-controls.css';
import type { ScannerLifecycleEvent } from '../../../platform/scanner/contracts';
import { AlertTriangle, Flashlight, FlashlightOff, X } from 'lucide-react';
import type { CameraLeaseRequest } from '../../../shared/services/cameraSession';
import type { MotionOrigin } from '../../../shared/motion';
import { useScannerEngine, type ScannerMode } from '../hooks/useScannerEngine';
import { useScannerViewportStyle } from '../hooks/useScannerViewportStyle';
import { captureScannerPreviewFrame } from '../services/captureScannerPreviewFrame';
import { useScannerPreviewRegionBinding } from '../hooks/useScannerPreviewRegionBinding';

type ScannerTransitionStyle = CSSProperties & {
  '--scanner-origin-x': string;
  '--scanner-origin-y': string;
};

type Props = {
  onDetected: (value: string) => void;
  onClose: () => void;
  /** single closes through the caller after one result; continuous keeps decoding. */
  mode?: ScannerMode;
  scanCooldownMs?: number;
  cameraLeaseRequest?: CameraLeaseRequest | null;
  motionOrigin?: MotionOrigin | null;
};

/** Home's full-screen quick product lookup presentation; camera/decoder runtime is shared. */
export default function BarcodeScanner({
  onDetected,
  onClose,
  mode = 'single',
  scanCooldownMs = 700,
  cameraLeaseRequest = null,
  motionOrigin = null,
}: Props) {
  const [isClosing, setIsClosing] = useState(false);
  const reticleRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const [exitFrame, setExitFrame] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const exitMilestonesRef = useRef({ closeStarted: false, presentation: false, cameraLeaseReleased: false, disposed: false, completed: false });
  const tryCompleteClose = () => {
    const milestones = exitMilestonesRef.current;
    if (milestones.closeStarted && milestones.presentation && milestones.cameraLeaseReleased && milestones.disposed && !milestones.completed) {
      milestones.completed = true;
      onCloseRef.current();
    }
  };
  const handleLifecycleEvent = (event: ScannerLifecycleEvent) => {
    if (event.type === 'SESSION_CLOSE_STARTED') exitMilestonesRef.current.closeStarted = true;
    if (event.type === 'CAMERA_LEASE_RELEASED') exitMilestonesRef.current.cameraLeaseReleased = true;
    if (event.type === 'DISPOSED') exitMilestonesRef.current.disposed = true;
    tryCompleteClose();
  };
  const viewportStyle = useScannerViewportStyle();
  const finishClose = (event: AnimationEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || event.animationName !== 'scanner-home-close') return;
    exitMilestonesRef.current.presentation = true;
    tryCompleteClose();
  };
  const scanner = useScannerEngine({ onDetected: (value) => {
    if (mode === 'single') {
      setExitFrame(scanner.videoRef.current ? captureScannerPreviewFrame(scanner.videoRef.current) : null);
      setIsClosing(true);
    }
    onDetected(value);
  }, mode, scanCooldownMs, cameraLeaseRequest, lifecycleObserver: handleLifecycleEvent });
  useScannerPreviewRegionBinding({
    videoRef: scanner.videoRef,
    reticleRef,
    videoSurfaceKey: scanner.videoSurfaceKey,
    enabled: scanner.isScanning && !isClosing,
    onRegionChange: scanner.setScanRegion,
  });

  const transitionStyle: ScannerTransitionStyle = {
    '--scanner-origin-x': motionOrigin ? `${motionOrigin.x}px` : '50vw',
    '--scanner-origin-y': motionOrigin ? `${motionOrigin.y}px` : '50vh',
  };

  const handleClose = () => {
    if (isClosing) return;
    setExitFrame(scanner.videoRef.current ? captureScannerPreviewFrame(scanner.videoRef.current) : null);
    setIsClosing(true);
    void scanner.closeScanner();
  };
  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;

  // The scanner is a full-screen modal. Keep focus inside it until the camera
  // lifecycle and exit presentation both finish and the owner actually unmounts it.
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const selector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(selector) ?? []).filter((node) =>
      !node.closest('[inert], [hidden], [aria-hidden="true"]') && node.tabIndex >= 0
      && node.getAttribute('aria-disabled') !== 'true' && node.getClientRects().length > 0,
    );
    getFocusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = getFocusable();
      if (!nodes.length) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  return <section
    ref={dialogRef}
    tabIndex={-1}
    className={`barcode-scanner scanner-home-transition ${isClosing ? 'is-closing' : ''}`}
    style={{ ...transitionStyle, ...viewportStyle }}
    onAnimationEnd={finishClose}
    role="dialog"
    aria-modal="true"
    aria-labelledby="barcode-scanner-title"
    onPointerDown={() => { void scanner.prepareAudio(); }}
  >
    <div className="barcode-scanner-card">
      <div className={`barcode-scanner-view ${scanner.isPreviewReady ? 'has-preview' : ''} ${scanner.isScanning ? 'is-scanning' : ''}`}>
        <video key={scanner.videoSurfaceKey} ref={scanner.videoRef} muted playsInline autoPlay aria-label="Hình ảnh camera để tra cứu sản phẩm" />
        {exitFrame && <img className="barcode-scanner-exit-frame" src={exitFrame} alt="" aria-hidden="true" />}
        <header className="barcode-scanner-header">
          <div className="barcode-scanner-header-copy">
            <span>RETAILOS · TRA CỨU NHANH</span>
            <h2 id="barcode-scanner-title">Tra cứu sản phẩm</h2>
          </div>
          {scanner.torch.supported && <button
            className="scanner-torch-toggle"
            type="button"
            onClick={() => { void scanner.setTorchEnabled(!scanner.torch.enabled); }}
            disabled={scanner.torch.pending || isClosing}
            aria-label={`${scanner.torch.enabled ? 'Tắt đèn flash' : 'Bật đèn flash'}${scanner.torch.error ? `. ${scanner.torch.error}` : ''}`}
            aria-pressed={scanner.torch.enabled}
            title={scanner.torch.error ?? (scanner.torch.enabled ? 'Tắt đèn flash' : 'Bật đèn flash')}
          >
            {scanner.torch.enabled ? <FlashlightOff size={19} /> : <Flashlight size={19} />}
          </button>}
          <button className="barcode-scanner-close" type="button" onClick={handleClose} aria-label="Đóng tra cứu"><X size={20} /></button>
        </header>
        {scanner.isScanning && <div ref={reticleRef} className="barcode-scan-frame" aria-hidden="true"><i /></div>}
        {!scanner.isPreviewReady && scanner.error && <div className="barcode-scanner-placeholder"><AlertTriangle size={25} /><span>Camera chưa sẵn sàng</span></div>}
        {scanner.error && <div className="barcode-scanner-error-panel" role="alert"><span>{scanner.error}</span><button className="barcode-scanner-retry" type="button" onClick={() => { void scanner.startScanner(); }}>Thử lại</button></div>}
      </div>
    </div>
  </section>;
}

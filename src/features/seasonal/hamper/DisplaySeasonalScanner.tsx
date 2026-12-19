import { useEffect, useRef, useState, type AnimationEvent } from 'react';
import { useMotionState } from '../../../shared/motion';
import { AlertTriangle, Camera, Flashlight, FlashlightOff, X } from 'lucide-react';
import type { ScannerLifecycleEvent } from '../../../platform/scanner/contracts';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import type { CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { useScannerEngine } from '../../scanner/hooks/useScannerEngine';
import { useScannerPreviewRegionBinding } from '../../scanner/hooks/useScannerPreviewRegionBinding';
import { useScannerViewportStyle } from '../../scanner/hooks/useScannerViewportStyle';
import { captureScannerPreviewFrame } from '../../scanner/services/captureScannerPreviewFrame';
import './display-seasonal-scanner.css';

type Props = {
  platform: RetailPlatform;
  cameraLeaseRequest: CameraLeaseRequest | null;
  onDetected: (barcode: string) => void;
  onClose: () => void;
};

export function DisplaySeasonalScanner({ platform, cameraLeaseRequest, onDetected, onClose }: Props) {
  const { prefersReducedMotion } = useMotionState();
  const [isClosing, setIsClosing] = useState(false);
  const [exitFrame, setExitFrame] = useState<string | null>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const milestonesRef = useRef({ closeStarted: false, presentation: false, cameraLeaseReleased: false, disposed: false, completed: false });

  const tryCompleteClose = () => {
    const milestones = milestonesRef.current;
    if (milestones.closeStarted && milestones.presentation && milestones.cameraLeaseReleased && milestones.disposed && !milestones.completed) {
      milestones.completed = true;
      onCloseRef.current();
    }
  };

  const viewportStyle = useScannerViewportStyle();
  const scanner = useScannerEngine({
    onDetected: (value) => {
      setExitFrame(scanner.videoRef.current ? captureScannerPreviewFrame(scanner.videoRef.current) : null);
      setIsClosing(true);
      onDetected(value);
    },
    mode: 'single',
    cameraLeaseRequest,
    lifecycleObserver: (event: ScannerLifecycleEvent) => {
      if (event.type === 'SESSION_CLOSE_STARTED') milestonesRef.current.closeStarted = true;
      if (event.type === 'CAMERA_LEASE_RELEASED') milestonesRef.current.cameraLeaseReleased = true;
      if (event.type === 'DISPOSED') milestonesRef.current.disposed = true;
      tryCompleteClose();
    },
  });

  useScannerPreviewRegionBinding({
    videoRef: scanner.videoRef,
    reticleRef,
    videoSurfaceKey: scanner.videoSurfaceKey,
    enabled: scanner.isScanning && !isClosing,
    onRegionChange: scanner.setScanRegion,
  });

  const close = () => {
    if (isClosing) return;
    setExitFrame(scanner.videoRef.current ? captureScannerPreviewFrame(scanner.videoRef.current) : null);
    setIsClosing(true);
    void scanner.closeScanner();
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  const finishClose = (event: AnimationEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || event.animationName !== 'display-scanner-close') return;
    milestonesRef.current.presentation = true;
    tryCompleteClose();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const selector = 'button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(selector) ?? [])
      .filter((node) => !node.closest('[hidden], [aria-hidden="true"]') && node.getClientRects().length > 0);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = focusable();
      if (!nodes.length) { event.preventDefault(); dialog?.focus(); return; }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  useEffect(() => {
    if (!isClosing) return;
    const timeout = window.setTimeout(() => {
      milestonesRef.current.presentation = true;
      tryCompleteClose();
    }, prefersReducedMotion ? 0 : 420);
    return () => window.clearTimeout(timeout);
  }, [isClosing, prefersReducedMotion]);

  return (
    <section ref={dialogRef} tabIndex={-1} className={'display-seasonal-scanner display-seasonal-scanner--' + platform + (isClosing ? ' is-closing' : '')}
      style={viewportStyle} onAnimationEnd={finishClose} role="dialog" aria-modal="true"
      aria-labelledby="display-seasonal-scanner-title" data-scanner-platform={platform} onPointerDown={() => { void scanner.prepareAudio(); }}>
      <header className="display-seasonal-scanner__header">
        <div><span>HAMPER DISPLAY · PRODUCT IDENTIFICATION</span><h2 id="display-seasonal-scanner-title">Quét sản phẩm</h2><p>Đưa barcode vào vùng nhận diện</p></div>
        {scanner.torch.supported && <button type="button" className="display-seasonal-scanner__icon" onClick={() => { void scanner.setTorchEnabled(!scanner.torch.enabled); }}
          disabled={scanner.torch.pending || isClosing} aria-label={scanner.torch.enabled ? 'Tắt đèn flash' : 'Bật đèn flash'} aria-pressed={scanner.torch.enabled}>
          {scanner.torch.enabled ? <FlashlightOff size={19} /> : <Flashlight size={19} />}
        </button>}
        <button type="button" className="display-seasonal-scanner__icon" onClick={close} aria-label="Đóng máy quét"><X size={20} /></button>
      </header>
      <div className={'display-seasonal-scanner__preview' + (scanner.isPreviewReady ? ' has-preview' : '') + (scanner.isScanning ? ' is-scanning' : '')}>
        <video key={scanner.videoSurfaceKey} ref={scanner.videoRef} muted playsInline autoPlay aria-label="Camera quét barcode sản phẩm" />
        {exitFrame && <img className="display-seasonal-scanner__exit-frame" src={exitFrame} alt="" aria-hidden="true" />}
        {scanner.isScanning && <div ref={reticleRef} className="display-seasonal-scanner__reticle" aria-hidden="true"><i /></div>}
        {!scanner.isPreviewReady && scanner.isStarting && <div className="display-seasonal-scanner__message"><Camera size={19} /><span>Đang mở camera…</span></div>}
        {!scanner.isPreviewReady && scanner.error && <div className="display-seasonal-scanner__message is-error"><AlertTriangle size={19} /><span>Camera chưa sẵn sàng</span></div>}
      </div>
      <p className="display-seasonal-scanner__hint">Mã được giải mã sẽ mở trực tiếp thông tin sản phẩm. Không tự thêm vào Hamper.</p>
      {scanner.error && <div className="display-seasonal-scanner__error" role="alert"><span>{scanner.error}</span><button type="button" onClick={() => { void scanner.startScanner(); }}>Thử lại</button></div>}
      <button type="button" className="display-seasonal-scanner__close" onClick={close}>Đóng camera</button>
    </section>
  );
}

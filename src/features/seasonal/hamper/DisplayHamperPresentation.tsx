import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type Ref, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import './display-hamper-surface-tokens.css';
import { ArrowLeft, Barcode, ChevronRight, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import type { CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { DisplaySeasonalScanner } from './DisplaySeasonalScanner';
import { DisplayHamperDetailPresentation } from './DisplayHamperDetailPresentation';
import { DisplayHamperProductDetailContent } from './DisplayHamperProductDetailContent';
import './display-hamper-detail-platform.css';
import { DisplaySearchDesktopResult, DisplaySearchMobileResult } from './DisplayHamperSearchPresentation';
import { DisplayHamperSessionPresentation } from './DisplayHamperSessionPresentation';
import { DisplayHamperDecisionPresentation } from './DisplayHamperDecisionPresentation';
import type { ContextReviewProjection } from './contextReviewModel';
import type { DisplayContextWorkingState, DisplayGiftSetWorkingState } from './contextWorkingModel';
import type { ContextStockReview } from './contextStockReviewModel';
import type { HamperCommitReceipt } from './hamperCommitGateway';
import type { ContextMergeConflict } from './contextThreeWayMerge';
import { HamperReviewCustomerSection } from './HamperReviewCustomerSection';
import type { HamperReviewCustomerSelection } from './hamperCustomerGateway';
import type {
  DisplayProduct,
  DisplayWorkingLine,
  DisplayWorkingSession,
  DisplayWorkingState,
} from './displayHamperData';

/**
 * Compatibility renderer for the existing Hamper Display experience.
 * Desktop and Mobile have distinct presentation entry points below, but share
 * this renderer until each platform's view map is migrated in bounded slices.
 * Keeping this renderer shared preserves the current DOM, CSS and interaction contract.
 */
export interface DisplayHamperPresentationProps {
  workingStateReady: boolean;
  savingWorkingState: boolean;
  lines: DisplayWorkingLine[];
  context: DisplayContextWorkingState | null;
  activeGiftSet: DisplayGiftSetWorkingState | null;
  onCreateGiftSet: () => void;
  onSelectGiftSet: (giftSetId: string) => void;
  onRemoveGiftSet: (giftSetId: string) => void;
  onGiftSetQuantityChange: (giftSetId: string, quantity: number) => void;
  itemCount: number;
  total: number | null;
  requestBack: () => void;
  sessionSwitcherOpen: boolean;
  openSessionSwitcher: () => void | Promise<void>;
  savedSessions: DisplayWorkingSession[];
  interruptedWorking: DisplayWorkingState | null;
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  scannerAvailable: boolean;
  openScanner: () => void;
  scannerNotice: string;
  workingStateError: string;
  catalogMeta: { releaseId: string; snapshotDate: string } | null;
  catalogState: 'loading' | 'ready' | 'unavailable' | 'error';
  catalogError: string;
  loadCatalog: () => void | Promise<void>;
  results: DisplayProduct[];
  resultsRef: Ref<HTMLDivElement>;
  searchInputRef: Ref<HTMLInputElement>;
  openProductDetailFromResult: (product: DisplayProduct) => void;
  addProductToHamper: (rowId: string, quantity: number) => Promise<boolean>;
  basketElement: ReactNode;
  sessionSwitcherRef: Ref<HTMLElement>;
  reviewDialogRef: Ref<HTMLElement>;
  exitDialogRef: Ref<HTMLElement>;
  closeSessionSwitcher: () => void | Promise<void>;
  resumeSavedSession: (session: DisplayWorkingState | DisplayWorkingSession) => void | Promise<void>;
  discardInterruptedWorking: () => void | Promise<void>;
  deleteSavedSession: (sessionId: string) => void | Promise<void>;
  deleteAllSavedSessions: () => void | Promise<void>;
  platform: RetailPlatform;
  detail: DisplayProduct | null;
  detailBackdropRef: Ref<HTMLDivElement>;
  detailDialogRef: Ref<HTMLElement>;
  closeProductDetail: (restoreFocus: boolean) => void | Promise<void>;
  detailQuantity: number;
  setDetailQuantity: Dispatch<SetStateAction<number>>;
  addButtonRef: Ref<HTMLButtonElement>;
  addAccepted: boolean;
  detailUnavailable: boolean;
  addToHamper: () => void | Promise<void>;
  reviewOpen: boolean;
  reviewProjection: ContextReviewProjection;
  stockReview: ContextStockReview;
  onAcknowledgeStockException: (assessmentKey: string, acknowledged: boolean) => void;
  commitState: {
    status: 'idle' | 'saving' | 'rejected' | 'unknown' | 'success' | 'conflict';
    message: string;
    receipt: HamperCommitReceipt | null;
  };
  mergeReview: {
    context: DisplayContextWorkingState;
    conflicts: ContextMergeConflict[];
    remoteRevision: number;
    resolutions: Record<string, 'local' | 'remote'>;
  } | null;
  editLoading: boolean;
  onResolveMergeConflict: (conflictId: string, choice: 'local' | 'remote') => void;
  onRetryEditConflict: () => void | Promise<void>;
  onCommit: () => void | Promise<void>;
  onFinishCommit: () => void | Promise<void>;
  reviewCustomerSelection: HamperReviewCustomerSelection;
  onReviewCustomerSelectionChange: (selection: HamperReviewCustomerSelection) => void;
  reviewCustomerLocked: boolean;
  closeReview: () => void | Promise<void>;
  exitPrompt: boolean;
  exitPromptMode: 'exit' | 'switch';
  scopeId: string | null;
  resolveExitPrompt: (resolution: 'keep' | 'discard' | 'stay') => void | Promise<void>;
  scannerOpen: boolean;
  cameraLeaseRequest: CameraLeaseRequest | null;
  handleScannerDetected: (barcode: string) => void;
  closeScanner: () => void;
}

type PresentationRootProps = DisplayHamperPresentationProps & { platform: RetailPlatform };

function mergeConflictValueLabel(value: unknown): string {
  if (value === null || value === undefined) return 'Đã xóa / không đặt';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.length + ' mục';
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const name = record.name ?? record.productName ?? record.label;
    const quantity = record.physicalQuantity ?? record.quantity;
    const lines = Array.isArray(record.lines) ? record.lines.length : null;
    const parts = [
      typeof name === 'string' ? name : 'Nội dung cấu hình',
      typeof quantity === 'number' ? quantity + ' Hamper' : '',
      lines !== null ? lines + ' dòng hàng' : '',
    ].filter(Boolean);
    return parts.join(' · ');
  }
  return 'Không có dữ liệu';
}

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function describeStock(stock: number | null): string {
  if (stock === null) return 'Tồn chưa rõ';
  return stock > 0 ? 'Còn hàng' : 'Hết hàng';
}

function describeSession(state: DisplayWorkingState): string {
  return 'Phiên Display · ' + new Date(state.createdAt).toLocaleDateString('vi-VN');
}

function describeUpdatedAt(value: string): string {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

function DisplayHamperExperienceView({
  platform,
  workingStateReady, savingWorkingState, lines, context, activeGiftSet, onCreateGiftSet, onSelectGiftSet, onRemoveGiftSet, onGiftSetQuantityChange, itemCount, total, requestBack,
  sessionSwitcherOpen, openSessionSwitcher, savedSessions, interruptedWorking,
  query, setQuery, scannerAvailable, openScanner, scannerNotice, workingStateError,
  catalogMeta, catalogState, catalogError, loadCatalog, results, resultsRef, searchInputRef,
  openProductDetailFromResult, addProductToHamper, basketElement, sessionSwitcherRef, reviewDialogRef, exitDialogRef, closeSessionSwitcher,
  resumeSavedSession, discardInterruptedWorking, deleteSavedSession, deleteAllSavedSessions,
  detail, detailBackdropRef, detailDialogRef, closeProductDetail, detailQuantity,
  setDetailQuantity, addButtonRef, addAccepted, detailUnavailable, addToHamper,
  reviewOpen, reviewProjection, stockReview, onAcknowledgeStockException, commitState, mergeReview, editLoading,
  onResolveMergeConflict, onRetryEditConflict, onCommit, onFinishCommit, reviewCustomerSelection, onReviewCustomerSelectionChange, reviewCustomerLocked, closeReview, exitPrompt, exitPromptMode, scopeId, resolveExitPrompt,
  scannerOpen, cameraLeaseRequest, handleScannerDetected, closeScanner,
}: DisplayHamperPresentationProps) {
  // Every Detail exit trigger delegates to the Workspace lifecycle coordinator.
  // Keeping animation and state commit in one owner prevents duplicate exits.
  const requestDetailClose = () => { void closeProductDetail(true); };
  const lineQuantities = useMemo(() => new Map(lines.map((line) => [line.rowId, line.quantity])), [lines]);
  const [pendingRemoveGiftSetId, setPendingRemoveGiftSetId] = useState<string | null>(null);
  const [mobileSearchFocused, setMobileSearchFocused] = useState(false);
  const [mobileKeyboardOpen, setMobileKeyboardOpen] = useState(false);
  const [mobileCompositionExpanded, setMobileCompositionExpanded] = useState(false);
  const workspaceRootRef = useRef<HTMLDivElement | null>(null);
  const viewportHeightAtSearchFocusRef = useRef<number | null>(null);

  useEffect(() => {
    const root = workspaceRootRef.current;
    if (platform !== 'mobile' || !mobileSearchFocused) {
      root?.style.removeProperty('--display-hamper-mobile-visual-height');
      setMobileKeyboardOpen(false);
      return;
    }

    const viewport = window.visualViewport;
    const updateKeyboardViewport = () => {
      const visibleHeight = viewport?.height ?? window.innerHeight;
      const baselineHeight = viewportHeightAtSearchFocusRef.current ?? visibleHeight;
      const keyboardOpen = baselineHeight - visibleHeight > 110;
      setMobileKeyboardOpen((current) => current === keyboardOpen ? current : keyboardOpen);
      if (root) {
        if (keyboardOpen) root.style.setProperty('--display-hamper-mobile-visual-height', Math.round(visibleHeight) + 'px');
        else root.style.removeProperty('--display-hamper-mobile-visual-height');
      }
    };

    viewport?.addEventListener('resize', updateKeyboardViewport);
    viewport?.addEventListener('scroll', updateKeyboardViewport);
    window.addEventListener('resize', updateKeyboardViewport);
    updateKeyboardViewport();
    return () => {
      viewport?.removeEventListener('resize', updateKeyboardViewport);
      viewport?.removeEventListener('scroll', updateKeyboardViewport);
      window.removeEventListener('resize', updateKeyboardViewport);
      root?.style.removeProperty('--display-hamper-mobile-visual-height');
    };
  }, [platform, mobileSearchFocused]);

  // The Basket has one persistent React portal container. Only its DOM outlet
  // changes between Dock and Detail; the Basket component instance does not.
  const dockBasketOutletRef = useRef<HTMLDivElement | null>(null);
  const detailBasketOutletRef = useRef<HTMLDivElement | null>(null);
  const basketPortalHostRef = useRef<HTMLDivElement | null>(null);
  const [basketPortalReady, setBasketPortalReady] = useState(false);
  if (!basketPortalHostRef.current && typeof document !== 'undefined') {
    const host = document.createElement('div');
    host.className = 'display-hamper__basket-portal-host';
    basketPortalHostRef.current = host;
  }
  const hasBasket = Boolean(basketElement);

  useLayoutEffect(() => {
    const host = basketPortalHostRef.current;
    const outlet = detail && hasBasket ? detailBasketOutletRef.current : dockBasketOutletRef.current;
    if (!host || !outlet) return;
    if (host.parentElement !== outlet) outlet.appendChild(host);
    if (!basketPortalReady) setBasketPortalReady(true);
  }, [detail, hasBasket, basketPortalReady]);

  useEffect(() => {
    if (platform !== 'mobile') return;
    const workspace = document.querySelector<HTMLElement>('.display-hamper[data-platform="mobile"]');
    const dock = document.querySelector<HTMLElement>('.display-hamper-basket[data-basket-platform="mobile"]:not(.is-detail-context)');
    if (!workspace || !dock) return;

    const updateDockSpace = () => {
      workspace.style.setProperty('--display-hamper-mobile-dock-height', Math.ceil(dock.getBoundingClientRect().height) + 'px');
    };
    updateDockSpace();
    const observer = new ResizeObserver(updateDockSpace);
    observer.observe(dock);
    return () => {
      observer.disconnect();
      workspace.style.removeProperty('--display-hamper-mobile-dock-height');
    };
  }, [platform, lines.length, Boolean(detail)]);

  return (
    <div
      ref={workspaceRootRef}
      className="display-hamper"
      data-platform={platform}
      data-mobile-search-focused={platform === 'mobile' && mobileSearchFocused ? 'true' : 'false'}
      data-mobile-keyboard-open={platform === 'mobile' && mobileKeyboardOpen ? 'true' : 'false'}
      data-mobile-composition-expanded={platform === 'mobile' && mobileCompositionExpanded ? 'true' : 'false'}
      aria-busy={!workingStateReady || savingWorkingState}
    >
      <header className="display-hamper__top" data-display-reveal="header">
        <button type="button" className="display-hamper__back" onClick={requestBack}><ArrowLeft size={16} /> Về Hamper Kit</button>
        <div className="display-hamper__identity"><span>SELF-SELECTED HAMPER</span><strong>Hamper tự chọn</strong></div>
        <span className="display-hamper__session-state"><i /> <span>{context ? 'PHIÊN ĐANG MỞ' : 'CHƯA MỞ PHIÊN'}</span><small>{savedSessions.length + (interruptedWorking ? 1 : 0)} phiên đã giữ</small></span>
      </header>

      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / PRODUCT COMPOSITION</span><h1>Chọn sản phẩm</h1></div>
        <button type="button" className="display-hamper__seal" data-display-reveal="ornament" onClick={() => void openSessionSwitcher()} aria-label="Mở các phiên làm việc" aria-haspopup="dialog" aria-expanded={sessionSwitcherOpen}>
          <span>GIFT</span><strong>贈</strong><small>WITH CARE</small>{savedSessions.length + (interruptedWorking ? 1 : 0) > 0 && <sup>{savedSessions.length + (interruptedWorking ? 1 : 0)}</sup>}
        </button>
      </section>

      {!workingStateReady && <div className="display-hamper__state" role="status"><strong>Đang kiểm tra phiên làm việc</strong><span>Danh mục và trạng thái cục bộ được đọc trong nền.</span></div>}
      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <label className="display-hamper__search"><Search size={18} /><input
          ref={searchInputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            if (platform !== 'mobile') return;
            viewportHeightAtSearchFocusRef.current = window.visualViewport?.height ?? window.innerHeight;
            setMobileCompositionExpanded(false);
            setMobileSearchFocused(true);
          }}
          onBlur={(event) => {
            if (platform !== 'mobile') return;
            const nextFocus = event.relatedTarget;
            if (nextFocus instanceof HTMLElement && nextFocus.classList.contains('display-hamper__mobile-composition-toggle')) return;
            viewportHeightAtSearchFocusRef.current = null;
            setMobileSearchFocused(false);
            setMobileCompositionExpanded(false);
          }}
          placeholder="Tên sản phẩm, barcode, Goldcode, thông tin…"
          aria-label="Tìm sản phẩm"
        /><kbd>⌕</kbd></label>
        {scannerAvailable && <button type="button" className="display-hamper__scan" onClick={openScanner}><Barcode size={17} /> Quét barcode</button>}
      </div>

      {scannerNotice && <p className="display-hamper__notice" role="status">{scannerNotice}</p>}
      {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}

      <section id="display-hamper-session-composition" className="display-hamper__composition" aria-label="Gift Set trong phiên" data-display-reveal="composition">
        {platform === 'mobile' && (
          <div className="display-hamper__mobile-composition-bar">
            <div className="display-hamper__mobile-composition-identity">
              <span>ĐANG THAO TÁC</span>
              <strong>{activeGiftSet?.name ?? 'Chưa có Gift Set'}</strong>
              <small>{activeGiftSet ? activeGiftSet.lines.length + ' dòng sản phẩm · ' + activeGiftSet.physicalQuantity + ' Hamper' : 'Thêm Gift Set để bắt đầu'}</small>
            </div>
            <button
              type="button"
              className="display-hamper__mobile-composition-toggle"
              aria-controls="display-hamper-session-composition"
              aria-expanded={mobileCompositionExpanded}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => setMobileCompositionExpanded((current) => !current)}
            >
              {mobileCompositionExpanded ? 'Thu gọn' : 'Mở cấu hình'}
            </button>
          </div>
        )}
        <header className="display-hamper__composition-heading">
          <div>
            <span>SESSION COMPOSITION</span>
            <h2>Gift Set trong phiên</h2>
            <p>Mỗi Gift Set là một bộ Hamper riêng. Chọn bộ đang thao tác để thêm sản phẩm vào đúng nội dung.</p>
          </div>
          <button type="button" className="display-hamper__composition-add" onClick={onCreateGiftSet}>
            <Plus size={16} /> Thêm Gift Set
          </button>
        </header>

        {context && context.giftSets.length > 0 ? (
          <div className="display-hamper__composition-grid">
            {context.giftSets.map((giftSet, index) => {
              const selected = giftSet.id === context.activeGiftSetId;
              return (
                <article className={'display-hamper__gift-card' + (selected ? ' is-active' : '')} key={giftSet.id}>
                  <button type="button" className="display-hamper__gift-card-select" onClick={() => onSelectGiftSet(giftSet.id)} aria-pressed={selected}>
                    <span className="display-hamper__gift-card-mark"><span>GIFT SET</span><strong>{String(index + 1).padStart(2, '0')}</strong></span>
                    <span className="display-hamper__gift-card-copy">
                      <strong>{giftSet.name}</strong>
                      <small>{giftSet.lines.length} dòng sản phẩm · {giftSet.lines.reduce((sum, line) => sum + line.quantity, 0)} đơn vị / Hamper</small>
                    </span>
                    <span className="display-hamper__gift-card-state">{selected ? 'ĐANG CHỌN' : 'CHỌN'}</span>
                  </button>
                  <div className="display-hamper__gift-card-footer">
                    <span>Số Hamper</span>
                    <div className="display-hamper__quantity-stepper" aria-label={'Số lượng Hamper của ' + giftSet.name}>
                      <button type="button" disabled={giftSet.physicalQuantity <= 1} onClick={() => onGiftSetQuantityChange(giftSet.id, giftSet.physicalQuantity - 1)} aria-label={'Giảm số lượng ' + giftSet.name}><Minus size={13} /></button>
                      <strong>{giftSet.physicalQuantity}</strong>
                      <button type="button" onClick={() => onGiftSetQuantityChange(giftSet.id, giftSet.physicalQuantity + 1)} aria-label={'Tăng số lượng ' + giftSet.name}><Plus size={13} /></button>
                    </div>
                    {context.giftSets.length > 1 && <button type="button" className="display-hamper__gift-card-remove" onClick={() => setPendingRemoveGiftSetId(giftSet.id)} aria-label={'Xóa ' + giftSet.name}><Trash2 size={14} /></button>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="display-hamper__composition-empty">
            <span className="display-hamper__composition-empty-mark">贈</span>
            <div><strong>Phiên này chưa có Gift Set</strong><p>Thêm Gift Set đầu tiên, sau đó chọn sản phẩm để bắt đầu tạo nội dung Hamper.</p></div>
            <button type="button" className="display-hamper__composition-add" onClick={onCreateGiftSet}><Plus size={16} /> Tạo Gift Set đầu tiên</button>
          </div>
        )}

        {pendingRemoveGiftSetId && context && (
          <div className="display-hamper__gift-remove-confirm" role="alertdialog" aria-labelledby="display-gift-remove-title" aria-describedby="display-gift-remove-description">
            <div><span>XÁC NHẬN THAO TÁC</span><strong id="display-gift-remove-title">Xóa Gift Set này?</strong><p id="display-gift-remove-description">Toàn bộ dòng sản phẩm thuộc Gift Set sẽ bị xóa khỏi phiên hiện tại. Các Gift Set còn lại không bị ảnh hưởng.</p></div>
            <div><button type="button" className="display-hamper__secondary" onClick={() => setPendingRemoveGiftSetId(null)}>Giữ lại</button><button type="button" className="display-hamper__gift-remove-confirm-action" onClick={() => { onRemoveGiftSet(pendingRemoveGiftSetId); setPendingRemoveGiftSetId(null); }}>Xóa Gift Set</button></div>
          </div>
        )}
      </section>

      <div className={'display-hamper__body' + (lines.length > 0 ? ' has-basket' : '')}>
        <section className="display-hamper__catalog">
          <div className="display-hamper__section-heading" data-display-reveal="section">
            <div><span>PRODUCT DISCOVERY</span><h2>Kết quả tìm kiếm</h2></div>
            <small>{query.trim() ? results.length + ' KẾT QUẢ HIỂN THỊ' : 'NHẬP THÔNG TIN ĐỂ TÌM'}{catalogMeta ? ' · SNAPSHOT ' + catalogMeta.snapshotDate : ''}</small>
          </div>

          {catalogState === 'loading' && <div className="display-hamper__state">Đang mở danh mục sản phẩm…</div>}
          {catalogState === 'unavailable' && <div className="display-hamper__state"><strong>Danh mục Seasonal chưa sẵn sàng</strong><span>Display chỉ đọc từ Seasonal Derived Cache. Hãy chờ nguồn dữ liệu hợp lệ được xử lý.</span></div>}
          {catalogState === 'error' && <div className="display-hamper__state is-error"><strong>Không thể đọc danh mục</strong><span>{catalogError}</span><button type="button" onClick={() => void loadCatalog()}>Thử đọc lại</button></div>}
          {catalogState === 'ready' && !query.trim() && <div className="display-hamper__empty-search"><Search size={25} /><strong>Bắt đầu bằng một thông tin bạn biết</strong><span>Nhập một phần tên, mã barcode, Goldcode hoặc chi tiết sản phẩm. Kết quả sẽ được xếp theo mức độ phù hợp.</span></div>}
          {catalogState === 'ready' && query.trim() && results.length === 0 && <div className="display-hamper__empty-search"><strong>Không tìm thấy kết quả phù hợp</strong><span>Thử một phần tên khác hoặc quét barcode trực tiếp.</span></div>}
          {catalogState === 'ready' && results.length > 0 && <div ref={resultsRef} className={'display-hamper__results display-search-results display-search-results--' + platform} aria-live="polite">
            {results.map((product, index) => platform === 'mobile'
              ? <DisplaySearchMobileResult key={product.rowId} product={product} index={index} inBasket={lineQuantities.has(product.rowId)} canAdd={workingStateReady && catalogState === 'ready' && !product.identityAmbiguous} onOpen={openProductDetailFromResult} onAdd={addProductToHamper} />
              : <DisplaySearchDesktopResult key={product.rowId} product={product} index={index} inBasket={lineQuantities.has(product.rowId)} canAdd={workingStateReady && catalogState === 'ready' && !product.identityAmbiguous} onOpen={openProductDetailFromResult} onAdd={addProductToHamper} />)}
          </div>}
        </section>

        <div ref={dockBasketOutletRef} className="display-hamper__basket-portal-outlet" />
      </div>

      {sessionSwitcherOpen && <DisplayHamperSessionPresentation platform={platform} dialogRef={sessionSwitcherRef} covered={exitPrompt} onBackdropDismiss={() => void closeSessionSwitcher()}>
          <button type="button" className="display-hamper__sheet-close" onClick={() => void closeSessionSwitcher()} aria-label="Đóng danh sách phiên"><X size={18} /></button>
          <span>LOCAL WORKING SESSIONS</span>
          <h2 id="display-sessions-title">Phiên làm việc</h2>
          <p>Workspace mới luôn bắt đầu rỗng. Chỉ mở lại một phiên khi bạn chủ động chọn đúng phiên cần tiếp tục.</p>

          {interruptedWorking && (
            <section className="display-hamper__session-group">
              <div className="display-hamper__session-group-heading"><strong>Phiên gián đoạn</strong><small>Chưa được xác nhận giữ lại trước khi rời lần trước</small></div>
              <button type="button" className="display-hamper__session-row is-interrupted" onClick={() => resumeSavedSession(interruptedWorking)}>
                <span><b>{describeSession(interruptedWorking)}</b><small>{interruptedWorking.context?.giftSets.length ?? 1} Gift Set · {interruptedWorking.context ? interruptedWorking.context.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0) : interruptedWorking.lines.length} dòng sản phẩm · cập nhật {describeUpdatedAt(interruptedWorking.updatedAt)}</small></span>
                <strong>Tiếp tục phiên này</strong>
              </button>
              <button type="button" className="display-hamper__session-discard" onClick={() => void discardInterruptedWorking()}>Bỏ phần thao tác gián đoạn</button>
              <p className="display-hamper__session-hint">Xử lý phiên gián đoạn trước khi mở một phiên đã giữ khác. Bản đã giữ trước đó, nếu có, vẫn được bảo toàn.</p>
            </section>
          )}

          <section className="display-hamper__session-group">
            <div className="display-hamper__session-group-heading"><strong>Đã giữ để tiếp tục</strong><small>{savedSessions.length} phiên</small></div>
            {savedSessions.length === 0 ? (
              <div className="display-hamper__sessions-empty">Chưa có phiên nào được giữ lại.</div>
            ) : (
              <div className="display-hamper__session-list">
                {savedSessions.map((session) => {
                  return (
                    <div className="display-hamper__session-row-wrap" key={session.sessionId}>
                      <button type="button" className="display-hamper__session-row" disabled={Boolean(interruptedWorking)} onClick={() => resumeSavedSession(session)}>
                        <span><b>{describeSession(session)}</b><small>{session.context?.giftSets.length ?? 1} Gift Set · {session.context ? session.context.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0) : session.lines.length} dòng sản phẩm<br />Giữ lúc {describeUpdatedAt(session.retainedAt)}</small></span>
                        <strong>Mở phiên</strong>
                      </button>
                      <button type="button" className="display-hamper__session-delete" onClick={() => void deleteSavedSession(session.sessionId)} aria-label={'Xóa ' + describeSession(session)}><Trash2 size={15} /></button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="display-hamper__session-footer">
            <button type="button" className="display-hamper__secondary" onClick={() => void closeSessionSwitcher()}>Đóng</button>
            <button type="button" className="display-hamper__session-delete-all" disabled={savedSessions.length === 0} onClick={() => void deleteAllSavedSessions()}>Xóa tất cả phiên đã giữ</button>
            <button type="button" className="display-hamper__primary" disabled={Boolean(interruptedWorking)} onClick={() => void closeSessionSwitcher()}>Bắt đầu phiên mới</button>
          </footer>
        </DisplayHamperSessionPresentation>}

      {detail && <DisplayHamperDetailPresentation
        platform={platform}
        backdropRef={detailBackdropRef}
        dialogRef={detailDialogRef}
        basket={hasBasket ? <div ref={detailBasketOutletRef} className="display-hamper__basket-portal-outlet" /> : null}
        close={requestDetailClose}
        covered={reviewOpen}
        content={<DisplayHamperProductDetailContent platform={platform} detail={detail} quantity={detailQuantity} setQuantity={setDetailQuantity} addButtonRef={addButtonRef} addAccepted={addAccepted} detailUnavailable={detailUnavailable} addToHamper={addToHamper} close={requestDetailClose} />}
      />}

      {reviewOpen && <DisplayHamperDecisionPresentation platform={platform} kind="review" dialogRef={reviewDialogRef} labelledBy="display-review-title" onBackdropDismiss={() => void closeReview()}>
          <button type="button" className="display-hamper__sheet-close" onClick={() => void closeReview()} aria-label="Đóng rà soát"><X size={18} /></button>
          <span className="display-hamper__review-eyebrow">{context?.edit ? 'CONTEXT · EDIT · REVISION ' + context.edit.baseRevision : 'CONTEXT · REVIEW'}</span>
          <h2 className="display-hamper__review-title" id="display-review-title">{context?.edit ? 'Rà soát cập nhật Context' : 'Rà soát Giỏ Hamper'}</h2>
          {editLoading && <p role="status">Đang tải bản Context đã lưu…</p>}
          <p className="display-hamper__review-summary">{reviewProjection.summary.giftSetCount} cấu hình · {reviewProjection.summary.physicalHamperCount} Hamper · {reviewProjection.summary.itemCount} đơn vị · {reviewProjection.summary.total === null ? 'Tổng chưa thể xác định' : money(reviewProjection.summary.total)}.</p>
          {reviewProjection.summary.requestedHamperQuantity !== null && reviewProjection.summary.quantityVariance !== null && <p className="display-hamper__review-quantity">
            Yêu cầu {reviewProjection.summary.requestedHamperQuantity} Hamper · Đang cấu hình {reviewProjection.summary.physicalHamperCount} · {reviewProjection.summary.quantityVariance < 0 ? 'Thiếu ' + Math.abs(reviewProjection.summary.quantityVariance) : reviewProjection.summary.quantityVariance > 0 ? 'Vượt ' + reviewProjection.summary.quantityVariance : 'Đúng số lượng yêu cầu'}.
          </p>}
          <p className="display-hamper__review-validation-summary">{reviewProjection.blockingCount} vấn đề cấu hình · {reviewProjection.warningCount} cảnh báo · {stockReview.acknowledgementMissingCount} ngoại lệ tồn chưa xác nhận.</p>
          <HamperReviewCustomerSection
            selection={reviewCustomerSelection}
            onChange={onReviewCustomerSelectionChange}
            locked={reviewCustomerLocked}
            disabled={commitState.status === 'saving' || commitState.status === 'unknown' || commitState.status === 'success' || commitState.status === 'conflict'}
          />
          <div className="display-hamper__review-lines">
            {reviewProjection.giftSets.map((giftSet) => <section className="display-hamper__review-gift-set" key={giftSet.id}>
              <header className="display-hamper__review-gift-set-heading">
                <strong>{giftSet.name}</strong><small>{giftSet.physicalQuantity} Hamper</small>
              </header>
              <p className="display-hamper__review-gift-set-meta">
                {giftSet.perHamperSummary.itemCount} đơn vị/Hamper · {giftSet.perHamperSummary.total === null ? 'Giá/Hamper chưa thể xác định' : money(giftSet.perHamperSummary.total) + ' / Hamper'} · {giftSet.extendedTotal === null ? 'Tổng cấu hình chưa thể xác định' : money(giftSet.extendedTotal) + ' tổng'}
              </p>
              <div className="display-hamper__review-gift-set-lines">
                {giftSet.lines.map((line) => <div key={line.rowId}>
                  <span>{line.name} × {line.quantity}/Hamper{giftSet.physicalQuantity > 1 && line.requiredQuantity !== null ? ' · ' + line.requiredQuantity + ' tổng' : ''}</span>
                  <b>{line.extendedLineTotal === null ? 'Chưa thể tính' : money(line.extendedLineTotal)}</b>
                </div>)}
                {giftSet.lines.length === 0 && <small>Chưa có sản phẩm trong cấu hình này.</small>}
              </div>
            </section>)}
          </div>
          <section className="display-hamper__stock-review" aria-labelledby="display-stock-review-title">
            <header className="display-hamper__stock-review-heading">
              <div>
                <h3 id="display-stock-review-title">Đối chiếu tồn theo snapshot</h3>
                <p>{stockReview.assessments[0]?.snapshotReleaseId
                  ? 'Snapshot ' + stockReview.assessments[0].snapshotReleaseId + ' · ngày ' + stockReview.assessments[0].snapshotDate
                  : 'Chưa có snapshot tồn hợp lệ để đối chiếu.'}</p>
              </div>
              <span>{stockReview.assessments.filter((entry) => entry.state !== 'sufficient').length} ngoại lệ</span>
            </header>
            {stockReview.assessments.length === 0
              ? <p className="display-hamper__stock-review-empty">Chưa có nhu cầu sản phẩm để đối chiếu tồn.</p>
              : <div className="display-hamper__stock-review-list">
                {stockReview.assessments.map((entry) => (
                  <article
                    key={entry.rowId}
                    className="display-hamper__stock-review-item"
                    data-review-stock-state={entry.state}
                    data-review-stock-release={entry.snapshotReleaseId ?? ''}
                  >
                    <div className="display-hamper__stock-review-item-heading">
                      <strong>{entry.name}</strong>
                      <span>{entry.state === 'sufficient' ? 'Đủ theo snapshot'
                        : entry.state === 'shortage' ? 'Thiếu tồn'
                          : entry.state === 'unknown' ? 'Tồn chưa rõ' : 'Không thể quy chiếu'}</span>
                    </div>
                    <p>
                      {entry.state === 'sufficient'
                        ? 'Có ' + entry.availableStock + ' · Cần ' + entry.requiredQuantity
                        : entry.state === 'shortage'
                          ? 'Có ' + entry.availableStock + ' · Cần ' + entry.requiredQuantity + ' · Thiếu ' + entry.shortageQuantity
                          : entry.state === 'unknown'
                            ? 'Cần ' + (entry.requiredQuantity ?? '—') + ' · Không có số tồn khớp với định danh và snapshot hiện tại.'
                            : 'Nhu cầu hoặc định danh nguồn chưa đủ căn cứ. Cần xử lý dữ liệu trước khi tiếp tục.'}
                    </p>
                    {entry.acknowledgeable && entry.assessmentKey
                      ? <label className="display-hamper__stock-review-ack">
                          <input
                            type="checkbox"
                            checked={entry.acknowledged}
                            disabled={commitState.status === 'saving' || commitState.status === 'unknown' || commitState.status === 'success' || commitState.status === 'conflict'}
                            onChange={(event) => onAcknowledgeStockException(entry.assessmentKey!, event.currentTarget.checked)}
                          />
                          <span>Tôi đã xem và chấp nhận ngoại lệ tồn cho sản phẩm này.</span>
                        </label>
                      : entry.state !== 'sufficient'
                        ? <small className="display-hamper__stock-review-blocked">
                            {entry.state === 'unknown'
                              ? 'Không thể xác nhận khi chưa có snapshot hợp lệ.'
                              : 'Không thể xác nhận vì định danh hoặc nhu cầu chưa an toàn.'}
                          </small>
                        : null}
                  </article>
                ))}
              </div>}
            {stockReview.acknowledgementMissingCount > 0
              && <p className="display-hamper__stock-review-guidance">Cần xác nhận riêng từng ngoại lệ trước khi Review có thể thông qua phần kiểm tra tồn.</p>}
          </section>
          {mergeReview && (
            <section className="display-hamper__merge-review" aria-labelledby="display-merge-review-title">
              <header>
                <span>REVISION {mergeReview.remoteRevision}</span>
                <h3 id="display-merge-review-title">Đối chiếu thay đổi trên các thiết bị</h3>
                <p>Các trường không bị sửa chồng lấn đã được hợp nhất tự động. Với từng trường dưới đây, chọn giá trị muốn giữ trước khi lưu revision mới.</p>
              </header>
              <div className="display-hamper__merge-conflicts">
                {mergeReview.conflicts.map((entry) => (
                  <article className="display-hamper__merge-conflict" key={entry.id}>
                    <strong>{entry.label}</strong>
                    <div className="display-hamper__merge-values">
                      <div><span>BẢN GỐC</span><p>{mergeConflictValueLabel(entry.baseValue)}</p></div>
                      <div><span>THIẾT BỊ NÀY</span><p>{mergeConflictValueLabel(entry.localValue)}</p></div>
                      <div><span>DỮ LIỆU CHUNG</span><p>{mergeConflictValueLabel(entry.remoteValue)}</p></div>
                    </div>
                    <div className="display-hamper__merge-actions">
                      <button type="button" onClick={() => onResolveMergeConflict(entry.id, 'local')}>
                        Giữ bản đang sửa
                      </button>
                      <button type="button" onClick={() => onResolveMergeConflict(entry.id, 'remote')}>
                        Dùng bản chung
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <small>Còn {mergeReview.conflicts.length} trường cần lựa chọn. Không có thay đổi nào được ghi lên máy chủ trong bước đối chiếu.</small>
            </section>
          )}
          {reviewProjection.issues.length > 0 && <div className="display-hamper__review-issues" aria-label="Kết quả kiểm tra">
            {reviewProjection.issues.map((entry, index) => <p key={entry.code + ':' + (entry.giftSetId ?? 'context') + ':' + (entry.rowId ?? 'composition') + ':' + index} data-review-severity={entry.severity}>
              <strong>{entry.severity === 'blocking' ? 'Cần xử lý' : entry.severity === 'warning' ? 'Cảnh báo' : 'Thông tin'}</strong>
              <span>{entry.message}</span><small>{entry.actionHint}</small>
            </p>)}
          </div>}
          {commitState.status === 'success' ? (
            <section className="display-hamper__commit-result is-success" role="status" aria-live="polite">
              <strong>Đã lưu vào dữ liệu chung</strong>
              <p>Context đã được ghi và đọc xác minh từ máy chủ.</p>
              {commitState.receipt && <small>Context {commitState.receipt.contextId} · phiên bản {commitState.receipt.revision}</small>}
              {commitState.message && <small>{commitState.message}</small>}
              <button type="button" className="display-hamper__commit" onClick={() => void onFinishCommit()}>
                Hoàn tất và dọn phiên cục bộ
              </button>
            </section>
          ) : (
            <>
              {commitState.message && (
                <p className={'display-hamper__commit-feedback' + (commitState.status === 'unknown' || commitState.status === 'idle' ? ' is-warning' : ' is-error')} role="alert">
                  {commitState.message}
                </p>
              )}
              <button
                type="button"
                className="display-hamper__commit"
                disabled={
                  commitState.status === 'saving'
                  || commitState.status === 'conflict'
                  || Boolean(mergeReview)
                  || (reviewCustomerSelection.kind === 'new' && !reviewCustomerSelection.customerName.trim())
                  || (reviewCustomerSelection.kind === 'existing' && !reviewCustomerLocked
                    && reviewCustomerSelection.destination?.kind !== 'new-context'
                    && reviewCustomerSelection.destination?.kind !== 'supplement')
                  || (commitState.status !== 'unknown'
                    && (!reviewProjection.isLocallyReviewable
                      || !stockReview.canProceed
                      || stockReview.blockingCount > 0))
                }
                onClick={() => void onCommit()}
                aria-busy={commitState.status === 'saving'}
              >
                {commitState.status === 'saving' ? 'Đang lưu Context…'
                  : commitState.status === 'unknown' ? 'Xác minh kết quả lưu'
                    : commitState.status === 'rejected' ? 'Thử lưu lại'
                      : context?.edit ? 'Lưu cập nhật'
                        : reviewCustomerSelection.kind === 'existing' && reviewCustomerSelection.destination?.kind === 'supplement'
                          ? 'Bổ sung vào đơn' : 'Lưu Hamper'}
              </button>
              {commitState.status === 'conflict' && !mergeReview && context?.edit && (
                <button type="button" className="display-hamper__secondary" onClick={() => void onRetryEditConflict()}>
                  Đối chiếu lại dữ liệu chung
                </button>
              )}
              <button
                type="button"
                className="display-hamper__secondary"
                onClick={() => void closeReview()}
                disabled={commitState.status === 'saving' || commitState.status === 'unknown' || Boolean(mergeReview)}
              >
                Quay lại Giỏ Hamper
              </button>
              <small>
                Lưu là thao tác chủ động. Hệ thống xác minh kết quả đọc lại trước khi báo thành công; tồn kho không bị giữ chỗ hoặc trừ khỏi hệ thống.
              </small>
            </>
          )}
        </DisplayHamperDecisionPresentation>}

      {exitPrompt && <DisplayHamperDecisionPresentation platform={platform} kind="exit" dialogRef={exitDialogRef} labelledBy="display-exit-title">
          <span>WORKING SESSION</span>
          <h2 id="display-exit-title">{exitPromptMode === 'exit' ? 'Rời không gian Hamper tự chọn?' : 'Đổi phiên làm việc?'}</h2>
          <p>{scopeId
            ? 'Phiên Hamper tự chọn hiện có ' + lines.length + ' mặt hàng. Hãy quyết định giữ lại để tiếp tục sau, bỏ phần thao tác đang làm, hoặc ở lại.'
            : 'Tài khoản hiện tại chưa có định danh lưu cục bộ. Chỉ có thể bỏ phiên đang làm hoặc ở lại workspace.'}</p>
          {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}
          {scopeId && <button type="button" className="display-hamper__primary" onClick={() => void resolveExitPrompt('keep')}>
            {exitPromptMode === 'exit' ? 'Giữ phiên và rời đi' : 'Giữ phiên và xem phiên khác'}
          </button>}
          <button type="button" className="display-hamper__discard" onClick={() => void resolveExitPrompt('discard')}>
            {exitPromptMode === 'exit' ? 'Bỏ phiên đang làm và rời đi' : 'Bỏ phiên đang làm'}
          </button>
          <button type="button" className="display-hamper__secondary" onClick={() => void resolveExitPrompt('stay')}>Ở lại phiên hiện tại</button>
        </DisplayHamperDecisionPresentation>}

      {scannerOpen && <DisplaySeasonalScanner platform={platform} cameraLeaseRequest={cameraLeaseRequest} onDetected={handleScannerDetected} onClose={closeScanner} />}
      {basketPortalReady && basketElement && basketPortalHostRef.current
        ? createPortal(basketElement, basketPortalHostRef.current)
        : null}
    </div>
  );

}

export function DisplayHamperDesktopPresentation(props: Omit<DisplayHamperPresentationProps, 'platform'>) {
  return <DisplayHamperExperienceView platform="desktop" {...props} />;
}

export function DisplayHamperMobilePresentation(props: Omit<DisplayHamperPresentationProps, 'platform'>) {
  return <DisplayHamperExperienceView platform="mobile" {...props} />;
}

export function DisplayHamperPresentationRoot({ platform, ...props }: PresentationRootProps) {
  if (platform === 'desktop') return <DisplayHamperDesktopPresentation {...props} />;
  if (platform === 'mobile') return <DisplayHamperMobilePresentation {...props} />;
  // Tablet remains review-required and uses the diagnostic compatibility renderer.
  return <DisplayHamperExperienceView platform={platform} {...props} />;
}

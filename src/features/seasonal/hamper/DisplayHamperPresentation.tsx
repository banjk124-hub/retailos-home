import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type Ref, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import './display-hamper-surface-tokens.css';
import { ArrowLeft, Barcode, ChevronRight, Search, Trash2, X } from 'lucide-react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import type { CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { DisplaySeasonalScanner } from './DisplaySeasonalScanner';
import { DisplayHamperDetailPresentation } from './DisplayHamperDetailPresentation';
import { DisplayHamperProductDetailContent } from './DisplayHamperProductDetailContent';
import './display-hamper-detail-platform.css';
import { DisplaySearchDesktopResult, DisplaySearchMobileResult } from './DisplayHamperSearchPresentation';
import { DisplayHamperSessionPresentation } from './DisplayHamperSessionPresentation';
import { DisplayHamperDecisionPresentation } from './DisplayHamperDecisionPresentation';
import { calculateDisplayComposition } from './displayWorkingState';
import type { ContextReviewProjection } from './contextReviewModel';
import type { DisplayContextWorkingState, DisplayGiftSetWorkingState } from './contextWorkingModel';
import type { ContextStockReview } from './contextStockReviewModel';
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
  reviewOpen, reviewProjection, stockReview, onAcknowledgeStockException, closeReview, exitPrompt, exitPromptMode, scopeId, resolveExitPrompt,
  scannerOpen, cameraLeaseRequest, handleScannerDetected, closeScanner,
}: DisplayHamperPresentationProps) {
  // Every Detail exit trigger delegates to the Workspace lifecycle coordinator.
  // Keeping animation and state commit in one owner prevents duplicate exits.
  const requestDetailClose = () => { void closeProductDetail(true); };
  const lineQuantities = useMemo(() => new Map(lines.map((line) => [line.rowId, line.quantity])), [lines]);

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
    <div className="display-hamper" data-platform={platform} aria-busy={!workingStateReady || savingWorkingState}>
      <header className="display-hamper__top" data-display-reveal="header">
        <button type="button" className="display-hamper__back" onClick={requestBack}><ArrowLeft size={16} /> Về Hamper Kit</button>
        <div className="display-hamper__identity"><span>SELF-SELECTED HAMPER</span><strong>Hamper tự chọn</strong></div>
        <span className="display-hamper__session-state"><i /> {context?.giftSets.some((giftSet) => giftSet.lines.length > 0) ? 'WORKING · CHƯA COMMIT' : 'WORKSPACE · EMPTY'}</span>
      </header>

      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / PRODUCT COMPOSITION</span><h1>Chọn sản phẩm</h1></div>
        <button type="button" className="display-hamper__seal" data-display-reveal="ornament" onClick={() => void openSessionSwitcher()} aria-label="Mở các phiên làm việc" aria-haspopup="dialog" aria-expanded={sessionSwitcherOpen}>
          <span>GIFT</span><strong>贈</strong><small>WITH CARE</small>
          {savedSessions.length + (interruptedWorking ? 1 : 0) > 0 && <sup>{savedSessions.length + (interruptedWorking ? 1 : 0)}</sup>}
        </button>
      </section>

      {!workingStateReady && <div className="display-hamper__state" role="status"><strong>Đang kiểm tra phiên làm việc</strong><span>Danh mục và trạng thái cục bộ được đọc trong nền.</span></div>}
      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <label className="display-hamper__search"><Search size={18} /><input ref={searchInputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên sản phẩm, barcode, Goldcode, thông tin…" aria-label="Tìm sản phẩm" /><kbd>⌕</kbd></label>
        {scannerAvailable && <button type="button" className="display-hamper__scan" onClick={openScanner}><Barcode size={17} /> Quét barcode</button>}
      </div>

      {scannerNotice && <p className="display-hamper__notice" role="status">{scannerNotice}</p>}
      {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}

      <section className="display-hamper__gift-sets" aria-label="Các cấu hình Gift Set">
        <div className="display-hamper__gift-sets-heading"><strong>Cấu hình Gift Set</strong><button type="button" className="display-hamper__secondary" onClick={onCreateGiftSet}>+ Thêm cấu hình</button></div>
        {context ? <>
          <div className="display-hamper__gift-sets-list">
            {context.giftSets.map((giftSet) => <div className={'display-hamper__gift-set-chip' + (giftSet.id === context.activeGiftSetId ? ' is-active' : '')} key={giftSet.id}>
              <button type="button" onClick={() => onSelectGiftSet(giftSet.id)} aria-pressed={giftSet.id === context.activeGiftSetId}><strong>{giftSet.name}</strong><small>{giftSet.lines.length} sản phẩm</small></button>
              <label><span>SL Hamper</span><input type="number" min={1} step={1} value={giftSet.physicalQuantity} onChange={(event) => onGiftSetQuantityChange(giftSet.id, Math.max(1, Math.floor(Number(event.currentTarget.value) || 1)))} aria-label={'Số lượng vật lý ' + giftSet.name} /></label>
              {context.giftSets.length > 1 && <button type="button" className="display-hamper__secondary" onClick={() => onRemoveGiftSet(giftSet.id)} aria-label={'Xóa ' + giftSet.name}>Xóa</button>}
            </div>)}
          </div>
          {activeGiftSet && <small className="display-hamper__gift-set-active">Đang thao tác: {activeGiftSet.name}. Sản phẩm mới sẽ được thêm vào cấu hình này.</small>}
        </> : <p className="display-hamper__gift-set-empty">Tạo cấu hình Gift Set đầu tiên để bắt đầu lựa chọn sản phẩm.</p>}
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
                <span><b>{describeSession(interruptedWorking)}</b><small>{interruptedWorking.lines.length} mặt hàng · {interruptedWorking.lines.reduce((sum, line) => sum + line.quantity, 0)} đơn vị · cập nhật {describeUpdatedAt(interruptedWorking.updatedAt)}</small></span>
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
                  const summary = calculateDisplayComposition(session.lines);
                  return (
                    <div className="display-hamper__session-row-wrap" key={session.sessionId}>
                      <button type="button" className="display-hamper__session-row" disabled={Boolean(interruptedWorking)} onClick={() => resumeSavedSession(session)}>
                        <span><b>{describeSession(session)}</b><small>{session.lines.length} mặt hàng · {summary.itemCount} đơn vị · {summary.total === null ? 'Chưa đủ dữ liệu giá' : money(summary.total)}<br />Giữ lúc {describeUpdatedAt(session.retainedAt)}</small></span>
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
          <span>CONTEXT · REVIEW</span><h2 id="display-review-title">Rà soát Giỏ Hamper</h2>
          <p>{reviewProjection.summary.giftSetCount} cấu hình · {reviewProjection.summary.physicalHamperCount} Hamper · {reviewProjection.summary.itemCount} đơn vị · {reviewProjection.summary.total === null ? 'Tổng chưa thể xác định' : money(reviewProjection.summary.total)}.</p>
          {reviewProjection.summary.requestedHamperQuantity !== null && reviewProjection.summary.quantityVariance !== null && <p>
            Yêu cầu {reviewProjection.summary.requestedHamperQuantity} Hamper · Đang cấu hình {reviewProjection.summary.physicalHamperCount} · {reviewProjection.summary.quantityVariance < 0 ? 'Thiếu ' + Math.abs(reviewProjection.summary.quantityVariance) : reviewProjection.summary.quantityVariance > 0 ? 'Vượt ' + reviewProjection.summary.quantityVariance : 'Đúng số lượng yêu cầu'}.
          </p>}
          <p>{reviewProjection.blockingCount} vấn đề cấu hình · {reviewProjection.warningCount} cảnh báo · {stockReview.acknowledgementMissingCount} ngoại lệ tồn chưa xác nhận.</p>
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
          {reviewProjection.issues.length > 0 && <div className="display-hamper__review-issues" aria-label="Kết quả kiểm tra">
            {reviewProjection.issues.map((entry, index) => <p key={entry.code + ':' + (entry.giftSetId ?? 'context') + ':' + (entry.rowId ?? 'composition') + ':' + index} data-review-severity={entry.severity}>
              <strong>{entry.severity === 'blocking' ? 'Cần xử lý' : entry.severity === 'warning' ? 'Cảnh báo' : 'Thông tin'}</strong>
              <span>{entry.message}</span><small>{entry.actionHint}</small>
            </p>)}
          </div>}
          <button type="button" className="display-hamper__secondary" onClick={() => void closeReview()}>Quay lại Giỏ Hamper</button>
          <button type="button" className="display-hamper__commit" disabled>Commit chưa khả dụng</button>
          <small>Xác nhận ngoại lệ tồn chỉ thuộc phiên Review hiện tại và chưa được lưu thành bằng chứng của Context. Đây vẫn là rà soát cục bộ; Commit nghiệp vụ chưa khả dụng.</small>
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

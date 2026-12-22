import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type ReactNode, type Ref, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import './display-hamper-surface-tokens.css';
import { ArrowLeft, Barcode, Check, ChevronRight, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import type { CameraLeaseRequest } from '../../../shared/services/cameraSession';
import { DisplaySeasonalScanner } from './DisplaySeasonalScanner';
import { DisplayHamperDetailPresentation } from './DisplayHamperDetailPresentation';
import { DisplayHamperSessionPresentation } from './DisplayHamperSessionPresentation';
import { DisplayHamperDecisionPresentation } from './DisplayHamperDecisionPresentation';
import { calculateDisplayComposition } from './displayWorkingState';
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
  openProductDetailFromResult: (product: DisplayProduct) => void;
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

function formatStockQuantity(stock: number): string {
  return new Intl.NumberFormat('vi-VN').format(stock);
}

function stockTone(stock: number | null): string {
  return stock === null ? 'is-unknown' : stock > 0 ? 'is-in-stock' : 'is-out-of-stock';
}

function describeSession(state: DisplayWorkingState): string {
  return 'Phiên Display · ' + new Date(state.createdAt).toLocaleDateString('vi-VN');
}

function describeUpdatedAt(value: string): string {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

function DisplayHamperExperienceView({
  platform,
  workingStateReady, savingWorkingState, lines, itemCount, total, requestBack,
  sessionSwitcherOpen, openSessionSwitcher, savedSessions, interruptedWorking,
  query, setQuery, scannerAvailable, openScanner, scannerNotice, workingStateError,
  catalogMeta, catalogState, catalogError, loadCatalog, results, resultsRef,
  openProductDetailFromResult, basketElement, sessionSwitcherRef, reviewDialogRef, exitDialogRef, closeSessionSwitcher,
  resumeSavedSession, discardInterruptedWorking, deleteSavedSession, deleteAllSavedSessions,
  detail, detailBackdropRef, detailDialogRef, closeProductDetail, detailQuantity,
  setDetailQuantity, addButtonRef, addAccepted, detailUnavailable, addToHamper,
  reviewOpen, closeReview, exitPrompt, exitPromptMode, scopeId, resolveExitPrompt,
  scannerOpen, cameraLeaseRequest, handleScannerDetected, closeScanner,
}: DisplayHamperPresentationProps) {
  // Every Detail exit trigger delegates to the Workspace lifecycle coordinator.
  // Keeping animation and state commit in one owner prevents duplicate exits.
  const requestDetailClose = () => { void closeProductDetail(true); };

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
        <div className="display-hamper__identity"><span>DISPLAY ATELIER</span><strong>Hamper trưng bày</strong></div>
        <span className="display-hamper__session-state"><i /> {lines.length > 0 ? 'WORKING · CHƯA COMMIT' : 'WORKSPACE · EMPTY'}</span>
      </header>

      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / PRODUCT COMPOSITION</span><h1>Chọn sản phẩm</h1><p>Tìm theo tên, barcode, Goldcode hoặc thông tin nhận diện có trong nguồn Seasonal.</p></div>
        <button type="button" className="display-hamper__seal" data-display-reveal="ornament" onClick={() => void openSessionSwitcher()} aria-label="Mở các phiên làm việc" aria-haspopup="dialog" aria-expanded={sessionSwitcherOpen}>
          <span>GIFT</span><strong>贈</strong><small>WITH CARE</small>
          {savedSessions.length + (interruptedWorking ? 1 : 0) > 0 && <sup>{savedSessions.length + (interruptedWorking ? 1 : 0)}</sup>}
        </button>
      </section>

      {!workingStateReady && <div className="display-hamper__state" role="status"><strong>Đang kiểm tra phiên làm việc</strong><span>Danh mục và trạng thái cục bộ được đọc trong nền.</span></div>}
      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <label className="display-hamper__search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên sản phẩm, barcode, Goldcode, thông tin…" aria-label="Tìm sản phẩm" /><kbd>⌕</kbd></label>
        {scannerAvailable && <button type="button" className="display-hamper__scan" onClick={openScanner}><Barcode size={17} /> Quét barcode</button>}
      </div>

      {scannerNotice && <p className="display-hamper__notice" role="status">{scannerNotice}</p>}
      {workingStateError && <p className="display-hamper__notice is-error" role="alert">{workingStateError}</p>}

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
          {catalogState === 'ready' && results.length > 0 && <div ref={resultsRef} className="display-hamper__results" aria-live="polite">
            {results.map((product, index) => <button type="button" className="display-hamper__result" key={product.rowId}
              data-display-reveal="product" data-product-index={index} data-display-result-id={product.rowId}
              data-display-price={product.displayPrice.effectiveUnitPrice ?? 'unresolved'} data-display-stock={product.stock ?? 'unknown'} data-display-promotion-note={product.displayPrice.promotionNote ?? ''}
              onClick={() => openProductDetailFromResult(product)}>
              <span className="display-hamper__result-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="display-hamper__result-copy"><strong>{product.name}</strong><small>{product.goldcode} {product.barcode ? '· ' + product.barcode : ''}</small><span>{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</span></span>
              <span className="display-hamper__result-meta">
                <span className="display-hamper__price-tag" data-display-price-value>{product.displayPrice.effectiveUnitPrice === null ? 'Chưa rõ giá' : money(product.displayPrice.effectiveUnitPrice)}</span>
                {product.displayPrice.presentation === 'discount' && product.displayPrice.discountPercentage !== null && product.displayPrice.regularUnitPrice !== null
                  && <small className="display-hamper__discount">-{product.displayPrice.discountPercentage}% · <s>{money(product.displayPrice.regularUnitPrice)}</s></small>}
                {product.displayPrice.programTags.length > 0 && <span className="display-hamper__program-tags" data-display-program-tags>{product.displayPrice.programTags.map((tag) => <small className="display-hamper__program-tag" key={tag}>{tag}</small>)}</span>}
                {product.displayPrice.promotionNote
                  && <small className="display-hamper__promotion-note-inline" data-display-promotion-note-value>{product.displayPrice.promotionNote}</small>}
                {product.stock !== null && product.stock > 0 && <><small className="display-hamper__stock-status is-in-stock" data-display-stock-value>Còn hàng</small><small className="display-hamper__stock-quantity-tag">{formatStockQuantity(product.stock)}</small></>}
                {product.stock === 0 && <small className="display-hamper__stock-state-tag is-out-of-stock" data-display-stock-value>Hết hàng</small>}
                {product.stock === null && <small className="display-hamper__stock-status is-unknown" data-display-stock-value>Tồn chưa rõ</small>}
              </span>
              <ChevronRight size={17} />
            </button>)}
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
        content={
        <div className="display-hamper__sheet">
        <div className="display-hamper__sheet-handle" />
        <button type="button" className="display-hamper__sheet-close" data-dialog-initial-focus onClick={requestDetailClose} aria-label="Đóng chi tiết"><X size={18} /></button>
        <div className="display-hamper__detail-scroll-content">
        <span className="display-hamper__detail-kicker" data-detail-motion="context">PRODUCT DETAIL · {detail.source || 'SEASONAL'}</span>
        <h2 id="display-detail-title" data-detail-motion="product-name">{detail.name}</h2>
        <div className="display-hamper__detail-identifiers" data-detail-motion="identifiers"><span>Goldcode <b data-detail-motion="code-value">{detail.goldcode || '—'}</b></span><span>Barcode <b data-detail-motion="code-value">{detail.barcode || '—'}</b></span></div>
        <div className="display-hamper__detail-price" data-detail-motion="commercial-facts" data-price-state={detail.displayPrice.presentation} data-stock-state={stockTone(detail.stock)}>
          <div>
            <span>{detail.displayPrice.presentation === 'discount' ? 'Giá chương trình' : detail.displayPrice.presentation === 'special' ? 'Giá thường' : 'Giá bán'}</span>
            <strong className="display-hamper__detail-price-tag" data-detail-motion="price-value">{detail.displayPrice.effectiveUnitPrice === null ? 'Chưa xác định' : money(detail.displayPrice.effectiveUnitPrice)}</strong>
            {detail.displayPrice.presentation === 'discount' && detail.displayPrice.discountPercentage !== null && detail.displayPrice.regularUnitPrice !== null
              && <small className="display-hamper__discount-detail"><s>{money(detail.displayPrice.regularUnitPrice)}</s> · Giảm {detail.displayPrice.discountPercentage}%</small>}
            {detail.displayPrice.programTags.length > 0 && <div className="display-hamper__program-tags display-hamper__detail-program-tags" data-detail-motion="program-tags">{detail.displayPrice.programTags.map((tag) => <small className="display-hamper__program-tag" key={tag}>{tag}</small>)}</div>}
          </div>
          <div className="display-hamper__detail-stock">
            <span>Tình trạng hàng</span>
            {detail.stock !== null && detail.stock > 0 && <><strong className="is-in-stock" data-detail-motion="stock-state">Còn hàng</strong><b className="display-hamper__stock-quantity-tag">{formatStockQuantity(detail.stock)}</b></>}
            {detail.stock === 0 && <strong className="display-hamper__stock-state-tag is-out-of-stock" data-detail-motion="stock-state">Hết hàng</strong>}
            {detail.stock === null && <strong className="is-unknown" data-detail-motion="stock-state">Tồn chưa rõ</strong>}
          </div>
        </div>
        {detail.displayPrice.promotionNote && <p className="display-hamper__promotion-note" data-detail-motion="promotion-context">{detail.displayPrice.promotionNote}</p>}
        {(detail.information || detail.sourceUpdatedAt || detail.identityMode || detail.displayPrice.raw) && <details key={detail.rowId} className="display-hamper__detail-disclosure" data-detail-motion="disclosure-trigger">
          <summary><span>Thông tin bổ sung</span><small>Chi tiết nguồn, định danh và mô tả sản phẩm</small></summary>
          <div className="display-hamper__detail-disclosure-content">
            {detail.information && <section className="display-hamper__detail-information"><span>THÔNG TIN SẢN PHẨM</span><p>{detail.information}</p></section>}
            {detail.displayPrice.raw && <details className="display-hamper__source-price"><summary>Thông tin giá nguồn</summary><p>{detail.displayPrice.raw}</p></details>}
            <div className="display-hamper__detail-source"><span>Cập nhật nguồn</span><b>{detail.sourceUpdatedAt || 'Không có thông tin'}</b><span>Định danh</span><b>{detail.identityAmbiguous ? 'Chưa đủ duy nhất · Không thể chọn' : detail.identityMode}</b></div>
          </div>
        </details>}
        </div>
        <div className="display-hamper__detail-add" data-detail-motion="primary-action">
          <div className="display-hamper__quantity"><button type="button" onClick={() => setDetailQuantity((value) => Math.max(1, value - 1))} aria-label="Giảm số lượng"><Minus size={14} /></button><b>{detailQuantity}</b><button type="button" onClick={() => setDetailQuantity((value) => value + 1)} aria-label="Tăng số lượng"><Plus size={14} /></button></div>
          <div className="display-hamper__add-control">
            <button
              ref={addButtonRef}
              type="button"
              className={'display-hamper__add' + (addAccepted ? ' is-accepted' : '') + (detailUnavailable || detail.identityAmbiguous || detail.stock === null || detail.stock <= 0 ? ' is-blocked' : '')}
              disabled={detailUnavailable || detail.identityAmbiguous || detail.stock === null || detail.stock <= 0}
              aria-label={detailUnavailable ? 'Không còn trong snapshot' : detail.identityAmbiguous ? 'Cần xác minh định danh' : detail.stock === null ? 'Chưa có dữ liệu tồn' : detail.stock <= 0 ? 'Hết hàng' : addAccepted ? 'Đã thêm vào Giỏ Hamper' : 'Thêm vào Giỏ Hamper'}
              title={detailUnavailable ? 'Đóng chi tiết và tìm lại sản phẩm từ nguồn hiện tại.' : detail.identityAmbiguous ? 'Không tự chọn hoặc gộp dòng hàng trùng định danh.' : detail.stock === null ? 'Tồn kho chưa xác định; hệ thống không tự suy diễn là còn hàng.' : detail.stock <= 0 ? 'Tồn snapshot bằng 0; không thể thêm mới.' : undefined}
              onClick={() => void addToHamper()}
            >
              <span className="display-hamper__add-icon">{detailUnavailable || detail.identityAmbiguous || detail.stock === null || detail.stock <= 0 ? <X size={16} /> : addAccepted ? <Check size={16} /> : <Plus size={16} />}</span>
              <span>{detailUnavailable ? 'Không còn trong snapshot' : detail.identityAmbiguous ? 'Cần xác minh định danh' : detail.stock === null ? 'Chưa rõ tồn kho' : detail.stock <= 0 ? 'Hết hàng' : addAccepted ? 'Đã thêm vào Giỏ Hamper' : 'Thêm vào Giỏ Hamper'}</span>
            </button>
          </div>
        </div>
        </div>
        }
      />}

      {reviewOpen && <DisplayHamperDecisionPresentation platform={platform} kind="review" dialogRef={reviewDialogRef} labelledBy="display-review-title" onBackdropDismiss={() => void closeReview()}>
          <button type="button" className="display-hamper__sheet-close" onClick={() => void closeReview()} aria-label="Đóng rà soát"><X size={18} /></button>
          <span>WORKING SESSION · REVIEW</span><h2 id="display-review-title">Rà soát Giỏ Hamper</h2>
          <p>{itemCount} đơn vị · {lines.length} mặt hàng · {total === null ? 'Tổng chưa thể xác định' : money(total)}.</p>
          <p>{lines.filter((line) => line.collectionState === 'needs-resolution' || line.sourceMissing).length} dòng còn trạng thái nguồn / thu gom cần xử lý.</p>
          <div className="display-hamper__review-lines">{lines.map((line) => <div key={line.rowId}><span>{line.name} × {line.quantity}</span><b>{line.appliedUnitPrice === null ? 'Chưa rõ giá' : money(line.appliedUnitPrice * line.quantity)}</b></div>)}</div>
          <button type="button" className="display-hamper__secondary" onClick={() => void closeReview()}>Quay lại Giỏ Hamper</button>
          <button type="button" className="display-hamper__commit" disabled>Commit chưa khả dụng</button>
          <small>Không giả lập thành công: commit cần trusted site scope và quyền ghi được xác thực phía server.</small>
        </DisplayHamperDecisionPresentation>}

      {exitPrompt && <DisplayHamperDecisionPresentation platform={platform} kind="exit" dialogRef={exitDialogRef} labelledBy="display-exit-title">
          <span>WORKING SESSION</span>
          <h2 id="display-exit-title">{exitPromptMode === 'exit' ? 'Rời không gian trưng bày?' : 'Đổi phiên làm việc?'}</h2>
          <p>{scopeId
            ? 'Phiên hiện tại có ' + lines.length + ' mặt hàng. Hãy quyết định giữ lại để tiếp tục sau, bỏ phần thao tác đang làm, hoặc ở lại.'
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

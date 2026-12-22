import { useEffect, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { Check, ChevronDown, Minus, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import type { DisplayWorkingLine } from './displayHamperData';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import './display-hamper-basket.css';

type Props = {
  platform: RetailPlatform;
  lines: DisplayWorkingLine[];
  itemCount: number;
  total: number | null;
  unresolvedCount: number;
  issueCount: number;
  expanded: boolean;
  detailOpen: boolean;
  scannerOpen: boolean;
  prefersReducedMotion: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onQuantityChange: (rowId: string, delta: number) => void;
  onRemove: (rowId: string) => void;
  onResolveCollection: (rowId: string, collected: boolean) => void;
  onReview: () => void;
};

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

export function DisplayHamperBasket({
  platform, lines, itemCount, total, unresolvedCount, issueCount, expanded, detailOpen, scannerOpen,
  prefersReducedMotion, onExpandedChange, onQuantityChange, onRemove, onResolveCollection, onReview,
}: Props) {
  const dockRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const activeAnimationRef = useRef<Animation | null>(null);
  const previousExpandedRef = useRef(expanded);
  const previousLineStateRef = useRef(new Map<string, { quantity: number; price: number | null; note: string | null }>());
  const previousTotalRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock || prefersReducedMotion) return;
    // Basket is a flex participant inside the Mobile Detail rail as well as
    // a dock in Search. Do not animate its transform: a transformed rail child
    // visually leaves its allocated flex slot, so getBoundingClientRect() and
    // the adjacent Detail surface disagree while the entrance is running.
    // Opacity keeps the entrance feedback without moving the measured surface.
    const animation = dock.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 180, easing: 'ease-out', fill: 'both' },
    );
    return () => animation.cancel();
  }, [prefersReducedMotion]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const previousExpanded = previousExpandedRef.current;
    previousExpandedRef.current = expanded;
    if (previousExpanded === expanded) return;

    activeAnimationRef.current?.cancel();
    const currentHeight = panel.getBoundingClientRect().height;
    const dock = dockRef.current;
    const isMobileDetailRail = dock?.dataset.basketPlatform === 'mobile' && dock.classList.contains('is-detail-context');
    const dockMaxHeight = dock ? Number.parseFloat(getComputedStyle(dock).maxHeight) : Number.NaN;
    const summaryHeight = dock?.querySelector<HTMLElement>('.display-hamper-basket__summary')?.getBoundingClientRect().height ?? 0;
    // The rail's max-height is the actual cap for the complete Basket
    // (summary + panel). Derive the panel budget from that cap, not from
    // dock.clientHeight: while collapsed clientHeight equals summaryHeight,
    // which incorrectly produces a zero-height opening animation.
    const availablePanelHeight = Number.isFinite(dockMaxHeight)
      ? Math.max(0, dockMaxHeight - summaryHeight)
      : panel.scrollHeight;
    const targetHeight = expanded ? Math.min(panel.scrollHeight, availablePanelHeight) : 0;
    panel.style.height = String(currentHeight) + 'px';
    panel.style.opacity = '1';

    if (prefersReducedMotion) {
      panel.style.height = expanded ? 'auto' : '0px';
      panel.style.opacity = expanded ? '1' : '0';
      return;
    }

    const animation = panel.animate(
      [
        { height: String(currentHeight) + 'px', opacity: expanded ? 0.72 : 1 },
        { height: String(targetHeight) + 'px', opacity: expanded ? 1 : 0 },
      ],
      { duration: expanded ? 320 : 250, easing: expanded ? 'cubic-bezier(.2,.82,.18,1)' : 'cubic-bezier(.4,0,.7,.2)', fill: 'both' },
    );
    activeAnimationRef.current = animation;
    void animation.finished.then(() => {
      if (activeAnimationRef.current !== animation) return;
      panel.style.height = expanded ? 'auto' : '0px';
      panel.style.opacity = expanded ? '1' : '0';
      activeAnimationRef.current = null;
      animation.cancel();
    }).catch(() => undefined);

    return () => {
      animation.cancel();
      if (activeAnimationRef.current === animation) activeAnimationRef.current = null;
    };
  }, [expanded, prefersReducedMotion]);

  useLayoutEffect(() => {
    if (panelRef.current) panelRef.current.inert = !expanded;
  }, [expanded]);

  useEffect(() => {
    const previous = previousLineStateRef.current;
    const next = new Map<string, { quantity: number; price: number | null; note: string | null }>();
    const root = dockRef.current;
    for (const line of lines) {
      const current = { quantity: line.quantity, price: line.appliedUnitPrice, note: line.promotionNote ?? null };
      const before = previous.get(line.rowId);
      next.set(line.rowId, current);
      if (!root || prefersReducedMotion) continue;
      const article = Array.from(root.querySelectorAll<HTMLElement>('[data-display-line-row]'))
        .find((node) => node.dataset.displayLineRow === line.rowId);
      if (!article) continue;
      if (!before) {
        article.animate(
          [{ opacity: 0, transform: 'translate3d(0,12px,0) scale(.985)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }],
          { duration: 320, easing: 'cubic-bezier(.2,.82,.18,1)' },
        );
        continue;
      }
      if (before.quantity !== current.quantity) {
        article.querySelector<HTMLElement>('[data-display-line-quantity]')?.animate(
          [{ transform: 'scale(1)', color: '#593d3b' }, { transform: 'scale(1.18)', color: '#9a5b43' }, { transform: 'scale(1)', color: '#593d3b' }],
          { duration: 260, easing: 'cubic-bezier(.2,.85,.25,1.1)' },
        );
      }
      if (before.price !== current.price || before.note !== current.note) {
        article.querySelector<HTMLElement>('.display-hamper-basket__line-price')?.animate(
          [{ opacity: .55, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
    }
    previousLineStateRef.current = next;
  }, [lines, prefersReducedMotion]);

  useEffect(() => {
    const previousTotal = previousTotalRef.current;
    previousTotalRef.current = total;
    if (previousTotal === total || prefersReducedMotion) return;
    const value = dockRef.current?.querySelector<HTMLElement>('.display-hamper-basket__summary-total strong');
    value?.animate(
      [{ transform: 'translateY(3px) scale(.97)', opacity: .55 }, { transform: 'translateY(0) scale(1)', opacity: 1 }],
      { duration: 300, easing: 'cubic-bezier(.2,.85,.25,1.1)' },
    );
  }, [total, prefersReducedMotion]);

  useEffect(() => {
    // Scanner is the topmost modal. Keep Basket expansion state untouched while it owns Escape.
    if (!expanded || detailOpen || scannerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onExpandedChange(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [detailOpen, expanded, scannerOpen, onExpandedChange]);

  if (lines.length === 0) return null;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = event.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    if (delta < -24) onExpandedChange(true);
    else if (delta > 24) onExpandedChange(false);
  };

  const removeWithFeedback = (event: MouseEvent<HTMLButtonElement>, rowId: string) => {
    const line = event.currentTarget.closest<HTMLElement>('.display-hamper-basket__line');
    if (!line || prefersReducedMotion) {
      onRemove(rowId);
      return;
    }
    const animation = line.animate(
      [
        { opacity: 1, transform: 'translateX(0)', maxHeight: String(line.offsetHeight) + 'px' },
        { opacity: 0, transform: 'translateX(12px)', maxHeight: '0px' },
      ],
      { duration: 190, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' },
    );
    void animation.finished.then(() => onRemove(rowId)).catch(() => undefined);
  };

  const rootClass = 'display-hamper-basket' + (expanded ? ' is-expanded' : '') + (detailOpen ? ' is-detail-context' : '');
  const summary = (
      <button type="button" className="display-hamper-basket__summary" aria-expanded={expanded}
        aria-controls="display-hamper-basket-panel" onClick={() => onExpandedChange(!expanded)}>
        <span className="display-hamper-basket__icon"><ShoppingBasket size={19} /></span>
        <span className="display-hamper-basket__summary-copy">
          <strong>Giỏ Hamper</strong>
          <small>{lines.length} mặt hàng · {itemCount} đơn vị</small>
          {issueCount > 0 && <small className="display-hamper-basket__issue">{issueCount} dòng cần xử lý</small>}
        </span>
        <span className="display-hamper-basket__summary-total">
          <small>{total === null ? 'CẦN XÁC MINH' : 'TỔNG TẠM TÍNH'}</small>
          <strong className={total === null ? 'is-unresolved' : ''} aria-live="polite">{total === null ? 'Chưa đủ dữ liệu giá' : money(total)}</strong>
        </span>
        <ChevronDown className="display-hamper-basket__chevron" size={17} />
      </button>
  );
  const panel = (
      <div ref={panelRef} id="display-hamper-basket-panel" className="display-hamper-basket__panel"
        role="region" aria-label="Sản phẩm trong Giỏ Hamper" aria-hidden={!expanded}>
        <div className="display-hamper-basket__handle" role="separator"
          aria-label="Vuốt lên để mở rộng hoặc vuốt xuống để thu gọn Giỏ Hamper"
          onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragStartYRef.current = null; }}>
          <span />
        </div>
        <div className="display-hamper-basket__lines">
          {lines.map((line) => {
            const subtotal = line.appliedUnitPrice === null ? null : line.appliedUnitPrice * line.quantity;
            return (
              <article className="display-hamper-basket__line" key={line.rowId} data-display-line-row={line.rowId}>
                <div className="display-hamper-basket__line-main">
                  <strong>{line.name}</strong>
                  <small>{line.goldcode} · {line.barcode || 'Chưa có barcode'}</small>
                  <div className="display-hamper-basket__line-actions">
                    <button type="button" onClick={() => onQuantityChange(line.rowId, -1)} aria-label={'Giảm số lượng ' + line.name}><Minus size={14} /></button>
                    <b data-display-line-quantity>{line.quantity}</b>
                    <button type="button" onClick={() => onQuantityChange(line.rowId, 1)} aria-label={'Tăng số lượng ' + line.name}><Plus size={14} /></button>
                    <button type="button" className="display-hamper-basket__remove" onClick={(event) => removeWithFeedback(event, line.rowId)} aria-label={'Bỏ ' + line.name + ' khỏi Giỏ Hamper'}><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="display-hamper-basket__line-price">
                  {line.appliedUnitPrice === null ? <strong className="is-unresolved">Chưa xác định giá</strong> : (
                    <>
                      {line.pricePresentation === 'discount' && line.discountPercentage !== null && line.discountPercentage !== undefined && line.regularUnitPrice !== null && line.regularUnitPrice !== undefined
                        && <small><s>{money(line.regularUnitPrice)}</s> · -{line.discountPercentage}%</small>}
                      <small>{money(line.appliedUnitPrice)} × {line.quantity}</small>
                      <strong>{money(subtotal ?? 0)}</strong>
                    </>
                  )}
                  {line.promotionNote
                    && <small className="display-hamper-basket__promotion-note">{line.promotionNote}</small>}
                </div>
                {line.sourceMissing && <p className="display-hamper-basket__line-warning">Nguồn hoặc định danh đã thay đổi. Giữ nguyên dòng hàng và cần xác minh trước khi tiếp tục.</p>}
                {line.collectionState === 'needs-resolution' && (
                  <div className="display-hamper-basket__collection">
                    <strong>Snapshot mới báo tồn bằng 0</strong>
                    <span>Sản phẩm đã được gom thực tế hay chỉ chọn tham chiếu?</span>
                    <div>
                      <button type="button" onClick={() => onResolveCollection(line.rowId, false)}>Chưa gom · Bỏ dòng</button>
                      <button type="button" onClick={() => onResolveCollection(line.rowId, true)}><Check size={13} /> Đã gom · Giữ lại</button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <footer className="display-hamper-basket__footer">
          
          {unresolvedCount > 0 && <small>{unresolvedCount} dòng chưa đủ căn cứ để tính tổng hoàn chỉnh.</small>}
          <div className="display-hamper-basket__footer-actions">
            <button type="button" className="display-hamper-basket__review" onClick={onReview}>Rà soát giỏ</button>
          </div>
        </footer>
      </div>
  );

  if (platform === 'mobile') {
    return (
      <aside ref={dockRef} className={rootClass} aria-label="Giỏ Hamper" data-display-reveal="basket" data-basket-platform="mobile">
        <div className="display-hamper-basket__mobile-composition">
          <div className="display-hamper-basket__mobile-dock">{summary}</div>
          <div className="display-hamper-basket__mobile-sheet">{panel}</div>
        </div>
      </aside>
    );
  }

  return (
    <aside ref={dockRef} className={rootClass} aria-label="Giỏ Hamper" data-display-reveal="basket" data-basket-platform={platform}>
      {summary}
      {panel}
    </aside>
  );
}


import { useEffect, useRef } from 'react';
import { Plus, ShoppingBasket, X } from 'lucide-react';
import { formatHamperMoney, type HamperProduct } from './hamperPricing';

type Props = {
  product: HamperProduct | null;
  busy: boolean;
  workspaceRestored: boolean;
  onClose: () => void;
  onAdd: (product: HamperProduct) => void;
};


export default function HamperProductDetailSheet({
  product,
  busy,
  workspaceRestored,
  onClose,
  onAdd,
}: Props) {
  const isOpen = Boolean(product);
  const dialogRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(focusableSelector) ?? []);
    focusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = focusable();
      if (nodes.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen]);

  if (!product) return null;
  const hasPrice = product.price.valid && product.price.appliedPrice !== null;
  const canAdd = !busy && workspaceRestored && hasPrice && product.stock !== null && product.stock > 0;

  return (
    <div
      className="tet-hamper-detail-layer"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section ref={dialogRef} className="tet-hamper-detail" role="dialog" aria-modal="true" aria-labelledby="tet-hamper-detail-title" tabIndex={-1}>
        <header className="tet-hamper-detail__header">
          <span>Thông tin sản phẩm</span>
          <button type="button" aria-label="Đóng thông tin sản phẩm" onClick={onClose}><X size={19} /></button>
        </header>
        <div className="tet-hamper-detail__media">
          {product.imageUrl
            ? <img src={product.imageUrl} alt={product.name} />
            : <ShoppingBasket size={42} />}
        </div>
        <div className="tet-hamper-detail__content">
          <span className="tet-hamper-detail__source">{product.source}</span>
          <h2 id="tet-hamper-detail-title">{product.name}</h2>
          {hasPrice ? (
            <div className="tet-hamper-detail__price">
              <strong>{formatHamperMoney(product.price.appliedPrice!)}</strong>
              {product.price.regularPrice !== null && <del>{formatHamperMoney(product.price.regularPrice)}</del>}
              {product.price.promotionLabel && <span>{product.price.promotionLabel}</span>}
            </div>
          ) : (
            <p className="tet-hamper-alert tet-hamper-alert--warning">{product.price.error || 'Chưa xác định được giá bán.'}</p>
          )}
          <div className={'tet-hamper-detail__stock' + (product.stock === null || product.stock <= 0 ? ' is-low' : '')}>
            <span>{product.stock === null ? 'Chưa xác định tồn' : product.stock <= 0 ? 'Hiện đã hết hàng' : 'Còn hàng'}</span>
            {product.stock !== null && <strong>{new Intl.NumberFormat('vi-VN').format(product.stock)}</strong>}
          </div>
          {product.price.savingAmount > 0 && (
            <p className="tet-hamper-detail__saving">Tiết kiệm {formatHamperMoney(product.price.savingAmount)} ({Math.round(product.price.savingPercent)}%)</p>
          )}
          <dl className="tet-hamper-detail__identifiers">
            <div><dt>Mã hàng</dt><dd>{product.goldcode}</dd></div>
            <div><dt>Mã vạch</dt><dd>{product.barcode || 'Chưa có'}</dd></div>
          </dl>
          <button type="button" className="tet-hamper-detail__add" disabled={!canAdd} onClick={() => { onAdd(product); onClose(); }}>
            <Plus size={18} /> Thêm vào bộ quà
          </button>
        </div>
      </section>
    </div>
  );
}

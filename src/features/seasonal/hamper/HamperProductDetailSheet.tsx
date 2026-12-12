import { useEffect, useState, type AnimationEvent } from 'react';
import { Plus, ShoppingBasket, X } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionSheet, useMotionState } from '../../../shared/motion';
import { formatHamperMoney, type HamperProduct } from './hamperPricing';
import { useModalFocus } from './useModalFocus';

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
  const [exiting, setExiting] = useState(false);
  const { prefersReducedMotion } = useMotionState();
  const requestClose = () => {
    if (exiting) return;
    if (prefersReducedMotion) onClose();
    else setExiting(true);
  };
  const handleAnimationEnd = (event: AnimationEvent<HTMLElement>) => {
    if (exiting && event.target === event.currentTarget && event.animationName === 'motion-sheet-exit') onClose();
  };
  const dialogRef = useModalFocus<HTMLElement>(Boolean(product), requestClose);
  useEffect(() => { if (product) setExiting(false); }, [product]);
  if (!product) return null;
  const hasPrice = product.price.valid && product.price.appliedPrice !== null;
  const canAdd = !busy && workspaceRestored && hasPrice && product.stock !== null && product.stock > 0;

  return (
    <div
      className="tet-hamper-detail-layer motion-backdrop"
      data-motion-preset="sheet-backdrop"
      data-motion-state={exiting ? 'exit' : 'enter'}
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}
    >
      <MotionSheet ref={dialogRef} className="tet-hamper-detail" exiting={exiting} onAnimationEnd={handleAnimationEnd} role="dialog" aria-modal="true" aria-labelledby="tet-hamper-detail-title" tabIndex={-1}>
        <header className="tet-hamper-detail__header">
          <span>Thông tin sản phẩm</span>
          <button type="button" aria-label="Đóng thông tin sản phẩm" onClick={requestClose}><Icon icon={X} size={19} /></button>
        </header>
        <div className="tet-hamper-detail__media">
          {product.imageUrl
            ? <img src={product.imageUrl} alt={product.name} />
            : <Icon icon={ShoppingBasket} size={42} />}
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
          <MotionButton variant="brand" type="button" className="tet-hamper-detail__add" disabled={!canAdd} onClick={() => { onAdd(product); requestClose(); }}>
            <Icon icon={Plus} size={18} /> Thêm vào bộ quà
          </MotionButton>
        </div>
      </MotionSheet>
    </div>
  );
}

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
  const [displayProduct, setDisplayProduct] = useState(product);
  const [exiting, setExiting] = useState(false);
  const { prefersReducedMotion } = useMotionState();
  const finishClose = () => {
    setDisplayProduct(null);
    setExiting(false);
    onClose();
  };
  const requestClose = () => {
    if (!displayProduct || exiting) return;
    if (prefersReducedMotion) finishClose();
    else setExiting(true);
  };
  const handleAnimationEnd = (event: AnimationEvent<HTMLElement>) => {
    if (exiting && event.target === event.currentTarget && event.animationName === 'motion-sheet-exit') finishClose();
  };
  const dialogRef = useModalFocus<HTMLElement>(Boolean(displayProduct), requestClose);
  useEffect(() => {
    if (product) {
      setDisplayProduct(product);
      setExiting(false);
    } else if (displayProduct && !exiting) {
      if (prefersReducedMotion) setDisplayProduct(null);
      else setExiting(true);
    }
  }, [product, displayProduct, exiting, prefersReducedMotion]);
  if (!displayProduct) return null;
  const activeProduct = displayProduct;
  const hasPrice = activeProduct.price.valid && activeProduct.price.appliedPrice !== null;
  const canAdd = !busy && workspaceRestored && hasPrice && activeProduct.stock !== null && activeProduct.stock > 0;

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
          {activeProduct.imageUrl
            ? <img src={activeProduct.imageUrl} alt={activeProduct.name} />
            : <Icon icon={ShoppingBasket} size={42} />}
        </div>
        <div className="tet-hamper-detail__content">
          <span className="tet-hamper-detail__source">{activeProduct.source}</span>
          <h2 id="tet-hamper-detail-title">{activeProduct.name}</h2>
          {hasPrice ? (
            <div className="tet-hamper-detail__price">
              <strong>{formatHamperMoney(activeProduct.price.appliedPrice!)}</strong>
              {activeProduct.price.regularPrice !== null && <del>{formatHamperMoney(activeProduct.price.regularPrice)}</del>}
              {activeProduct.price.promotionLabel && <span>{activeProduct.price.promotionLabel}</span>}
            </div>
          ) : (
            <p className="tet-hamper-alert tet-hamper-alert--warning">{activeProduct.price.error || 'Chưa xác định được giá bán.'}</p>
          )}
          <div className={'tet-hamper-detail__stock' + (activeProduct.stock === null || activeProduct.stock <= 0 ? ' is-low' : '')}>
            <span>{activeProduct.stock === null ? 'Chưa xác định tồn' : activeProduct.stock <= 0 ? 'Hiện đã hết hàng' : 'Còn hàng'}</span>
            {activeProduct.stock !== null && <strong>{new Intl.NumberFormat('vi-VN').format(activeProduct.stock)}</strong>}
          </div>
          {activeProduct.price.savingAmount > 0 && (
            <p className="tet-hamper-detail__saving">Tiết kiệm {formatHamperMoney(activeProduct.price.savingAmount)} ({Math.round(activeProduct.price.savingPercent)}%)</p>
          )}
          <dl className="tet-hamper-detail__identifiers">
            <div><dt>Mã hàng</dt><dd>{activeProduct.goldcode}</dd></div>
            <div><dt>Mã vạch</dt><dd>{activeProduct.barcode || 'Chưa có'}</dd></div>
          </dl>
          <MotionButton variant="brand" type="button" className="tet-hamper-detail__add" disabled={!canAdd} onClick={() => { onAdd(activeProduct); requestClose(); }}>
            <Icon icon={Plus} size={18} /> Thêm vào bộ quà
          </MotionButton>
        </div>
      </MotionSheet>
    </div>
  );
}

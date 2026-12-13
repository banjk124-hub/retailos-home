import { Plus, Search, ShoppingBasket } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import { formatHamperMoney, type HamperProduct } from './hamperPricing';

type Props = {
  query: string;
  catalogReady: boolean;
  products: HamperProduct[];
  busy: boolean;
  workspaceRestored: boolean;
  onOpenProduct: (product: HamperProduct) => void;
  onAddProduct: (product: HamperProduct) => void;
};


export default function HamperProductResults({
  query,
  catalogReady,
  products,
  busy,
  workspaceRestored,
  onOpenProduct,
  onAddProduct,
}: Props) {
  if (!catalogReady) {
    return (
      <div className="tet-hamper-search-empty">
        <span className="tet-hamper-search-empty__icon"><Icon icon={Search} size={28} /></span>
        <strong>Chưa có danh mục sản phẩm</strong>
        <p>Kết nối mạng để tải danh mục trước khi chọn quà.</p>
      </div>
    );
  }

  if (!query.trim()) {
    return (
      <div className="tet-hamper-search-empty">
        <span className="tet-hamper-search-empty__icon"><Icon icon={Search} size={28} /></span>
        <strong>Tìm món quà phù hợp</strong>
        <p>Nhập tên hoặc mã sản phẩm. Bạn cũng có thể quét mã vạch để tìm nhanh.</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="tet-hamper-empty-search">
        <Icon icon={Search} size={25} />
        <strong>Chưa tìm thấy sản phẩm phù hợp</strong>
        <span>Thử tên khác hoặc quét lại mã vạch.</span>
      </div>
    );
  }

  return (
    <div className="tet-hamper-products">
      {products.map((product, index) => (
        <Surface as="article" variant="raised" interactive className="tet-hamper-product" key={product.catalogRowId ?? `${product.goldcode}:${index}`}>
          <MotionButton variant="control"
            type="button"
            className="tet-hamper-product__detail"
            onClick={() => onOpenProduct(product)}
            aria-label={'Xem thông tin ' + product.name}
          >
            {product.imageUrl
              ? <img src={product.imageUrl} alt="" loading="lazy" />
              : <span className="tet-hamper-product__image"><Icon icon={ShoppingBasket} size={25} /></span>}
            <span className="tet-hamper-product__body">
              <small className="tet-hamper-product__source">{product.source}</small>
              <strong>{product.name}</strong>
              {product.price.valid && product.price.appliedPrice !== null ? (
                <span className="tet-hamper-product__price">
                  <strong>{formatHamperMoney(product.price.appliedPrice)}</strong>
                  {product.price.regularPrice !== null && <del>{formatHamperMoney(product.price.regularPrice)}</del>}
                </span>
              ) : (
                <span className="tet-hamper-line__warning">{product.price.error || 'Chưa xác định được giá bán'}</span>
              )}
              <span className="tet-hamper-product__meta">
                {product.catalogIdentityAmbiguous && <em className="tet-hamper-line__warning">Không thể phân biệt dòng</em>}
                {product.price.promotionLabel && <em>{product.price.promotionLabel}</em>}
                <span className={product.stock === null || product.stock <= 0 ? 'is-low' : 'is-available'}>
                  {product.stock === null ? 'Chưa rõ tồn' : product.stock <= 0 ? 'Hết hàng' : 'Còn ' + new Intl.NumberFormat('vi-VN').format(product.stock)}
                </span>
              </span>
            </span>
          </MotionButton>
          <MotionButton
            variant="brand"
            type="button"
            className="tet-hamper-add"
            aria-label={'Thêm ' + product.name + ' vào bộ quà'}
            disabled={busy || !workspaceRestored || !product.price.valid || product.stock === null || product.stock <= 0 || Boolean(product.catalogIdentityAmbiguous)}
            onClick={() => onAddProduct(product)}
          >
            <Icon icon={Plus} size={17} /><span>Thêm</span>
          </MotionButton>
        </Surface>
      ))}
    </div>
  );
}

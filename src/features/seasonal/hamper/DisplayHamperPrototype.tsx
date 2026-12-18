import { useMemo, useState } from 'react';
import { ArrowLeft, Barcode, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import './DisplayHamperPrototype.css';

type Product = { id: string; name: string; barcode: string; price: number; stock: number; category: string; emoji: string; description: string };
const PRODUCTS: Product[] = [
  { id: 'tea', name: 'Hộp trà sen thượng hạng', barcode: '8938501230011', price: 185000, stock: 42, category: 'Quà biếu', emoji: '🍵', description: 'Hộp trà quà biếu, thiết kế trang nhã cho mùa Tết.' },
  { id: 'cookie', name: 'Bánh quy bơ hộp thiếc', barcode: '8934567890123', price: 129000, stock: 28, category: 'Thực phẩm', emoji: '🍪', description: 'Bánh quy bơ đóng hộp thiếc, phù hợp phối cùng trà.' },
  { id: 'cashew', name: 'Hạt điều rang muối 250g', barcode: '8936123400456', price: 98000, stock: 65, category: 'Thực phẩm', emoji: '🥜', description: 'Hạt điều rang muối, gói 250g.' },
  { id: 'birdnest', name: 'Nước yến ngân nhĩ 6 chai', barcode: '8937000112233', price: 156000, stock: 19, category: 'Đồ uống', emoji: '🧃', description: 'Lốc nước yến ngân nhĩ, thích hợp làm quà tặng.' },
  { id: 'ginger', name: 'Mứt gừng truyền thống', barcode: '8934888001122', price: 76000, stock: 0, category: 'Seasonal', emoji: '🫚', description: 'Mứt gừng vị cay nhẹ, sản phẩm theo mùa.' },
  { id: 'giftbox', name: 'Hộp quà hạt dinh dưỡng', barcode: '8935222009988', price: 245000, stock: 12, category: 'Quà biếu', emoji: '🎁', description: 'Tổ hợp hạt dinh dưỡng đóng hộp quà.' },
];
const money = (value: number) => new Intl.NumberFormat('vi-VN').format(value) + ' ₫';
type Props = { onBack: () => void };

export function DisplayHamperPrototype({ onBack }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [detail, setDetail] = useState<Product | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [mobileBasketOpen, setMobileBasketOpen] = useState(false);
  const [workbench, setWorkbench] = useState(false);
  const categories = ['Tất cả', 'Quà biếu', 'Thực phẩm', 'Đồ uống', 'Seasonal'];
  const products = useMemo(() => PRODUCTS.filter((p) => (category === 'Tất cả' || p.category === category) && (!query.trim() || [p.name, p.barcode].some((v) => v.toLowerCase().includes(query.trim().toLowerCase())))), [category, query]);
  const entries = Object.entries(basket).filter(([, quantity]) => quantity > 0);
  const itemCount = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const total = entries.reduce((sum, [id, quantity]) => sum + (PRODUCTS.find((p) => p.id === id)?.price ?? 0) * quantity, 0);
  const changeQuantity = (product: Product, delta: number) => setBasket((current) => {
    const next = Math.max(0, Math.min(product.stock || 99, (current[product.id] ?? 0) + delta));
    const updated = { ...current };
    if (next === 0) delete updated[product.id]; else updated[product.id] = next;
    return updated;
  });
  const scanBarcode = () => {
    const code = window.prompt('Mô phỏng quét barcode — nhập mã sản phẩm:', '8938501230011');
    if (!code) return;
    const product = PRODUCTS.find((p) => p.barcode === code.trim());
    if (product) setDetail(product); else window.alert('Không tìm thấy barcode trong snapshot demo.');
  };

  return (
    <div className={'display-hamper' + (workbench ? ' is-workbench' : '')}>
      <header className="display-hamper__top" data-display-reveal="header">
        <button type="button" className="display-hamper__back" onClick={onBack}><ArrowLeft size={16} /> Về Hamper Kit</button>
        <span>DISPLAY ATELIER <i /> WORKING SESSION MỚI</span>
        <span className="display-hamper__session"><b /> WORKING · CHƯA COMMIT</span>
      </header>
      <section className="display-hamper__intro" data-display-reveal="title">
        <div><span className="display-hamper__eyebrow">TẾT COLLECTION / DISPLAY ATELIER</span><h1>Hamper trưng bày</h1><p>Chọn sản phẩm Seasonal và sắp xếp thành một bộ trưng bày hoàn chỉnh.</p></div>
        <div className="display-hamper__seal" data-display-reveal="ornament"><span>GIFT</span><strong>贈</strong><small>WITH CARE</small></div>
      </section>
      <div className="display-hamper__toolbar" data-display-reveal="toolbar">
        <div className="display-hamper__search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên, mã hàng hoặc barcode…" /></div>
        <button type="button" className="display-hamper__tool" onClick={scanBarcode}><Barcode size={16} /> Quét barcode</button>
        <button type="button" className={'display-hamper__mode' + (!workbench ? ' is-active' : '')} onClick={() => setWorkbench(false)}>Search-led</button>
        <button type="button" className={'display-hamper__mode' + (workbench ? ' is-active' : '')} onClick={() => setWorkbench(true)}>Workbench</button>
      </div>
      <div className="display-hamper__body">
        <section className="display-hamper__catalog">
          <div className="display-hamper__section-title" data-display-reveal="section"><div><span>PRODUCT DISCOVERY</span><h2>Khám phá sản phẩm</h2></div><small>{products.length.toString().padStart(2, '0')} SẢN PHẨM</small></div>
          <div className="display-hamper__filters" data-display-reveal="filters">{categories.map((item) => <button key={item} type="button" className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
          <div className="display-hamper__products">
            {products.map((product, index) => <article className="display-hamper__product" key={product.id} data-display-reveal="product" data-product-index={index}>
              <div className="display-hamper__product-art"><span>{product.emoji}</span><small>{product.stock ? 'CÒN HÀNG' : 'HẾT HÀNG'}</small></div>
              <div className="display-hamper__product-info"><small>{product.barcode}</small><h3>{product.name}</h3><div><strong>{money(product.price)}</strong><span>{product.stock ? 'Tồn ' + product.stock : 'Hết tồn'}</span></div><button type="button" onClick={() => setDetail(product)}>Xem chi tiết <span>↗</span></button></div>
            </article>)}
            {products.length === 0 && <div className="display-hamper__empty-search">Không tìm thấy sản phẩm phù hợp.</div>}
          </div>
        </section>
        <aside className={'display-hamper__basket' + (mobileBasketOpen ? ' is-mobile-open' : '')} data-display-reveal="basket">
          <div className="display-hamper__basket-head"><div><span>YOUR COMPOSITION</span><h2>Composition</h2></div><b>{itemCount} MÓN</b></div>
          <div className="display-hamper__basket-items">{entries.length ? entries.map(([id, quantity]) => {
            const product = PRODUCTS.find((p) => p.id === id)!;
            return <div className="display-hamper__basket-item" key={id}><span className="display-hamper__mini-art">{product.emoji}</span><div><strong>{product.name}</strong><small>{money(product.price)}</small><div className="display-hamper__quantity"><button type="button" onClick={() => changeQuantity(product, -1)} aria-label="Giảm số lượng"><Minus size={12} /></button><b>{quantity}</b><button type="button" onClick={() => changeQuantity(product, 1)} aria-label="Tăng số lượng"><Plus size={12} /></button></div></div><strong className="display-hamper__line-total">{money(product.price * quantity)}</strong></div>;
          }) : <div className="display-hamper__basket-empty"><ShoppingBag size={24} /><b>Chưa có sản phẩm</b><span>Bắt đầu thêm sản phẩm để hình thành bộ Hamper.</span></div>}</div>
          <div className="display-hamper__basket-foot"><div><span>Tạm tính</span><strong>{money(total)}</strong></div><button type="button" disabled={!itemCount} onClick={() => setReviewOpen(true)}>Xem lại composition <span>→</span></button><small>Working State trong phiên hiện tại · chưa tạo Hamper record.</small></div>
        </aside>
      </div>
      <nav className="display-hamper__mobile-tabs"><button type="button" className={!mobileBasketOpen ? 'is-active' : ''} onClick={() => setMobileBasketOpen(false)}>Khám phá</button><button type="button" className={mobileBasketOpen ? 'is-active' : ''} onClick={() => setMobileBasketOpen(true)}>Composition ({itemCount})</button></nav>
      {detail && <div className="display-hamper__modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}><section className="display-hamper__detail" role="dialog" aria-modal="true" aria-labelledby="display-detail-title"><button type="button" className="display-hamper__detail-close" onClick={() => setDetail(null)} aria-label="Đóng"><X size={18} /></button><div className="display-hamper__detail-art">{detail.emoji}</div><div className="display-hamper__detail-content"><span>{detail.barcode}</span><h2 id="display-detail-title">{detail.name}</h2><p>{detail.description}</p><strong>{money(detail.price)}</strong><small>{detail.stock ? 'Tồn khả dụng minh họa: ' + detail.stock : 'Không có tồn khả dụng trong snapshot minh họa.'}</small><button type="button" disabled={!detail.stock} onClick={() => { changeQuantity(detail, 1); setDetail(null); }}>+ Thêm vào Hamper</button></div></section></div>}
      {reviewOpen && <div className="display-hamper__modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setReviewOpen(false); }}><section className="display-hamper__review" role="dialog" aria-modal="true"><button type="button" className="display-hamper__detail-close" onClick={() => setReviewOpen(false)} aria-label="Đóng"><X size={18} /></button><span>WORKING SESSION · REVIEW</span><h2>Kiểm tra composition</h2><p>{itemCount} sản phẩm · {money(total)}. Đây vẫn là Working State, chưa tạo Hamper record.</p><button type="button" onClick={() => setReviewOpen(false)}>Tiếp tục chọn sản phẩm</button><small>Commit chưa được kết nối trong giai đoạn prototype.</small></section></div>}
    </div>
  );
}

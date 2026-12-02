import { useState } from 'react';
import { ArrowLeft, Monitor, Smartphone } from 'lucide-react';
import '../../../styles/typography-specimen.css';

type Props = { onBack: () => void };

export default function TypographySpecimen({ onBack }: Props) {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');

  return <section className="type-specimen" role="dialog" aria-modal="true" aria-labelledby="type-specimen-title">
    <header className="type-specimen__header">
      <button type="button" className="type-specimen__back" onClick={onBack} aria-label="Quay lại cài đặt"><ArrowLeft size={18} /></button>
      <div><span className="type-specimen__eyebrow">RETAILOS · DESIGN SYSTEM / DS-01</span><h2 id="type-specimen-title">Typography Specimen</h2><p>Kiểm chứng phân cấp chữ trên nội dung vận hành thực tế</p></div>
      <button type="button" className="type-specimen__close" onClick={onBack}>Đóng</button>
    </header>
    <div className="type-specimen__toolbar" aria-label="Chế độ xem">
      <div className="type-specimen__segmented" aria-label="Mật độ hiển thị">
        <button type="button" aria-pressed={density === 'comfortable'} onClick={() => setDensity('comfortable')}>Comfortable</button>
        <button type="button" aria-pressed={density === 'compact'} onClick={() => setDensity('compact')}>Compact</button>
      </div>
      <div className="type-specimen__segmented" aria-label="Khung tham chiếu">
        <button type="button" aria-pressed={viewport === 'desktop'} onClick={() => setViewport('desktop')}><Monitor size={14}/> Desktop</button>
        <button type="button" aria-pressed={viewport === 'mobile'} onClick={() => setViewport('mobile')}><Smartphone size={14}/> Mobile</button>
      </div>
    </div>
    <div className={`type-specimen__canvas type-specimen__canvas--${density} type-specimen__canvas--${viewport}`}>
      <div className="type-specimen__brandline"><strong>RETAILOS</strong><span>OPERATIONAL WORKSPACE</span></div>
      <section className="type-specimen__hero">
        <span className="type-specimen__eyebrow">INVENTORY CONTROL · 02 DEC 2026</span>
        <h1>Điều chỉnh tồn kho</h1>
        <p>Kiểm soát số lượng thực tế, đối chiếu dữ liệu hệ thống và xử lý chênh lệch hàng hóa.</p>
        <div className="type-specimen__meta"><span>Kho tổng · FMCG</span><span>Cập nhật 10:42</span><span className="type-specimen__status">Đang đồng bộ</span></div>
      </section>
      <section className="type-specimen__metrics" aria-label="Chỉ số mẫu">
        <article><span>TỔNG MẶT HÀNG</span><strong>12.486</strong><small>SKU đang quản lý</small></article>
        <article><span>TỔNG TỒN KHO</span><strong>1.234.567</strong><small>Đơn vị sản phẩm</small></article>
        <article><span>CHÊNH LỆCH</span><strong className="is-negative">-12,50%</strong><small>So với snapshot trước</small></article>
      </section>
      <section className="type-specimen__content">
        <div className="type-specimen__section-heading"><div><span className="type-specimen__eyebrow">PRODUCT DATA</span><h2>Danh sách hàng hóa</h2><p>Typography cho tiêu đề, mô tả, nhãn và dữ liệu dạng bảng</p></div><span className="type-specimen__count">03 bản ghi mẫu</span></div>
        <div className="type-specimen__table-wrap"><table><thead><tr><th>Mã hàng / Barcode</th><th>Tên hàng hóa</th><th>Tồn hệ thống</th><th>Giá bán</th><th>Trạng thái</th></tr></thead><tbody>
          <tr><td><code>8938505970012</code><small>SKU · 00018492</small></td><td><strong>Đường tinh luyện Biên Hòa 1kg</strong><small>Thực phẩm khô · Đường</small></td><td className="type-specimen__number">1.250</td><td className="type-specimen__number">₫ 28.500</td><td><span className="type-specimen__pill is-ok">Khớp dữ liệu</span></td></tr>
          <tr><td><code>8934673120456</code><small>SKU · 00029104</small></td><td><strong>Sữa tươi tiệt trùng không đường 1L</strong><small>Sữa và sản phẩm từ sữa · Hộp giấy</small></td><td className="type-specimen__number">-12</td><td className="type-specimen__number">₫ 34.000</td><td><span className="type-specimen__pill is-warning">Tồn âm</span></td></tr>
          <tr><td><code>8936017361028</code><small>SKU · 00041028</small></td><td><strong>Bánh Trung thu thập cẩm cao cấp hộp 4 bánh</strong><small>Mùa vụ · Bánh kẹo · Hàng thời điểm</small></td><td className="type-specimen__number">0</td><td className="type-specimen__number">₫ 425.000</td><td><span className="type-specimen__pill is-muted">Hết tồn</span></td></tr>
        </tbody></table></div>
      </section>
      <section className="type-specimen__roles">
        <article><span className="type-specimen__eyebrow">BODY / DESCRIPTION</span><h3>Ngôn ngữ vận hành</h3><p>Tiếng Việt có dấu: Điều chỉnh tồn kho — Đường, Sữa, Trứng, Khuyến mãi, Trung thu. Các mô tả dài cần giữ nhịp đọc ổn định, phân biệt rõ nội dung chính và thông tin phụ.</p></article>
        <article><span className="type-specimen__eyebrow">LABEL / HELPER / STATUS</span><label>Mã vạch sản phẩm</label><div className="type-specimen__input">Nhập hoặc quét barcode</div><small>Hỗ trợ mã EAN-8, EAN-13 và UPC-A.</small><p className="type-specimen__status">Không tìm thấy mã hàng trong snapshot hiện tại.</p></article>
        <article><span className="type-specimen__eyebrow">TECHNICAL IDENTIFIER</span><h3>Định danh kỹ thuật</h3><code className="type-specimen__identifier">SKU-00018492 / 8938505970012</code><small>Monospace role đang dùng system stack; chưa chọn IBM Plex Mono hoặc JetBrains Mono.</small></article>
      </section>
      <footer className="type-specimen__footnote">Be Vietnam Pro được self-host qua WOFF2 subsets và cache cùng release bởi Service Worker. Specimen kiểm chứng hierarchy, glyph tiếng Việt, responsive composition và density; cần đối chiếu rendering cuối trên thiết bị mục tiêu.</footer>
    </div>
  </section>;
}

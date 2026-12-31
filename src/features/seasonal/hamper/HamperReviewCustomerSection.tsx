import { useState } from 'react';
import { Search, UserRound, UserRoundPlus, X } from 'lucide-react';
import {
  searchHamperCustomers,
  type HamperCustomerProfile,
  type HamperReviewCustomerSelection,
} from './hamperCustomerGateway';

type Props = {
  selection: HamperReviewCustomerSelection;
  onChange: (selection: HamperReviewCustomerSelection) => void;
  locked?: boolean;
  disabled?: boolean;
};

function describeCustomer(customer: HamperCustomerProfile): string {
  return [customer.customerName || 'Chưa có tên', customer.customerPhone || 'Chưa có số điện thoại']
    .filter(Boolean).join(' · ');
}

/**
 * Review-only Customer editor. Customer PII remains React memory and is sent
 * only with the final atomic Save; it is never written to Working State/cache.
 */
export function HamperReviewCustomerSection({ selection, onChange, locked = false, disabled = false }: Props) {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState<HamperCustomerProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const search = async () => {
    setError('');
    setSearching(true);
    setSearched(true);
    try {
      setCustomers(await searchHamperCustomers(query));
    } catch (cause) {
      setCustomers([]);
      setError(cause instanceof Error ? cause.message : 'Không thể tìm khách hàng.');
    } finally {
      setSearching(false);
    }
  };

  const startNew = () => {
    setError('');
    setCustomers([]);
    onChange({ kind: 'new', customerName: selection.kind === 'new' ? selection.customerName : query.trim(), customerPhone: selection.kind === 'new' ? selection.customerPhone : '' });
  };

  return (
    <section className="display-hamper__review-routing" aria-labelledby="display-review-routing-title" data-customer-mode={selection.kind}>
      <header>
        <div>
          <h3 id="display-review-routing-title">Thông tin khách hàng</h3>
          <p>Không bắt buộc · Có thể lưu Hamper đơn</p>
        </div>
        <span>{selection.kind === 'none' ? 'Hamper đơn' : selection.kind === 'existing' ? 'Khách hàng đã chọn' : 'Khách hàng mới'}</span>
      </header>

      {selection.kind === 'none' && (
        <>
          <p className="display-hamper__review-customer-empty">
            Chưa gắn khách hàng. Đơn Hamper vẫn được lưu bình thường mà không tạo hồ sơ khách hàng.
          </p>
          {!locked && (
            <div className="display-hamper__review-customer-lookup">
              <label htmlFor="display-review-customer-search">Tìm khách hàng đã có</label>
              <div className="display-hamper__review-customer-search">
                <input
                  id="display-review-customer-search"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder="Tên hoặc số điện thoại"
                  autoComplete="off"
                  disabled={disabled || searching}
                />
                <button type="button" onClick={() => void search()} disabled={disabled || searching || query.trim().length < 2}>
                  <Search size={15} /> {searching ? 'Đang tìm…' : 'Tìm'}
                </button>
              </div>
              {searched && !searching && !error && customers.length === 0 && (
                <small>Không tìm thấy hồ sơ phù hợp. Có thể tạo hồ sơ mới bên dưới.</small>
              )}
              {customers.length > 0 && (
                <div className="display-hamper__review-customer-results" aria-label="Khách hàng tìm thấy">
                  {customers.map((customer) => (
                    <button type="button" key={customer.id} disabled={disabled} onClick={() => onChange({ kind: 'existing', customer })}>
                      <UserRound size={16} />
                      <span><strong>{customer.customerName || 'Chưa có tên'}</strong><small>{customer.customerPhone || 'Chưa có số điện thoại'}</small></span>
                    </button>
                  ))}
                </div>
              )}
              {error && <p className="display-hamper__review-customer-error" role="alert">{error}</p>}
              <button type="button" className="display-hamper__review-customer-new" disabled={disabled} onClick={startNew}>
                <UserRoundPlus size={15} /> Nhập khách hàng mới
              </button>
            </div>
          )}
          {locked && <small>Liên kết khách hàng của Context đã lưu được giữ nguyên trong lần chỉnh sửa này.</small>}
        </>
      )}

      {selection.kind === 'existing' && (
        <div className="display-hamper__review-customer-selected">
          <UserRound size={18} />
          <div><strong>{selection.customer.customerName || 'Khách hàng đã lưu'}</strong><small>{selection.customer.customerPhone || 'Không có số điện thoại'}</small></div>
          {!locked && <button type="button" aria-label="Bỏ chọn khách hàng" disabled={disabled} onClick={() => onChange({ kind: 'none' })}><X size={16} /></button>}
          {locked && <small>Giữ nguyên liên kết hiện tại</small>}
        </div>
      )}

      {selection.kind === 'new' && (
        <div className="display-hamper__review-customer-form">
          <p>Hồ sơ mới chỉ được tạo cùng giao dịch Lưu Hamper. Thông tin chưa được lưu trong Working Session.</p>
          <label htmlFor="display-review-customer-name">Tên khách hàng</label>
          <input
            id="display-review-customer-name"
            value={selection.customerName}
            onChange={(event) => onChange({ ...selection, customerName: event.currentTarget.value })}
            autoComplete="name"
            maxLength={120}
            placeholder="Nhập tên khách hàng"
            disabled={disabled}
          />
          <label htmlFor="display-review-customer-phone">Số điện thoại <span>Không bắt buộc</span></label>
          <input
            id="display-review-customer-phone"
            type="tel"
            inputMode="tel"
            value={selection.customerPhone}
            onChange={(event) => onChange({ ...selection, customerPhone: event.currentTarget.value })}
            autoComplete="tel"
            maxLength={40}
            placeholder="Nhập số điện thoại"
            disabled={disabled}
          />
          <div className="display-hamper__review-customer-actions">
            <button type="button" disabled={disabled} onClick={() => onChange({ kind: 'none' })}>Bỏ qua khách hàng</button>
          </div>
          {!selection.customerName.trim() && <small className="display-hamper__review-customer-error">Nhập tên khách hàng hoặc quay lại chế độ Hamper đơn.</small>}
        </div>
      )}
    </section>
  );
}

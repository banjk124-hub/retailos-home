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

/** Customer search is transient. Selecting an old Customer never selects an old order. */
export function HamperReviewCustomerSection({ selection, onChange, locked = false, disabled = false }: Props) {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState<HamperCustomerProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  const route = selection.kind === 'none'
    ? 'no-customer-new-context'
    : selection.kind === 'new'
      ? 'new-customer-new-context'
      : locked
        ? 'existing-customer-edit-context'
        : 'existing-customer-new-context';

  const search = async () => {
    if (searching || disabled || query.trim().length < 2) return;
    setSearching(true);
    setSearched(true);
    setError('');
    try {
      setCustomers(await searchHamperCustomers(query));
    } catch {
      setCustomers([]);
      setError('Chưa thể tìm khách hàng lúc này. Kiểm tra kết nối rồi thử lại.');
    } finally {
      setSearching(false);
    }
  };

  const clearCustomer = () => {
    onChange({ kind: 'none' });
    setQuery('');
    setCustomers([]);
    setSearched(false);
    setError('');
  };

  return (
    <section
      className="display-hamper__review-routing"
      aria-labelledby="display-review-routing-title"
      data-customer-mode={selection.kind}
      data-review-customer-state={selection.kind}
      data-review-route={route}
    >
      <header>
        <div>
          <h3 id="display-review-routing-title">Khách hàng</h3>
          <p>Không bắt buộc · Có thể chọn khách đã lưu</p>
        </div>
        <span>{selection.kind === 'none' ? 'Chưa chọn' : selection.kind === 'existing' ? 'Đã chọn' : 'Khách mới'}</span>
      </header>

      {selection.kind === 'none' && (
        <>
          <p className="display-hamper__review-customer-empty">
            {locked
              ? 'Đơn này chưa gắn khách hàng. Thông tin này được giữ nguyên khi chỉnh sửa.'
              : 'Bạn vẫn có thể lưu đơn Hamper mà không cần gắn khách hàng.'}
          </p>
          {!locked && (
            <div className="display-hamper__review-customer-lookup">
              <label htmlFor="display-review-customer-search">Tìm khách hàng đã có</label>
              <div className="display-hamper__review-customer-search">
                <input
                  id="display-review-customer-search"
                  value={query}
                  onChange={(event) => { setQuery(event.currentTarget.value); setCustomers([]); setSearched(false); setError(''); }}
                  placeholder="Tên khách hoặc số điện thoại"
                  autoComplete="off"
                  disabled={disabled || searching}
                />
                <button type="button" onClick={() => void search()} disabled={disabled || searching || query.trim().length < 2}>
                  <Search size={15} /> {searching ? 'Đang tìm…' : 'Tìm'}
                </button>
              </div>
              {error && <p className="display-hamper__review-customer-error" role="alert">{error}</p>}
              {searched && !searching && !error && customers.length === 0 && (
                <p className="display-hamper__review-customer-empty">Không tìm thấy khách phù hợp. Kiểm tra lại thông tin hoặc nhập khách hàng mới.</p>
              )}
              {customers.length > 0 && (
                <div className="display-hamper__review-customer-results" aria-label="Khách hàng tìm thấy">
                  {customers.map((customer) => (
                    <button
                      type="button"
                      key={customer.id}
                      disabled={disabled}
                      onClick={() => {
                        onChange({ kind: 'existing', customer, destination: { kind: 'new-context' } });
                        setCustomers([]);
                        setQuery('');
                        setSearched(false);
                      }}
                    >
                      <UserRound size={17} aria-hidden="true" />
                      <span>
                        <strong>{customer.customerName || 'Khách hàng đã lưu'}</strong>
                        <small>{customer.customerPhone || 'Chưa có số điện thoại'}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="display-hamper__review-customer-new"
                disabled={disabled}
                onClick={() => {
                  onChange({ kind: 'new', customerName: '', customerPhone: '' });
                  setCustomers([]);
                  setSearched(false);
                  setError('');
                }}
              >
                <UserRoundPlus size={15} /> Nhập khách hàng mới
              </button>
            </div>
          )}
        </>
      )}

      {selection.kind === 'existing' && (
        <>
          <div className="display-hamper__review-customer-selected">
            <UserRound size={18} aria-hidden="true" />
            <div>
              <strong>{selection.customer.customerName || 'Khách hàng đã lưu'}</strong>
              <small>{selection.customer.customerPhone || 'Chưa có số điện thoại'}</small>
            </div>
            {!locked && (
              <button type="button" onClick={clearCustomer} disabled={disabled} aria-label="Bỏ chọn khách hàng">
                <X size={15} /> <span>Bỏ chọn</span>
              </button>
            )}
          </div>
          <p className="display-hamper__review-customer-note">
            {locked
              ? 'Đơn đang chỉnh sửa giữ nguyên khách hàng đã gắn.'
              : 'Đơn này được lưu riêng cho lần chuẩn bị hiện tại. Các đơn trước của khách hàng vẫn giữ nguyên.'}
          </p>
        </>
      )}

      {selection.kind === 'new' && (
        <div className="display-hamper__review-customer-form">
          <p>Thông tin khách hàng sẽ được lưu cùng đơn khi bạn nhấn Lưu.</p>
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
          <label htmlFor="display-review-customer-phone">Số điện thoại <span>· Không bắt buộc</span></label>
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
            <button type="button" disabled={disabled} onClick={clearCustomer}>Bỏ qua khách hàng</button>
          </div>
          {!selection.customerName.trim() && (
            <small className="display-hamper__review-customer-error">Nhập tên khách hàng hoặc bỏ qua bước này.</small>
          )}
        </div>
      )}
    </section>
  );
}

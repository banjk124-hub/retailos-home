import { useEffect, useState } from 'react';
import { Search, UserRound, UserRoundPlus, X } from 'lucide-react';
import {
  getHamperCustomerContexts,
  searchHamperCustomers,
  type HamperCustomerContextSummary,
  type HamperCustomerProfile,
  type HamperReviewCustomerSelection,
} from './hamperCustomerGateway';

const formatContextBudget = (value: number | null): string => value === null
  ? 'Chưa đặt ngân sách'
  : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫ / Hamper';

type Props = {
  selection: HamperReviewCustomerSelection;
  onChange: (selection: HamperReviewCustomerSelection) => void;
  locked?: boolean;
  disabled?: boolean;
};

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
  const [contexts, setContexts] = useState<HamperCustomerContextSummary[]>([]);
  const [contextsLoading, setContextsLoading] = useState(false);
  const [contextsError, setContextsError] = useState('');
  const [contextsLoaded, setContextsLoaded] = useState(false);
  const selectedCustomerId = selection.kind === 'existing' && !locked ? selection.customer.id : null;

  useEffect(() => {
    if (!selectedCustomerId) {
      setContexts([]);
      setContextsError('');
      setContextsLoaded(false);
      setContextsLoading(false);
      return;
    }
    let active = true;
    setContexts([]);
    setContextsLoading(true);
    setContextsError('');
    setContextsLoaded(false);
    void getHamperCustomerContexts(selectedCustomerId).then((next) => {
      if (!active) return;
      setContexts(next);
      setContextsLoaded(true);
    }).catch((cause) => {
      if (!active) return;
      setContexts([]);
      setContextsError(cause instanceof Error ? cause.message : 'Không thể tải các đơn hiện có.');
    }).finally(() => {
      if (active) setContextsLoading(false);
    });
    return () => { active = false; };
  }, [selectedCustomerId]);

  const loadContexts = async () => {
    if (!selectedCustomerId) return;
    setContextsLoading(true);
    setContextsError('');
    try {
      setContexts(await getHamperCustomerContexts(selectedCustomerId));
      setContextsLoaded(true);
    } catch (cause) {
      setContextsError(cause instanceof Error ? cause.message : 'Không thể tải các đơn hiện có.');
    } finally {
      setContextsLoading(false);
    }
  };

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
    onChange({ kind: 'new', customerName: selection.kind === 'new' ? selection.customerName : '', customerPhone: selection.kind === 'new' ? selection.customerPhone : '' });
  };

  const reviewRoute = selection.kind === 'none'
    ? 'no-customer-new-context'
    : selection.kind === 'new'
      ? 'new-customer-new-context'
      : selection.destination?.kind === 'supplement'
        ? 'existing-customer-supplement'
        : selection.destination?.kind === 'new-context'
          ? 'existing-customer-new-context'
          : selection.destination?.kind === 'supplement-select'
            ? 'existing-customer-destination-required'
            : 'existing-customer-destination-unselected';

  return (
    <section
      className="display-hamper__review-routing"
      aria-labelledby="display-review-routing-title"
      data-customer-mode={selection.kind}
      data-review-customer-state={selection.kind}
      data-review-route={reviewRoute}
    >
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
            Chưa gắn khách hàng. Context hiện tại chưa gắn Customer; không tạo hồ sơ khách hàng trống. Đơn Hamper vẫn được lưu bình thường.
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
                    <button type="button" key={customer.id} disabled={disabled} onClick={() => onChange({ kind: 'existing', customer, destination: null })}>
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
        <>
          <div className="display-hamper__review-customer-selected">
            <UserRound size={18} />
            <div><strong>{selection.customer.customerName || 'Khách hàng đã lưu'}</strong><small>{selection.customer.customerPhone || 'Không có số điện thoại'}</small></div>
            {!locked && <button type="button" aria-label="Bỏ chọn khách hàng" disabled={disabled} onClick={() => onChange({ kind: 'none' })}><X size={16} /></button>}
            {locked && <small>Giữ nguyên liên kết hiện tại</small>}
          </div>
          {!locked && (
            <div className="display-hamper__review-destination" aria-labelledby="display-review-destination-title">
              <div className="display-hamper__review-destination-heading">
                <h4 id="display-review-destination-title">Nơi lưu đơn Hamper</h4>
                <p>Chọn rõ tạo yêu cầu mới hay bổ sung vào một yêu cầu hiện có. Không tự động gộp đơn theo khách hàng.</p>
              </div>
              <div className="display-hamper__review-destination-options">
                <button
                  type="button"
                  className={selection.destination?.kind === 'new-context' ? 'is-selected' : ''}
                  aria-pressed={selection.destination?.kind === 'new-context'}
                  disabled={disabled}
                  onClick={() => onChange({ ...selection, destination: { kind: 'new-context' } })}
                >
                  <strong>Tạo đơn mới</strong>
                  <small>Tạo Context riêng cho lần chuẩn bị Hamper này.</small>
                </button>
                <button
                  type="button"
                  className={selection.destination?.kind === 'supplement-select' || selection.destination?.kind === 'supplement' ? 'is-selected' : ''}
                  aria-pressed={selection.destination?.kind === 'supplement-select' || selection.destination?.kind === 'supplement'}
                  disabled={disabled}
                  onClick={() => onChange({ ...selection, destination: { kind: 'supplement-select' } })}
                >
                  <strong>Bổ sung đơn hiện có</strong>
                  <small>Thêm cấu hình Hamper mới; không sửa các cấu hình cũ.</small>
                </button>
              </div>
              {selection.destination?.kind === 'supplement' && (
                <p className="display-hamper__review-destination-picked">
                  Đang chọn: {selection.destination.context.contextLabel || 'Đơn Hamper'}
                </p>
              )}
              {selection.destination?.kind === 'supplement-select' && (
                <div className="display-hamper__review-contexts">
                  {contextsLoading && <p role="status">Đang tải các đơn đủ điều kiện…</p>}
                  {contextsError && (
                    <div className="display-hamper__review-customer-error" role="alert">
                      <p>{contextsError}</p>
                      <button type="button" disabled={disabled || contextsLoading} onClick={() => void loadContexts()}>Thử tải lại</button>
                    </div>
                  )}
                  {contextsLoaded && !contextsLoading && !contextsError && contexts.length === 0 && (
                    <p>Khách hàng chưa có đơn Hamper đủ điều kiện để bổ sung. Hãy chọn “Tạo đơn mới” nếu muốn mở Context riêng.</p>
                  )}
                  {contexts.length > 0 && (
                    <div className="display-hamper__review-context-list" aria-label="Các đơn Hamper hiện có">
                      {contexts.map((context) => (
                        <button
                          type="button"
                          key={context.contextId}
                          className={selection.destination?.kind === 'supplement' && selection.destination.context.contextId === context.contextId ? 'is-selected' : ''}
                          aria-pressed={selection.destination?.kind === 'supplement' && selection.destination.context.contextId === context.contextId}
                          disabled={disabled || contextsLoading}
                          onClick={() => onChange({ ...selection, destination: { kind: 'supplement', context } })}
                        >
                          <span><strong>{context.contextLabel || 'Đơn Hamper'}</strong><small>{new Date(context.createdAt).toLocaleDateString('vi-VN')} · Cập nhật {new Date(context.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small></span>
                          <span><strong>{context.giftSetCount} cấu hình · {context.physicalHamperCount} Hamper</strong><small>{context.productLineCount} dòng sản phẩm · Revision {context.revision}</small>
                            <small>{context.requestedHamperQuantity === null ? 'Chưa có số lượng yêu cầu' : `Yêu cầu ${context.requestedHamperQuantity} Hamper`} · {formatContextBudget(context.budgetPerHamper)}</small></span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {selection.destination?.kind === 'supplement-select' && !contextsLoading && !contextsError && contexts.length > 0 && (
                <small className="display-hamper__review-destination-hint">Chọn một đơn bên dưới hoặc chọn “Tạo đơn mới” để tiếp tục.</small>
              )}
            </div>
          )}
          {locked && <small>Đơn đang chỉnh sửa giữ nguyên liên kết Customer và không thay đổi đích lưu.</small>}
        </>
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

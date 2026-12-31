import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronRight, CloudOff, PackageCheck, RefreshCw } from 'lucide-react';
import { fetchHamperPickedList, type HamperPickedListEntry, type HamperPickedListResult } from './hamperPickedListGateway';
import './HamperPickedList.css';

type Props = {
  refreshToken: number;
};

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
}

function GiftSetDetail({ entry }: { entry: HamperPickedListEntry }) {
  return (
    <div className="hamper-picked-list__detail">
      {entry.context.giftSets.map((giftSet) => {
        const perHamperTotal = giftSet.lines.reduce(
          (sum, line) => sum + line.quantityPerHamper * line.appliedUnitPrice,
          0,
        );
        return (
          <section className="hamper-picked-list__gift-set" key={giftSet.id}>
            <header>
              <div>
                <span>GIFT SET</span>
                <h4>{giftSet.name || 'Cấu hình Hamper'}</h4>
              </div>
              <div className="hamper-picked-list__gift-set-total">
                <strong>{giftSet.physicalQuantity} Hamper</strong>
                <small>{money(perHamperTotal)} / Hamper</small>
              </div>
            </header>
            <div className="hamper-picked-list__lines">
              {giftSet.lines.map((line) => (
                <article className="hamper-picked-list__line" key={line.id}>
                  <div className="hamper-picked-list__line-name">
                    <strong>{line.productName}</strong>
                    <span>{line.quantityPerHamper} / Hamper{line.goldcode ? ' · ' + line.goldcode : ''}</span>
                    {line.promotionNote && <small>{line.promotionNote}</small>}
                  </div>
                  <div className="hamper-picked-list__line-price">
                    {line.regularUnitPrice !== null && line.regularUnitPrice > line.appliedUnitPrice
                      && <del>{money(line.regularUnitPrice)}</del>}
                    <strong>{money(line.appliedUnitPrice)}</strong>
                    {line.discountPercentage !== null && line.discountPercentage > 0
                      && <small>Giảm {line.discountPercentage}%</small>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function HamperPickedList({ refreshToken }: Props) {
  const [result, setResult] = useState<HamperPickedListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await fetchHamperPickedList();
      setResult(next);
      setExpandedIds((current) => current.filter((id) => next.entries.some((entry) => entry.contextId === id)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải Danh sách Hamper đã pick.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load, refreshToken]);

  useEffect(() => {
    const onForeground = () => {
      if (document.visibilityState === 'visible') void load();
    };
    window.addEventListener('online', load);
    window.addEventListener('pageshow', onForeground);
    document.addEventListener('visibilitychange', onForeground);
    return () => {
      window.removeEventListener('online', load);
      window.removeEventListener('pageshow', onForeground);
      document.removeEventListener('visibilitychange', onForeground);
    };
  }, [load]);

  const toggleExpanded = (contextId: string) => {
    setExpandedIds((current) => current.includes(contextId)
      ? current.filter((id) => id !== contextId)
      : [...current, contextId]);
  };

  return (
    <div className="hamper-picked-list" aria-live="polite">
      <div className="hamper-picked-list__toolbar">
        <p>Chỉ hiển thị Hamper đã được lưu và xác minh từ dữ liệu chung.</p>
        <button type="button" onClick={() => void load()} disabled={loading} aria-label="Làm mới danh sách Hamper">
          <RefreshCw size={15} className={loading ? 'is-spinning' : ''} />
          <span>{loading ? 'Đang cập nhật' : 'Làm mới'}</span>
        </button>
      </div>

      {loading && !result && (
        <div className="hamper-picked-list__loading" role="status">
          <span /><span /><span />
          <small>Đang đọc danh sách đã xác nhận…</small>
        </div>
      )}

      {!loading && !result && (
        <div className="hamper-picked-list__state is-error" role="alert">
          <AlertCircle size={20} />
          <div><strong>Chưa thể tải danh sách</strong><p>{error || 'Không có dữ liệu đã xác minh trên thiết bị.'}</p></div>
          <button type="button" onClick={() => void load()}>Thử lại</button>
        </div>
      )}

      {result && result.source === 'cache' && (
        <div className="hamper-picked-list__sync-note" role="status">
          <CloudOff size={15} />
          <span>Đang hiển thị bản đã xác minh lần cuối · {formatDate(result.verifiedAt)}. {result.refreshError || 'Chưa làm mới được từ máy chủ.'}</span>
        </div>
      )}

      {result && result.source === 'server' && error && (
        <div className="hamper-picked-list__sync-note" role="status">
          <CloudOff size={15} /><span>{error}</span>
        </div>
      )}

      {result && result.entries.length === 0 && (
        <div className="hamper-picked-list__state is-empty">
          <span className="hamper-picked-list__empty-icon"><PackageCheck size={21} /></span>
          <div><strong>Chưa có Hamper nào được xác nhận</strong><p>Hamper chỉ xuất hiện ở đây sau khi nhân viên chủ động Lưu và hệ thống đọc xác minh thành công.</p></div>
        </div>
      )}

      {result && result.entries.length > 0 && (
        <>
          <div className="hamper-picked-list__entries">
            {result.entries.map((entry) => {
              const expanded = expandedIds.includes(entry.contextId);
              return (
                <article className={'hamper-picked-list__entry' + (expanded ? ' is-expanded' : '')} key={entry.contextId}>
                  <button
                    type="button"
                    className="hamper-picked-list__entry-trigger"
                    aria-expanded={expanded}
                    aria-controls={'hamper-picked-detail-' + entry.contextId}
                    onClick={() => toggleExpanded(entry.contextId)}
                  >
                    <span className="hamper-picked-list__entry-icon"><PackageCheck size={19} /></span>
                    <span className="hamper-picked-list__entry-copy">
                      <strong>{entry.contextLabel?.trim() || 'Hamper đã pick'}</strong>
                      <small>{entry.physicalHamperCount} Hamper · {entry.productLineCount} dòng sản phẩm · {entry.giftSetCount} cấu hình</small>
                      <small>Cập nhật {formatDate(entry.updatedAt)}</small>
                    </span>
                    <span className="hamper-picked-list__entry-state">Đã lưu</span>
                    {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>
                  {expanded && (
                    <div id={'hamper-picked-detail-' + entry.contextId} className="hamper-picked-list__entry-panel">
                      <GiftSetDetail entry={entry} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <div className="hamper-picked-list__footer">
            {result.source === 'server' ? 'Đã xác minh với dữ liệu chung' : 'Bản lưu cục bộ đã xác minh trước đó'}
            <span>{result.entries.length} bản ghi</span>
          </div>
        </>
      )}
    </div>
  );
}

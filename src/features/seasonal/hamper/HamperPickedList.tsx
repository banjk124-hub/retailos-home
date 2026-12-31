import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, ChevronDown, ChevronRight, CloudOff, PackageCheck,
  RefreshCw, Pencil, Trash2, Wifi, WifiOff,
} from 'lucide-react';
import { fetchHamperPickedList, type HamperPickedListEntry, type HamperPickedListResult } from './hamperPickedListGateway';
import { subscribeHamperContextInvalidations, type HamperContextInvalidation, type HamperRealtimeStatus } from './hamperRealtime';
import './HamperPickedList.css';

type Props = {
  refreshToken: number;
  onEdit: (contextId: string) => void;
  onDeleteGiftSet: (contextId: string, giftSetId: string) => Promise<void>;
  onInvalidation?: (event: HamperContextInvalidation | null) => void;
};

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
}

function GiftSetDetail({
  entry,
  onDelete,
  deletingGiftSetId,
}: {
  entry: HamperPickedListEntry;
  onDelete: (giftSetId: string) => void;
  deletingGiftSetId: string | null;
}) {
  return (
    <div className="hamper-picked-list__detail">
      {entry.context.giftSets.map((giftSet) => {
        const perHamperTotal = giftSet.lines.reduce(
          (sum, line) => sum + line.quantityPerHamper * line.appliedUnitPrice,
          0,
        );
        const deleting = deletingGiftSetId === giftSet.id;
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
              <button
                type="button"
                className="hamper-picked-list__gift-set-delete"
                onClick={() => onDelete(giftSet.id)}
                disabled={Boolean(deletingGiftSetId)}
                aria-label={'Xóa ' + giftSet.name}
              >
                <Trash2 size={14} />
              </button>
              {deleting && <span className="hamper-picked-list__busy">Đang xóa…</span>}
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

export function HamperPickedList({ refreshToken, onEdit, onDeleteGiftSet, onInvalidation }: Props) {
  const [result, setResult] = useState<HamperPickedListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [catchingUp, setCatchingUp] = useState(false);
  const [error, setError] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [realtimeStatus, setRealtimeStatus] = useState<HamperRealtimeStatus>('connecting');
  const [pendingDelete, setPendingDelete] = useState<{ contextId: string; giftSetId: string } | null>(null);
  const [deletingGiftSetId, setDeletingGiftSetId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const catchUpTimerRef = useRef<number | null>(null);
  const deleteDialogRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const queuedCatchUpRef = useRef(false);
  const mountedRef = useRef(true);
  const resultRef = useRef<HamperPickedListResult | null>(null);

  useEffect(() => { resultRef.current = result; }, [result]);

  const load = useCallback((): Promise<void> => {
    if (inFlightRef.current) {
      queuedCatchUpRef.current = true;
      return inFlightRef.current;
    }
    setLoading(true);
    setCatchingUp(Boolean(resultRef.current));
    setError('');
    const task = (async () => {
      try {
        const next = await fetchHamperPickedList();
        if (!mountedRef.current) return;
        setResult(next);
        setExpandedIds((current) => current.filter((id) => next.entries.some((entry) => entry.contextId === id)));
        setDeleteError('');
      } catch (caught) {
        if (!mountedRef.current) return;
        setError(caught instanceof Error ? caught.message : 'Không thể tải Danh sách Hamper đã pick.');
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setCatchingUp(false);
        }
      }
    })();
    inFlightRef.current = task;
    void task.finally(() => {
      inFlightRef.current = null;
      if (queuedCatchUpRef.current && mountedRef.current) {
        queuedCatchUpRef.current = false;
        void load();
      }
    });
    return task;
  }, []);

  const scheduleCatchUp = useCallback(() => {
    if (catchUpTimerRef.current !== null) window.clearTimeout(catchUpTimerRef.current);
    catchUpTimerRef.current = window.setTimeout(() => {
      catchUpTimerRef.current = null;
      void load();
    }, 100);
  }, [load]);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
      if (catchUpTimerRef.current !== null) window.clearTimeout(catchUpTimerRef.current);
    };
  }, [load]);

  useEffect(() => {
    if (refreshToken > 0) scheduleCatchUp();
  }, [refreshToken, scheduleCatchUp]);

  useEffect(() => {
    const stop = subscribeHamperContextInvalidations((event) => {
      onInvalidation?.(event);
      // An invalidation is a hint only. Never patch a committed record from the
      // event body; always fetch a complete authoritative Picked List snapshot.
      scheduleCatchUp();
    }, (status) => {
      setRealtimeStatus(status);
      if (status === 'connected') scheduleCatchUp();
    });
    return stop;
  }, [onInvalidation, scheduleCatchUp]);

  useEffect(() => {
    const onForeground = () => {
      if (document.visibilityState === 'visible') scheduleCatchUp();
    };
    window.addEventListener('online', scheduleCatchUp);
    window.addEventListener('pageshow', onForeground);
    document.addEventListener('visibilitychange', onForeground);
    return () => {
      window.removeEventListener('online', scheduleCatchUp);
      window.removeEventListener('pageshow', onForeground);
      document.removeEventListener('visibilitychange', onForeground);
    };
  }, [scheduleCatchUp]);

  const toggleExpanded = (contextId: string) => {
    setExpandedIds((current) => current.includes(contextId)
      ? current.filter((id) => id !== contextId)
      : [...current, contextId]);
  };

  const confirmDelete = async () => {
    if (!pendingDelete || deletingGiftSetId) return;
    setDeletingGiftSetId(pendingDelete.giftSetId);
    setDeleteError('');
    try {
      await onDeleteGiftSet(pendingDelete.contextId, pendingDelete.giftSetId);
      setPendingDelete(null);
      scheduleCatchUp();
    } catch (caught) {
      setDeleteError(caught instanceof Error ? caught.message : 'Không thể xóa Gift Set.');
    } finally {
      setDeletingGiftSetId(null);
    }
  };

  const pendingEntry = pendingDelete
    ? result?.entries.find((entry) => entry.contextId === pendingDelete.contextId) ?? null
    : null;
  const pendingGiftSet = pendingEntry?.context.giftSets.find((giftSet) => giftSet.id === pendingDelete?.giftSetId) ?? null;

  useEffect(() => {
    if (!pendingDelete) return;
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLButtonElement>(
      'button:not([disabled])',
    ));
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingGiftSetId) {
        event.preventDefault();
        setPendingDelete(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = focusable();
      if (nodes.length === 0) return;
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
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [pendingDelete, deletingGiftSetId]);

  return (
    <div className="hamper-picked-list" aria-live="polite">
      <div className="hamper-picked-list__toolbar">
        <p>Chỉ hiển thị Hamper đã được lưu và xác minh từ dữ liệu chung.</p>
        <div className="hamper-picked-list__toolbar-actions">
          <span className={'hamper-picked-list__realtime-state is-' + realtimeStatus}>
            {realtimeStatus === 'connected'
              ? <><Wifi size={13} /> Đồng bộ sự kiện</>
              : realtimeStatus === 'offline'
                ? <><WifiOff size={13} /> Ngoại tuyến</>
                : realtimeStatus === 'unavailable'
                  ? <><CloudOff size={13} /> Chưa kết nối</>
                  : <><RefreshCw size={12} className="is-spinning" /> Đang kết nối</>}
          </span>
          <button type="button" onClick={scheduleCatchUp} disabled={loading} aria-label="Làm mới danh sách Hamper">
            <RefreshCw size={15} className={loading ? 'is-spinning' : ''} />
            <span>{loading ? 'Đang cập nhật' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {catchingUp && result && (
        <div className="hamper-picked-list__sync-note" role="status">
          <RefreshCw size={14} className="is-spinning" />
          <span>Đang đối chiếu lại bản ghi với dữ liệu chung. Nội dung đang xem là bản xác minh gần nhất.</span>
        </div>
      )}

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
          <button type="button" onClick={scheduleCatchUp}>Thử lại</button>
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
                      <small>{entry.customerAssociation === 'associated' ? 'Đơn có khách hàng liên kết' : 'Hamper đơn · không gắn khách hàng'}</small>
                      <small>Cập nhật {formatDate(entry.updatedAt)}</small>
                    </span>
                    <span className="hamper-picked-list__entry-state">Đã lưu</span>
                    {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>
                  {expanded && (
                    <div id={'hamper-picked-detail-' + entry.contextId} className="hamper-picked-list__entry-panel">
                      <div className="hamper-picked-list__entry-actions">
                        <button type="button" onClick={() => onEdit(entry.contextId)} disabled={Boolean(deletingGiftSetId)}>
                          <Pencil size={14} /> Chỉnh sửa toàn bộ Context
                        </button>
                      </div>
                      <GiftSetDetail
                        entry={entry}
                        onDelete={(giftSetId) => { setDeleteError(''); setPendingDelete({ contextId: entry.contextId, giftSetId }); }}
                        deletingGiftSetId={deletingGiftSetId}
                      />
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

      {pendingDelete && pendingEntry && (
        <div ref={deleteDialogRef} className="hamper-picked-list__delete-confirm" role="alertdialog" aria-modal="true" aria-labelledby="hamper-picked-delete-title" aria-describedby="hamper-picked-delete-description" tabIndex={-1}>
          <div className="hamper-picked-list__delete-card">
            <div>
              <span>XÁC NHẬN XÓA DỮ LIỆU CHUNG</span>
              <strong id="hamper-picked-delete-title">Xóa “{pendingGiftSet?.name || 'Gift Set'}”?</strong>
              <p id="hamper-picked-delete-description">{pendingEntry.giftSetCount === 1
                ? 'Đây là Gift Set cuối cùng. Xóa cấu hình này sẽ xóa toàn bộ Context khỏi Picked List.'
                : 'Chỉ Gift Set được chọn và các Product Line thuộc nó bị xóa. Những Gift Set còn lại được giữ nguyên.'}</p>
              {deleteError && <small role="alert">{deleteError}</small>}
            </div>
            <div>
              <button type="button" onClick={() => setPendingDelete(null)} disabled={Boolean(deletingGiftSetId)}>Giữ lại</button>
              <button type="button" onClick={() => void confirmDelete()} disabled={Boolean(deletingGiftSetId)}>
                {deletingGiftSetId ? 'Đang xóa…' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

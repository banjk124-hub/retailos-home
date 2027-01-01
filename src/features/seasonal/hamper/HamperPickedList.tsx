import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, ChevronDown, ChevronRight, CloudOff, PackageCheck,
  RefreshCw, Pencil, Trash2, WifiOff, UserRound, UserMinus, UserX, Plus,
} from 'lucide-react';
import { fetchHamperPickedList, fetchHamperPickedContext, readCachedHamperPickedList, type HamperPickedListEntry, type HamperPickedListResult } from './hamperPickedListGateway';
import { subscribeHamperContextInvalidations, type HamperContextInvalidation, type HamperRealtimeStatus } from './hamperRealtime';
import type { HamperCustomerDeletePreview } from './hamperCustomerGateway';
import './HamperPickedList.css';

type Props = {
  refreshToken: number;
  onEdit: (contextId: string) => void;
  onDeleteGiftSet: (contextId: string, giftSetId: string) => Promise<void>;
  onSupplement: (contextId: string) => void;
  onGetCustomerDeletePreview: (customerId: string) => Promise<HamperCustomerDeletePreview>;
  onDetachCustomer: (contextId: string, expectedRevision: number) => Promise<void>;
  onDeleteCustomer: (preview: HamperCustomerDeletePreview) => Promise<void>;
  onInvalidation?: (event: HamperContextInvalidation | null) => void;
  focusContextId?: string | null;
  onFocusHandled?: () => void;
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
                <span>BỘ HAMPER</span>
                <h4>{giftSet.name || 'Bộ Hamper'}</h4>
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

export function HamperPickedList({
  refreshToken, onEdit, onDeleteGiftSet, onSupplement,
  onGetCustomerDeletePreview, onDetachCustomer, onDeleteCustomer, onInvalidation,
  focusContextId = null, onFocusHandled,
}: Props) {
  const [result, setResult] = useState<HamperPickedListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [realtimeStatus, setRealtimeStatus] = useState<HamperRealtimeStatus>('connecting');
  const [pendingDelete, setPendingDelete] = useState<{ contextId: string; giftSetId: string } | null>(null);
  const [deletingGiftSetId, setDeletingGiftSetId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [customerAction, setCustomerAction] = useState<
    | { kind: 'detach'; entry: HamperPickedListEntry }
    | { kind: 'delete'; entry: HamperPickedListEntry; preview: HamperCustomerDeletePreview }
    | null
  >(null);
  const [customerActionBusy, setCustomerActionBusy] = useState(false);
  const [customerActionError, setCustomerActionError] = useState('');
  const [customerPreviewLoading, setCustomerPreviewLoading] = useState(false);
  const customerDialogRef = useRef<HTMLDivElement | null>(null);
  const catchUpTimerRef = useRef<number | null>(null);
  const deleteDialogRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const queuedCatchUpRef = useRef(false);
  const mountedRef = useRef(true);
  const resultRef = useRef<HamperPickedListResult | null>(null);
  const entriesRef = useRef<HTMLDivElement | null>(null);
  const realtimeApplyQueueRef = useRef<Array<{
    eventId: string;
    contextId: string;
    revision: number;
    startedAt: number;
    action: 'upserted' | 'removed';
  }>>([]);

  useEffect(() => { resultRef.current = result; }, [result]);
  useEffect(() => {
    if (!result || realtimeApplyQueueRef.current.length === 0) return;
    const applied = realtimeApplyQueueRef.current.splice(0);
    for (const item of applied) {
      console.info('[hamper.realtime.telemetry]', {
        eventId: item.eventId,
        contextId: item.contextId,
        revision: item.revision,
        result: item.action,
        callbackToRenderMs: Math.round((performance.now() - item.startedAt) * 10) / 10,
      });
    }
  }, [result]);

  // Review/Save returns to the exact committed Context. Only an authoritative
  // server snapshot may confirm and focus the row; cached data is not enough.
  useEffect(() => {
    if (!focusContextId || !result || result.source !== 'server') return;
    if (!result.entries.some((entry) => entry.contextId === focusContextId)) {
      onFocusHandled?.();
      return;
    }
    setExpandedIds((current) => current.includes(focusContextId)
      ? current
      : [...current, focusContextId]);
  }, [focusContextId, result, onFocusHandled]);

  useEffect(() => {
    if (!focusContextId || !result || result.source !== 'server' || !expandedIds.includes(focusContextId)) return;
    const entry = Array.from(entriesRef.current?.querySelectorAll<HTMLElement>('[data-context-id]') ?? [])
      .find((element) => element.dataset.contextId === focusContextId);
    if (!entry) return;
    entry.scrollIntoView({ behavior: 'smooth', block: 'center' });
    entry.querySelector<HTMLButtonElement>('.hamper-picked-list__entry-trigger')
      ?.focus({ preventScroll: true });
    onFocusHandled?.();
  }, [focusContextId, result, expandedIds, onFocusHandled]);

  const load = useCallback((silent = false): Promise<void> => {
    if (inFlightRef.current) {
      queuedCatchUpRef.current = true;
      return inFlightRef.current;
    }
    if (!silent || !resultRef.current) setLoading(true);
    setError('');
    const task = (async () => {
      try {
        // Keep the last verified list visible while the authoritative refresh runs behind it.
        if (!resultRef.current) {
          try {
            const cached = await readCachedHamperPickedList();
            if (cached && mountedRef.current) {
              resultRef.current = cached;
              setResult(cached);
              setLoading(false);
            }
          } catch (cacheError) {
            // A damaged local copy must not prevent an authoritative server read.
            console.warn('[Hamper Picked List] Cached copy could not be read.', cacheError);
          }
        }
        const fresh = await fetchHamperPickedList();
        if (!mountedRef.current) return;
        resultRef.current = fresh;
        setResult(fresh);
        setExpandedIds((current) => current.filter((id) => fresh.entries.some((entry) => entry.contextId === id)));
        setDeleteError('');
      } catch {
        if (!mountedRef.current) return;
        setError(resultRef.current
          ? 'Chưa kiểm tra được thay đổi mới. Danh sách đang xem là bản đã xác nhận gần nhất.'
          : (navigator.onLine
            ? 'Chưa thể tải danh sách lúc này. Hãy thử lại.'
            : 'Thiết bị đang ngoại tuyến và chưa có danh sách đã lưu trên thiết bị.'));
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    })();
    inFlightRef.current = task;
    void task.finally(() => {
      inFlightRef.current = null;
      if (queuedCatchUpRef.current && mountedRef.current) {
        queuedCatchUpRef.current = false;
        void load(true);
      }
    });
    return task;
  }, []);

  const scheduleCatchUp = useCallback(() => {
    if (catchUpTimerRef.current !== null) window.clearTimeout(catchUpTimerRef.current);
    catchUpTimerRef.current = window.setTimeout(() => {
      catchUpTimerRef.current = null;
      void load(true);
    }, 100);
  }, [load]);

  const applyContextInvalidation = useCallback(async (event: HamperContextInvalidation | null) => {
    if (!event) {
      scheduleCatchUp();
      return;
    }
    const initial = resultRef.current;
    if (!initial) {
      scheduleCatchUp();
      return;
    }
    // A full snapshot already in flight owns the current reconciliation pass.
    // Queue one follow-up so it cannot overwrite a newer Context-scoped result.
    if (inFlightRef.current) {
      queuedCatchUpRef.current = true;
      return;
    }
    const initialEntry = initial.entries.find((entry) => entry.contextId === event.contextId);
    if (initialEntry && initialEntry.revision >= event.revision) return;

    const invalidationStartedAt = performance.now();
    try {
      const fresh = await fetchHamperPickedContext(event.contextId, event.revision);
      if (!mountedRef.current) return;
      const latest = resultRef.current;
      if (!latest) {
        scheduleCatchUp();
        return;
      }
      const currentEntry = latest.entries.find((entry) => entry.contextId === event.contextId);
      if (fresh && currentEntry && currentEntry.revision >= fresh.revision) return;
      const entries = fresh
        ? [...latest.entries.filter((entry) => entry.contextId !== event.contextId), fresh]
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
        : latest.entries.filter((entry) => entry.contextId !== event.contextId);
      if (!fresh && entries.length === latest.entries.length) return;
      const next = { ...latest, entries, refreshError: null };
      realtimeApplyQueueRef.current.push({
        eventId: event.eventId,
        contextId: event.contextId,
        revision: fresh?.revision ?? event.revision,
        startedAt: invalidationStartedAt,
        action: fresh ? 'upserted' : 'removed',
      });
      resultRef.current = next;
      setResult(next);
      if (!fresh) {
        setExpandedIds((current) => current.filter((id) => id !== event.contextId));
      }
    } catch (error) {
      console.warn('[Hamper Picked List] Context-scoped Realtime catch-up failed; falling back to full snapshot.', error);
      scheduleCatchUp();
    }
  }, [scheduleCatchUp]);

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
      // The event is only a pointer. Fetch the single authoritative Context;
      // malformed events and reconnects still use a full-list catch-up.
      void applyContextInvalidation(event);
    }, (status) => {
      setRealtimeStatus(status);
      if (status === 'connected') scheduleCatchUp();
    });
    return stop;
  }, [onInvalidation, applyContextInvalidation, scheduleCatchUp]);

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
      console.warn('[Hamper Picked List] Gift Set delete failed.', caught);
      setDeleteError('Chưa thể xóa bộ Hamper lúc này. Những nội dung còn lại vẫn được giữ. Hãy thử lại.');
    } finally {
      setDeletingGiftSetId(null);
    }
  };

  const openCustomerDelete = async (entry: HamperPickedListEntry) => {
    if (!entry.customer || customerPreviewLoading || customerActionBusy) return;
    setCustomerActionError('');
    setCustomerPreviewLoading(true);
    try {
      const preview = await onGetCustomerDeletePreview(entry.customer.id);
      setCustomerAction({ kind: 'delete', entry, preview });
    } catch {
      setCustomerActionError('Chưa thể kiểm tra phạm vi xóa khách hàng. Danh sách chưa bị thay đổi.');
    } finally {
      setCustomerPreviewLoading(false);
    }
  };

  const confirmCustomerAction = async () => {
    if (!customerAction || customerActionBusy) return;
    setCustomerActionBusy(true);
    setCustomerActionError('');
    try {
      if (customerAction.kind === 'detach') {
        await onDetachCustomer(customerAction.entry.contextId, customerAction.entry.revision);
      } else {
        await onDeleteCustomer(customerAction.preview);
      }
      setCustomerAction(null);
      scheduleCatchUp();
    } catch {
      setCustomerActionError('Thao tác chưa được xác nhận hoàn tất. Danh sách vẫn được giữ; hãy làm mới rồi thử lại.');
    } finally {
      setCustomerActionBusy(false);
    }
  };

  const pendingEntry = pendingDelete
    ? result?.entries.find((entry) => entry.contextId === pendingDelete.contextId) ?? null
    : null;
  const pendingGiftSet = pendingEntry?.context.giftSets.find((giftSet) => giftSet.id === pendingDelete?.giftSetId) ?? null;

  useEffect(() => {
    if (!customerAction) return;
    const dialog = customerDialogRef.current;
    if (!dialog) return;
    const first = dialog.querySelector<HTMLButtonElement>('button:not([disabled])');
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !customerActionBusy) {
        event.preventDefault();
        setCustomerAction(null);
        setCustomerActionError('');
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [customerAction, customerActionBusy]);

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
    <div className="hamper-picked-list">
      <div className="hamper-picked-list__toolbar">
        <p>Các đơn Hamper đã lưu</p>
        <div className="hamper-picked-list__toolbar-actions">
          {(realtimeStatus === 'offline' || realtimeStatus === 'unavailable') && (
            <span className={'hamper-picked-list__realtime-state is-' + realtimeStatus}>
              {realtimeStatus === 'offline' ? <><WifiOff size={13} /> Đang ngoại tuyến</> : <><CloudOff size={13} /> Chưa thể kết nối</>}
            </span>
          )}
          <button type="button" onClick={() => void load(false)} disabled={loading} aria-label="Làm mới danh sách Hamper">
            <RefreshCw size={15} className={loading ? 'is-spinning' : ''} />
            <span>{loading ? 'Đang kiểm tra' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {customerActionError && !customerAction && (
        <p className="hamper-picked-list__state is-error" role="alert">{customerActionError}</p>
      )}

      {loading && !result && (
        <div className="hamper-picked-list__loading" role="status">
          <small>Chưa có bản danh sách trên thiết bị. Đang kiểm tra các đơn đã lưu…</small>
        </div>
      )}

      {!loading && !result && (
        <div className="hamper-picked-list__state is-error" role="alert">
          <AlertCircle size={20} />
          <div><strong>Chưa thể tải danh sách</strong><p>{error || 'Chưa có bản danh sách đã lưu trên thiết bị.'}</p></div>
          <button type="button" onClick={scheduleCatchUp}>Thử lại</button>
        </div>
      )}

      {result && result.source === 'cache' && (
        <div className="hamper-picked-list__sync-note" role="status">
          <CloudOff size={15} />
          <span>Đang xem danh sách gần nhất · {formatDate(result.verifiedAt)}. Chưa thể kiểm tra thay đổi mới; danh sách sẽ được thử cập nhật lại.</span>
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
          <div><strong>Chưa có đơn Hamper nào</strong><p>Các đơn sẽ xuất hiện ở đây sau khi bạn nhấn Lưu thành công.</p></div>
        </div>
      )}

      {result && result.entries.length > 0 && (
        <>
          <div className="hamper-picked-list__entries" ref={entriesRef}>
            {result.entries.map((entry) => {
              const expanded = expandedIds.includes(entry.contextId);
              return (
                <article data-context-id={entry.contextId} className={'hamper-picked-list__entry' + (expanded ? ' is-expanded' : '')} key={entry.contextId}>
                  <button
                    type="button"
                    className="hamper-picked-list__entry-trigger"
                    aria-expanded={expanded}
                    aria-controls={'hamper-picked-detail-' + entry.contextId}
                    onClick={() => toggleExpanded(entry.contextId)}
                  >
                    <span className="hamper-picked-list__entry-icon"><PackageCheck size={19} /></span>
                    <span className="hamper-picked-list__entry-copy">
                      <strong>{entry.contextLabel?.trim() || 'Đơn Hamper'}</strong>
                      <small>{entry.physicalHamperCount} Hamper · {entry.productLineCount} sản phẩm · {entry.giftSetCount} bộ Hamper</small>
                      {entry.customerAssociation === 'associated' && (
                        <span className="hamper-picked-list__customer" data-customer-summary>
                          <UserRound size={13} />
                          <span><b>{entry.customer?.customerName?.trim() || 'Khách hàng chưa có tên'}</b>
                            {entry.customer?.customerPhone && <small>{entry.customer.customerPhone}</small>}
                          </span>
                        </span>
                      )}
                      {entry.customerAssociation === 'none' && <small>Không gắn khách hàng</small>}
                      <small>Ngày tạo {formatDate(entry.createdAt)} · Cập nhật {formatDate(entry.updatedAt)}</small>
                    </span>
                    <span className="hamper-picked-list__entry-state">Đã lưu</span>
                    {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>
                  {expanded && (
                    <div id={'hamper-picked-detail-' + entry.contextId} className="hamper-picked-list__entry-panel">
                      <div className="hamper-picked-list__entry-actions">
                        <button type="button" onClick={() => onEdit(entry.contextId)} disabled={Boolean(deletingGiftSetId)}>
                          <Pencil size={14} /> Chỉnh sửa đơn
                        </button>
                        {entry.customerAssociation === 'associated' && entry.customer && (
                          <>
                            <button type="button" onClick={() => onSupplement(entry.contextId)} disabled={Boolean(deletingGiftSetId)}>
                              <Plus size={14} /> Bổ sung bộ mới
                            </button>
                            <button type="button" onClick={() => { setCustomerActionError(''); setCustomerAction({ kind: 'detach', entry }); }} disabled={Boolean(deletingGiftSetId) || customerActionBusy}>
                              <UserMinus size={14} /> Gỡ khách hàng
                            </button>
                            <button type="button" onClick={() => void openCustomerDelete(entry)} disabled={Boolean(deletingGiftSetId) || customerPreviewLoading || customerActionBusy}>
                              <UserX size={14} /> {customerPreviewLoading ? 'Đang kiểm tra…' : 'Xóa khách hàng'}
                            </button>
                          </>
                        )}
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
            {result.source === 'server' ? 'Đơn đã được kiểm tra' : 'Bản đã lưu gần nhất'}
            <span>{result.entries.length} đơn</span>
          </div>
        </>
      )}

      {customerAction && (
        <div ref={customerDialogRef} className="hamper-picked-list__delete-confirm" role="alertdialog" aria-modal="true" aria-labelledby="hamper-customer-action-title" aria-describedby="hamper-customer-action-description" tabIndex={-1}>
          <div className="hamper-picked-list__delete-card">
            <div>
              <span>{customerAction.kind === 'detach' ? 'GỠ LIÊN KẾT CUSTOMER' : 'XÓA CUSTOMER VÀ TOÀN BỘ ĐƠN'}</span>
              <strong id="hamper-customer-action-title">
                {customerAction.kind === 'detach' ? 'Gỡ khách hàng khỏi đơn này?' : 'Xóa khách hàng này?'}
              </strong>
              <p id="hamper-customer-action-description">
                {customerAction.kind === 'detach'
                  ? 'Chỉ gỡ liên kết khỏi đơn Hamper đang chọn. Tất cả bộ Hamper và sản phẩm của đơn này vẫn được giữ nguyên và chuyển thành đơn không gắn khách hàng.'
                  : 'Thao tác này xóa hồ sơ khách hàng và toàn bộ đơn Hamper liên quan. Các đơn và sản phẩm bên dưới sẽ không thể khôi phục.'}
              </p>
              {customerAction.kind === 'delete' && (
                <dl className="hamper-picked-list__customer-delete-scope">
                  <div><dt>Khách hàng</dt><dd>{customerAction.preview.customerName || 'Chưa có tên'}{customerAction.preview.customerPhone ? ' · ' + customerAction.preview.customerPhone : ''}</dd></div>
                  <div><dt>Đơn Hamper</dt><dd>{customerAction.preview.contextCount}</dd></div>
                  <div><dt>Bộ Hamper</dt><dd>{customerAction.preview.giftSetCount}</dd></div>
                  <div><dt>Dòng sản phẩm</dt><dd>{customerAction.preview.productLineCount}</dd></div>
                </dl>
              )}
              {customerActionError && <small role="alert">{customerActionError}</small>}
            </div>
            <div>
              <button type="button" onClick={() => { setCustomerAction(null); setCustomerActionError(''); }} disabled={customerActionBusy}>Hủy</button>
              <button type="button" onClick={() => void confirmCustomerAction()} disabled={customerActionBusy}>
                {customerActionBusy ? 'Đang xử lý…' : customerAction.kind === 'detach' ? 'Gỡ khách hàng' : 'Xóa khách hàng và đơn'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDelete && pendingEntry && (
        <div ref={deleteDialogRef} className="hamper-picked-list__delete-confirm" role="alertdialog" aria-modal="true" aria-labelledby="hamper-picked-delete-title" aria-describedby="hamper-picked-delete-description" tabIndex={-1}>
          <div className="hamper-picked-list__delete-card">
            <div>
              <span>XÁC NHẬN XÓA BỘ HAMPER</span>
              <strong id="hamper-picked-delete-title">Xóa “{pendingGiftSet?.name || 'Bộ Hamper'}”?</strong>
              <p id="hamper-picked-delete-description">{pendingEntry.giftSetCount === 1
                ? 'Đây là bộ Hamper cuối cùng. Xóa bộ này sẽ xóa cả đơn Hamper khỏi danh sách.'
                : 'Chỉ xóa bộ Hamper này và các sản phẩm bên trong. Những bộ còn lại vẫn được giữ.'}</p>
              {deleteError && <small role="alert">{deleteError}</small>}
            </div>
            <div>
              <button type="button" onClick={() => setPendingDelete(null)} disabled={Boolean(deletingGiftSetId)}>Giữ lại</button>
              <button type="button" onClick={() => void confirmDelete()} disabled={Boolean(deletingGiftSetId)}>
                {deletingGiftSetId ? 'Đang xóa…' : 'Xóa bộ Hamper'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

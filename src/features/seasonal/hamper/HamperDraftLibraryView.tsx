import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle, ArrowLeft, ArchiveRestore, CheckCircle2, ChevronRight, ClipboardList,
  Clock3, Download, FileWarning, MoreHorizontal, Pencil, Plus,
  RefreshCw, Trash2, X,
} from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import { useModalFocus } from './useModalFocus';
import type { HamperDraftRecord, HamperQuarantinedDraftSummary } from './hamperDraftStore';
import './hamper-vs02.css';

type QuarantinedRecord = {
  ownerId: string;
  originalDraftId: string;
  capturedAt: string;
  reason: string;
  rawRecord: unknown;
};

type Props = {
  employeeName: string;
  onModalStateChange?: (active: boolean) => void;
  drafts: HamperDraftRecord[];
  quarantinedDrafts: HamperQuarantinedDraftSummary[];
  draftsReady: boolean;
  activeDraftId: string | null;
  busy: boolean;
  notice: string;
  error: string;
  onDismissNotice: () => void;
  onDismissError: () => void;
  onBack: () => void;
  onCreate: () => void;
  onResume: (draftId: string) => Promise<HamperDraftRecord | null>;
  onRename: (draftId: string, name: string) => Promise<HamperDraftRecord | null>;
  onDelete: (draftId: string) => Promise<boolean>;
  onReadQuarantine: (quarantineId: string) => Promise<QuarantinedRecord | undefined>;
  onRestore: (quarantineId: string) => Promise<HamperDraftRecord | null>;
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Thời điểm chưa xác định';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

function draftMetrics(draft: HamperDraftRecord) {
  const giftSets = draft.collection.giftSets.length;
  const lines = draft.collection.giftSets.reduce((total, set) => total + set.lines.length, 0);
  const actualSets = draft.collection.giftSets.reduce((total, set) => total + set.setQuantity, 0);
  return { giftSets, lines, actualSets };
}

function safeFilePart(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, '-').slice(0, 64) || 'draft';
}

export default function HamperDraftLibraryView({
  employeeName,
  onModalStateChange,
  drafts,
  quarantinedDrafts,
  draftsReady,
  activeDraftId,
  busy,
  notice,
  error,
  onDismissNotice,
  onDismissError,
  onBack,
  onCreate,
  onResume,
  onRename,
  onDelete,
  onReadQuarantine,
  onRestore,
}: Props) {
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(activeDraftId);
  const [renameTarget, setRenameTarget] = useState<HamperDraftRecord | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<HamperDraftRecord | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const libraryHeadingRef = useRef<HTMLHeadingElement>(null);
  const deleteSucceededRef = useRef(false);
  const renameDialogRef = useModalFocus<HTMLFormElement>(Boolean(renameTarget), () => setRenameTarget(null));
  const deleteDialogRef = useModalFocus<HTMLElement>(Boolean(deleteTarget), () => setDeleteTarget(null), !deleteSucceededRef.current);

  useLayoutEffect(() => {
    onModalStateChange?.(Boolean(renameTarget || deleteTarget));
    return () => onModalStateChange?.(false);
  }, [onModalStateChange, renameTarget, deleteTarget]);

  useEffect(() => {
    if (!deleteTarget && deleteSucceededRef.current) {
      deleteSucceededRef.current = false;
      libraryHeadingRef.current?.focus();
    }
  }, [deleteTarget]);

  const selectedDraft = useMemo(
    () => drafts.find((draft) => draft.draftId === selectedDraftId) ?? null,
    [drafts, selectedDraftId],
  );

  const startRename = (draft: HamperDraftRecord) => {
    setRenameTarget(draft);
    setRenameValue(draft.collection.name);
  };

  const confirmRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!renameTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const result = await onRename(renameTarget.draftId, renameValue);
      if (result) setSelectedDraftId(result.draftId);
      setRenameTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || actionBusy) return;
    setActionBusy(true);
    try {
      const deleted = await onDelete(deleteTarget.draftId);
      if (deleted) {
        deleteSucceededRef.current = true;
        if (selectedDraftId === deleteTarget.draftId) setSelectedDraftId(null);
      }
      setDeleteTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const resume = async (draftId: string) => {
    if (busy || actionBusy) return;
    setActionBusy(true);
    try {
      const result = await onResume(draftId);
      if (result) onBack();
    } finally {
      setActionBusy(false);
    }
  };

  const exportRecovery = async (quarantineId: string) => {
    setRecoveryMessage('');
    try {
      const record = await onReadQuarantine(quarantineId);
      if (!record) throw new Error('Không tìm thấy dữ liệu khôi phục của nhân viên hiện tại.');
      const payload = JSON.stringify({
        format: 'retailos-hamper-draft-recovery',
        exportedAt: new Date().toISOString(),
        ownerId: record.ownerId,
        originalDraftId: record.originalDraftId,
        capturedAt: record.capturedAt,
        reason: record.reason,
        rawRecord: record.rawRecord,
      }, null, 2);
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `retailos-hamper-recovery-${safeFilePart(record.originalDraftId)}.json`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setRecoveryMessage('Đã tạo bản xuất dữ liệu gốc. Bản ghi vẫn được giữ trong vùng cách ly.');
    } catch (cause) {
      setRecoveryMessage(cause instanceof Error ? cause.message : 'Không thể xuất dữ liệu khôi phục.');
    }
  };

  const restoreRecovery = async (quarantineId: string) => {
    setRecoveryMessage('');
    setActionBusy(true);
    try {
      const restored = await onRestore(quarantineId);
      if (restored) {
        setSelectedDraftId(restored.draftId);
        setRecoveryMessage('Đã khôi phục bản nháp vào danh sách làm việc.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <section className="hamper-vs02" aria-label="Thư viện bản nháp Hamper">
      <header className="hamper-vs02__header">
        <MotionButton variant="control" type="button" className="hamper-vs02__back" onClick={onBack} aria-label="Quay lại danh mục">
          <Icon icon={ArrowLeft} size={18} /><span>Danh mục</span>
        </MotionButton>
        <div className="hamper-vs02__heading">
          <span className="hamper-vs02__eyebrow">HAMPER WORKSPACE · LOCAL LIBRARY</span>
          <h1>Bản nháp trên thiết bị này</h1>
          <p>Công việc chưa hoàn tất chỉ thuộc phiên nhân viên và thiết bị này. Không đồng bộ lên thiết bị khác.</p>
        </div>
        <div className="hamper-vs02__employee">{employeeName}</div>
      </header>

      {notice && <div className="hamper-vs02__notice" role="status"><Icon icon={CheckCircle2} size={17} /><span>{notice}</span><button type="button" aria-label="Đóng thông báo" onClick={onDismissNotice}><Icon icon={X} size={16} /></button></div>}
      {error && <div className="hamper-vs02__notice is-error" role="alert"><Icon icon={AlertTriangle} size={17} /><span>{error}</span><button type="button" aria-label="Đóng lỗi" onClick={onDismissError}><Icon icon={X} size={16} /></button></div>}

      <MotionCascade as="div" className="hamper-vs02__layout" step="short">
        <main className="hamper-vs02__main">
          <div className="hamper-vs02__section-heading">
            <div>
              <span className="hamper-vs02__kicker">WORK QUEUE</span>
              <h2 ref={libraryHeadingRef} tabIndex={-1}>Công việc đang lưu</h2>
              <p>{draftsReady ? `${drafts.length} bản nháp có thể tiếp tục` : 'Đang kiểm tra dữ liệu trên thiết bị…'}</p>
            </div>
            <MotionButton variant="brand" type="button" disabled={!draftsReady || busy || actionBusy} onClick={onCreate}>
              <Icon icon={Plus} size={17} /> Tạo bộ quà mới
            </MotionButton>
          </div>

          {!draftsReady ? (
            <Surface variant="panel" className="hamper-vs02__loading"><Icon icon={RefreshCw} size={19} /> Đang đọc thư viện bản nháp…</Surface>
          ) : drafts.length === 0 ? (
            <Surface variant="panel" className="hamper-vs02__empty">
              <span className="hamper-vs02__empty-mark"><Icon icon={ClipboardList} size={28} /></span>
              <span className="hamper-vs02__kicker">CHƯA CÓ CÔNG VIỆC</span>
              <h3>Bắt đầu từ một sản phẩm</h3>
              <p>Bản nháp chỉ được tạo khi bạn xác nhận thêm sản phẩm vào một bộ quà. Việc xem danh mục không tạo dữ liệu dở dang.</p>
              <MotionButton variant="brand" type="button" onClick={onCreate}><Icon icon={Plus} size={17} /> Mở danh mục sản phẩm</MotionButton>
            </Surface>
          ) : (
            <div className="hamper-vs02__draft-list" aria-label="Danh sách bản nháp">
              {drafts.map((draft, index) => {
                const metrics = draftMetrics(draft);
                const selected = selectedDraftId === draft.draftId;
                return (
                  <Surface as="article" variant="raised" className={`hamper-vs02__draft-card${selected ? ' is-selected' : ''}`} key={draft.draftId}>
                    <button type="button" className="hamper-vs02__draft-inspect" aria-pressed={selected} onClick={() => setSelectedDraftId(selected ? null : draft.draftId)}>
                      <span className="hamper-vs02__draft-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="hamper-vs02__draft-copy">
                        <span className="hamper-vs02__draft-meta">
                          <span className={draft.collection.collectionType === 'customer' ? 'is-customer' : 'is-display'}>{draft.collection.collectionType === 'customer' ? 'KHÁCH HÀNG' : 'TRƯNG BÀY'}</span>
                          {draft.draftId === activeDraftId && <span className="is-active">ĐANG MỞ</span>}
                          {draft.commitIntent && <span className="is-warning">CẦN ĐỐI CHIẾU</span>}
                        </span>
                        <strong>{draft.collection.name}</strong>
                        <small><Icon icon={Clock3} size={13} /> Cập nhật {formatDate(draft.updatedAt)}</small>
                        <span className="hamper-vs02__draft-stats">{metrics.giftSets} Gift Set · {metrics.lines} Product Line · {metrics.actualSets} bộ thực tế</span>
                      </span>
                      <Icon icon={ChevronRight} size={19} />
                    </button>
                    <div className="hamper-vs02__draft-actions">
                      <MotionButton variant="brand" type="button" disabled={busy || actionBusy} onClick={() => void resume(draft.draftId)}>Tiếp tục</MotionButton>
                      <details className="hamper-vs02__draft-menu">
                        <summary aria-label={`Tùy chọn bản nháp ${draft.collection.name}`}><Icon icon={MoreHorizontal} size={19} /></summary>
                        <div>
                          <button type="button" disabled={Boolean(draft.commitIntent) || busy || actionBusy} onClick={() => startRename(draft)}><Icon icon={Pencil} size={15} /> Đổi tên</button>
                          <button type="button" className="is-danger" disabled={Boolean(draft.commitIntent) || busy || actionBusy} onClick={() => setDeleteTarget(draft)}><Icon icon={Trash2} size={15} /> Xóa bản nháp</button>
                        </div>
                      </details>
                    </div>
                  </Surface>
                );
              })}
            </div>
          )}

          {quarantinedDrafts.length > 0 && (
            <section className="hamper-vs02__recovery" aria-labelledby="hamper-vs02-recovery-title">
              <header>
                <div><span className="hamper-vs02__kicker">DATA RECOVERY</span><h2 id="hamper-vs02-recovery-title">Bản nháp cần khôi phục</h2><p>Dữ liệu gốc được giữ riêng, không tham gia danh sách chỉnh sửa thông thường.</p></div>
                <span>{quarantinedDrafts.length} bản ghi</span>
              </header>
              {recoveryMessage && <div className="hamper-vs02__recovery-message" role="status">{recoveryMessage}</div>}
              <div className="hamper-vs02__recovery-list">
                {quarantinedDrafts.map((item) => (
                  <Surface variant="panel" className="hamper-vs02__recovery-card" key={item.quarantineId}>
                    <Icon icon={FileWarning} size={20} />
                    <div><strong>{item.originalDraftId}</strong><small>{formatDate(item.capturedAt)} · Dữ liệu không tương thích hoặc không hợp lệ</small></div>
                    <div className="hamper-vs02__recovery-actions">
                      <button type="button" disabled={actionBusy} onClick={() => void exportRecovery(item.quarantineId)}><Icon icon={Download} size={15} /> Xuất dữ liệu gốc</button>
                      <button type="button" disabled={actionBusy} onClick={() => void restoreRecovery(item.quarantineId)}><Icon icon={ArchiveRestore} size={15} /> Thử khôi phục</button>
                    </div>
                  </Surface>
                ))}
              </div>
            </section>
          )}
        </main>

        <aside className="hamper-vs02__inspector" aria-label="Chi tiết bản nháp đang chọn">
          {selectedDraft ? (
            <>
              <header><div><span className="hamper-vs02__kicker">DRAFT INSPECTOR</span><h2>Chi tiết bản nháp</h2></div><button type="button" aria-label="Đóng chi tiết" onClick={() => setSelectedDraftId(null)}><Icon icon={X} size={17} /></button></header>
              <div className="hamper-vs02__inspector-name">{selectedDraft.collection.name}</div>
              <div className="hamper-vs02__inspector-meta">{selectedDraft.collection.collectionType === 'customer' ? 'Bộ quà khách hàng' : 'Bộ quà trưng bày'} · Cập nhật {formatDate(selectedDraft.updatedAt)}</div>
              {selectedDraft.commitIntent && <div className="hamper-vs02__commit-warning"><Icon icon={AlertTriangle} size={16} /> Giao dịch trước chưa xác định kết quả. Draft được bảo toàn; không thể đổi tên hoặc xóa cho đến khi đối chiếu.</div>}
              {selectedDraft.collection.customer && <dl className="hamper-vs02__customer"><div><dt>Khách hàng</dt><dd>{selectedDraft.collection.customer.customerName}</dd></div><div><dt>Điện thoại</dt><dd>{selectedDraft.collection.customer.customerPhone}</dd></div><div><dt>Dự kiến</dt><dd>{selectedDraft.collection.customer.plannedSetCount} bộ</dd></div></dl>}
              <div className="hamper-vs02__set-list">
                {selectedDraft.collection.giftSets.map((set, index) => (
                  <section key={set.giftSetId}>
                    <header><strong>{String(index + 1).padStart(2, '0')} · {set.name}</strong><span>{set.setQuantity} bộ</span></header>
                    {set.lines.length === 0 ? <small>Chưa có Product Line</small> : <ul>{set.lines.map((line) => <li key={line.lineId}><span>{line.savedItem?.product_name ?? line.goldcode}</span><small>{line.quantityPerSet} / bộ</small></li>)}</ul>}
                  </section>
                ))}
              </div>
              <MotionButton variant="brand" type="button" disabled={busy || actionBusy} onClick={() => void resume(selectedDraft.draftId)}>Tiếp tục bản nháp <Icon icon={ChevronRight} size={17} /></MotionButton>
            </>
          ) : (
            <div className="hamper-vs02__inspector-empty">
              <span><Icon icon={ClipboardList} size={25} /></span>
              <strong>Chọn một bản nháp để kiểm tra</strong>
              <p>Xem loại bộ quà, khách hàng, các Gift Set và Product Line trước khi tiếp tục.</p>
            </div>
          )}
        </aside>
      </MotionCascade>

      {renameTarget && (
        <div className="hamper-vs02__dialog-layer">
          <button type="button" className="hamper-vs02__dialog-backdrop" aria-label="Hủy đổi tên" onClick={() => setRenameTarget(null)} />
          <form ref={renameDialogRef} className="hamper-vs02__dialog" role="dialog" aria-modal="true" aria-labelledby="hamper-vs02-rename-title" onSubmit={(event) => void confirmRename(event)}>
            <span className="hamper-vs02__dialog-icon"><Icon icon={Pencil} size={21} /></span>
            <h2 id="hamper-vs02-rename-title">Đổi tên bản nháp</h2>
            <p>Chỉ thay đổi tên của bản nháp cục bộ này. Nội dung Gift Set và Product Line được giữ nguyên.</p>
            <label><span>Tên bản nháp</span><input autoFocus maxLength={80} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></label>
            <footer><MotionButton variant="control" type="button" disabled={actionBusy} onClick={() => setRenameTarget(null)}>Hủy</MotionButton><MotionButton variant="brand" type="submit" disabled={actionBusy || !renameValue.trim()}>Lưu tên</MotionButton></footer>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="hamper-vs02__dialog-layer">
          <button type="button" className="hamper-vs02__dialog-backdrop" aria-label="Hủy xóa" onClick={() => setDeleteTarget(null)} />
          <section ref={deleteDialogRef} className="hamper-vs02__dialog" role="alertdialog" aria-modal="true" aria-labelledby="hamper-vs02-delete-title" tabIndex={-1}>
            <span className="hamper-vs02__dialog-icon is-danger"><Icon icon={Trash2} size={21} /></span>
            <h2 id="hamper-vs02-delete-title">Xóa bản nháp này?</h2>
            <p><strong>“{deleteTarget.collection.name}”</strong> sẽ chỉ bị xóa khỏi bộ nhớ trên thiết bị này. Không có Pick Collection đã Commit nào bị Archive hoặc xóa.</p>
            <footer><MotionButton variant="control" type="button" disabled={actionBusy} onClick={() => setDeleteTarget(null)}>Giữ lại</MotionButton><MotionButton variant="brand" type="button" disabled={actionBusy || Boolean(deleteTarget.commitIntent)} onClick={() => void confirmDelete()}>Xóa bản nháp</MotionButton></footer>
          </section>
        </div>
      )}
    </section>
  );
}

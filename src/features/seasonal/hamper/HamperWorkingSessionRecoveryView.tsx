import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArchiveRestore, ArrowLeft, CheckCircle2, ChevronRight, Clock3, Download, FileWarning, Trash2, X } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import { useModalFocus } from './useModalFocus';
import type {
  WorkingSessionRecord,
  WorkingSessionQuarantineSummary,
  WorkingSessionQuarantineRecord,
} from './hamperWorkingSession';
import './hamper-vs02.css';

type Props = {
  employeeName: string;
  onModalStateChange?: (active: boolean) => void;
  sessions: WorkingSessionRecord[];
  quarantinedSessions: WorkingSessionQuarantineSummary[];
  sessionsReady: boolean;
  activeSessionId: string | null;
  busy: boolean;
  notice: string;
  error: string;
  onDismissNotice: () => void;
  onDismissError: () => void;
  onBack: () => void;
  onResume: (workingSessionId: string) => Promise<WorkingSessionRecord | null>;
  onAbandon: (workingSessionId: string) => Promise<boolean>;
  onReadQuarantine: (quarantineId: string) => Promise<WorkingSessionQuarantineRecord | undefined>;
  onRestoreQuarantine: (quarantineId: string) => Promise<WorkingSessionRecord | null>;
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Thời điểm chưa xác định';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

function metrics(session: WorkingSessionRecord) {
  const giftSets = session.collection.giftSets.length;
  const lines = session.collection.giftSets.reduce((total, set) => total + set.lines.length, 0);
  const actualSets = session.collection.giftSets.reduce((total, set) => total + set.setQuantity, 0);
  return { giftSets, lines, actualSets };
}

function safeFilePart(value: string): string {
  return value.replace(/[^a-zA-Z0-9-_]/g, '-').slice(0, 64) || 'working-session';
}

export default function HamperWorkingSessionRecoveryView({
  employeeName,
  onModalStateChange,
  sessions,
  quarantinedSessions,
  sessionsReady,
  activeSessionId,
  busy,
  notice,
  error,
  onDismissNotice,
  onDismissError,
  onBack,
  onResume,
  onAbandon,
  onReadQuarantine,
  onRestoreQuarantine,
}: Props) {
  const [abandonTarget, setAbandonTarget] = useState<WorkingSessionRecord | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const abandonDialogRef = useModalFocus<HTMLElement>(Boolean(abandonTarget), () => setAbandonTarget(null));

  useEffect(() => {
    onModalStateChange?.(Boolean(abandonTarget));
    return () => onModalStateChange?.(false);
  }, [onModalStateChange, abandonTarget]);

  const resume = async (workingSessionId: string) => {
    if (busy || actionBusy) return;
    setActionBusy(true);
    try {
      const resumed = await onResume(workingSessionId);
      if (resumed) onBack();
    } finally {
      setActionBusy(false);
    }
  };

  const confirmAbandon = async () => {
    if (!abandonTarget || actionBusy || abandonTarget.commitIntent) return;
    setActionBusy(true);
    try {
      const abandoned = await onAbandon(abandonTarget.workingSessionId);
      if (abandoned) setAbandonTarget(null);
    } finally {
      setActionBusy(false);
    }
  };

  const exportQuarantine = async (quarantineId: string) => {
    setRecoveryMessage('');
    try {
      const record = await onReadQuarantine(quarantineId);
      if (!record) throw new Error('Không tìm thấy dữ liệu phục hồi thuộc nhân viên hiện tại.');
      const payload = JSON.stringify({
        format: 'retailos-hamper-working-session-recovery',
        exportedAt: new Date().toISOString(),
        ownerId: record.ownerId,
        originalWorkingSessionId: record.originalWorkingSessionId,
        capturedAt: record.capturedAt,
        reason: record.reason,
        rawRecord: record.rawRecord,
      }, null, 2);
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'retailos-working-session-recovery-' + safeFilePart(record.originalWorkingSessionId) + '.json';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setRecoveryMessage('Đã xuất dữ liệu gốc. Bản ghi vẫn được giữ trong vùng cách ly.');
    } catch (cause) {
      setRecoveryMessage(cause instanceof Error ? cause.message : 'Không thể xuất dữ liệu phục hồi.');
    }
  };

  const restoreQuarantine = async (quarantineId: string) => {
    setRecoveryMessage('');
    setActionBusy(true);
    try {
      const restored = await onRestoreQuarantine(quarantineId);
      if (restored) setRecoveryMessage('Đã khôi phục công việc vào danh sách tiếp tục.');
    } catch (cause) {
      setRecoveryMessage(cause instanceof Error ? cause.message : 'Không thể khôi phục công việc.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <section className="hamper-vs02" aria-label="Công việc Hamper chưa xác nhận">
      <header className="hamper-vs02__header">
        <MotionButton variant="control" type="button" className="hamper-vs02__back" onClick={onBack} aria-label="Quay lại danh mục">
          <Icon icon={ArrowLeft} size={18} /><span>Danh mục</span>
        </MotionButton>
        <div className="hamper-vs02__heading">
          <span className="hamper-vs02__eyebrow">HAMPER WORKBENCH · LOCAL RECOVERY</span>
          <h1>Công việc chưa xác nhận</h1>
          <p>Các phiên chuẩn bị chỉ lưu trên thiết bị này. Chưa có công việc nào được chia sẻ cho nhân viên hoặc thiết bị khác.</p>
        </div>
        <div className="hamper-vs02__employee">{employeeName}</div>
      </header>

      {notice && <div className="hamper-vs02__notice" role="status"><Icon icon={CheckCircle2} size={17} /><span>{notice}</span><button type="button" aria-label="Đóng thông báo" onClick={onDismissNotice}><Icon icon={X} size={16} /></button></div>}
      {error && <div className="hamper-vs02__notice is-error" role="alert"><Icon icon={AlertTriangle} size={17} /><span>{error}</span><button type="button" aria-label="Đóng lỗi" onClick={onDismissError}><Icon icon={X} size={16} /></button></div>}

      <MotionCascade as="div" className="hamper-vs02__layout" step="short">
        <main className="hamper-vs02__main">
          <div className="hamper-vs02__section-heading">
            <div>
              <span className="hamper-vs02__kicker">CONTINUE WORK</span>
              <h2 ref={headingRef} tabIndex={-1}>Có thể tiếp tục</h2>
              <p>{sessionsReady ? sessions.length + ' công việc được lưu cục bộ' : 'Đang kiểm tra dữ liệu trên thiết bị…'}</p>
            </div>
          </div>

          {!sessionsReady ? (
            <Surface variant="panel" className="hamper-vs02__loading"><Clock3 size={19} /> Đang đọc trạng thái phục hồi…</Surface>
          ) : sessions.length === 0 ? (
            <Surface variant="panel" className="hamper-vs02__empty">
              <span className="hamper-vs02__empty-mark"><Clock3 size={28} /></span>
              <span className="hamper-vs02__kicker">KHÔNG CÓ CÔNG VIỆC DỞ DANG</span>
              <h3>Bắt đầu từ danh mục sản phẩm</h3>
              <p>Việc xem, tìm kiếm hoặc quét sản phẩm không tự tạo Working Session. Phiên phục hồi chỉ bắt đầu sau thao tác nghiệp vụ đầu tiên.</p>
              <MotionButton variant="brand" type="button" onClick={onBack}>Mở danh mục sản phẩm</MotionButton>
            </Surface>
          ) : (
            <div className="hamper-vs02__draft-list" aria-label="Danh sách công việc có thể tiếp tục">
              {sessions.map((session, index) => {
                const summary = metrics(session);
                const hasIntent = Boolean(session.commitIntent);
                const hasReceipt = Boolean(session.commitIntent?.receipt || session.lastCommitReceipt);
                return (
                  <Surface as="article" variant="raised" className="hamper-vs02__draft-card" key={session.workingSessionId}>
                    <div className="hamper-vs02__draft-inspect">
                      <span className="hamper-vs02__draft-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="hamper-vs02__draft-copy">
                        <span className="hamper-vs02__draft-meta">
                          <span className={session.collection.collectionType === 'customer' ? 'is-customer' : 'is-display'}>{session.collection.collectionType === 'customer' ? 'KHÁCH HÀNG' : 'TRƯNG BÀY'}</span>
                          {session.workingSessionId === activeSessionId && <span className="is-active">ĐANG MỞ</span>}
                          {hasIntent && <span className="is-warning">{hasReceipt ? 'ĐÃ NHẬN RECEIPT' : 'CẦN ĐỐI CHIẾU COMMIT'}</span>}
                        </span>
                        <strong>{session.collection.name || 'Bộ quà chưa đặt tên'}</strong>
                        <small><Clock3 size={13} /> Cập nhật {formatDate(session.updatedAt)}</small>
                        <span className="hamper-vs02__draft-stats">{summary.giftSets} Gift Set · {summary.lines} Product Line · {summary.actualSets} bộ thực tế</span>
                      </span>
                      <ChevronRight size={19} />
                    </div>
                    <div className="hamper-vs02__draft-actions">
                      <MotionButton variant="brand" type="button" disabled={busy || actionBusy} onClick={() => void resume(session.workingSessionId)}>
                        {hasReceipt ? 'Đối chiếu kết quả' : hasIntent ? 'Tiếp tục khôi phục' : 'Tiếp tục'}
                      </MotionButton>
                      <MotionButton variant="control" type="button" disabled={busy || actionBusy || hasIntent} onClick={() => setAbandonTarget(session)}>
                        <Trash2 size={15} /> Bỏ công việc
                      </MotionButton>
                    </div>
                  </Surface>
                );
              })}
            </div>
          )}

          {quarantinedSessions.length > 0 && (
            <section className="hamper-vs02__recovery" aria-labelledby="hamper-vs02-recovery-title">
              <header>
                <div><span className="hamper-vs02__kicker">DATA RECOVERY</span><h2 id="hamper-vs02-recovery-title">Dữ liệu cần kiểm tra</h2><p>Dữ liệu gốc được giữ riêng; chỉ khôi phục khi phiên bản hiện tại xác nhận cấu trúc hợp lệ.</p></div>
                <span>{quarantinedSessions.length} bản ghi</span>
              </header>
              {recoveryMessage && <div className="hamper-vs02__recovery-message" role="status">{recoveryMessage}</div>}
              <div className="hamper-vs02__recovery-list">
                {quarantinedSessions.map((item) => (
                  <Surface as="article" variant="raised" className="hamper-vs02__recovery-card" key={item.quarantineId}>
                    <FileWarning size={20} />
                    <div>
                      <strong>Công việc cần phục hồi</strong>
                      <small>{formatDate(item.capturedAt)} · {item.reason}</small>
                    </div>
                    <div className="hamper-vs02__recovery-actions">
                      <button type="button" disabled={actionBusy} onClick={() => void exportQuarantine(item.quarantineId)}><Download size={14} /> Xuất dữ liệu</button>
                      <button type="button" disabled={actionBusy} onClick={() => void restoreQuarantine(item.quarantineId)}><ArchiveRestore size={14} /> Thử khôi phục</button>
                    </div>
                  </Surface>
                ))}
              </div>
            </section>
          )}
        </main>

        <aside className="hamper-vs02__inspector">
          <div className="hamper-vs02__inspector-empty">
            <Clock3 size={30} />
            <strong>Tiếp tục công việc chưa xác nhận</strong>
            <p>Chọn một công việc để tiếp tục đúng trạng thái đã lưu. Dữ liệu chưa xác nhận không xuất hiện trong danh sách Hamper đã cam kết.</p>
          </div>
        </aside>
      </MotionCascade>

      {abandonTarget && (
        <div className="hamper-vs02__dialog-layer">
          <button type="button" className="hamper-vs02__dialog-backdrop" aria-label="Hủy bỏ công việc" onClick={() => setAbandonTarget(null)} />
          <section ref={abandonDialogRef} className="hamper-vs02__dialog" role="alertdialog" aria-modal="true" aria-labelledby="working-session-abandon-title" tabIndex={-1}>
            <span className="hamper-vs02__dialog-icon is-danger"><Trash2 size={22} /></span>
            <h2 id="working-session-abandon-title">Bỏ công việc chưa xác nhận?</h2>
            <p>“{abandonTarget.collection.name}” và checkpoint cục bộ của phiên này sẽ bị xóa khỏi thiết bị. Không có Hamper đã cam kết nào bị ảnh hưởng.</p>
            <footer>
              <MotionButton variant="control" type="button" disabled={actionBusy} onClick={() => setAbandonTarget(null)}>Giữ lại</MotionButton>
              <MotionButton variant="brand" type="button" disabled={actionBusy || Boolean(abandonTarget.commitIntent)} onClick={() => void confirmAbandon()}>Xác nhận bỏ công việc</MotionButton>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}

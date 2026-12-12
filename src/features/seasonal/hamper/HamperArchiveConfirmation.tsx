import type { HamperSharedSummary } from './hamperLocalStore';
import { MotionButton, MotionPresence, MOTION_PRESETS } from '../../../shared/motion';
import '../../../shared/components/surface/surface.css';
import { useModalFocus } from './useModalFocus';

type Props = {
  hamper: HamperSharedSummary | null;
  busy: boolean;
  isOffline: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function HamperArchiveConfirmation({
  hamper,
  busy,
  isOffline,
  onCancel,
  onConfirm,
}: Props) {
  const dialogRef = useModalFocus<HTMLElement>(Boolean(hamper), onCancel);
  if (!hamper) return null;

  const offline = isOffline || !navigator.onLine;

  return (
    <div className="tet-hamper-exit-layer">
      <MotionPresence as="div" preset={MOTION_PRESETS.presence} phase="reveal" className="tet-hamper-archive-presence">
        <section
          ref={dialogRef}
          className="surface surface--floating tet-hamper-exit-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="tet-hamper-archive-title"
          aria-describedby="tet-hamper-archive-description"
          tabIndex={-1}
        >
          <strong id="tet-hamper-archive-title">Xóa bộ quà khỏi thư viện?</strong>
          <p id="tet-hamper-archive-description">
            “{hamper.name}” sẽ được chuyển sang trạng thái lưu trữ và biến mất khỏi thư viện trên các thiết bị. Dữ liệu lịch sử vẫn được giữ lại.
          </p>
          {offline && <p role="note">Cần kết nối mạng để thực hiện thao tác này.</p>}
          <MotionButton variant="control" type="button" disabled={busy} onClick={onCancel}>Giữ lại</MotionButton>
          <MotionButton variant="brand" type="button" disabled={busy || offline} onClick={onConfirm}>
            {busy ? 'Đang lưu trữ…' : 'Xóa khỏi thư viện'}
          </MotionButton>
        </section>
      </MotionPresence>
    </div>
  );
}

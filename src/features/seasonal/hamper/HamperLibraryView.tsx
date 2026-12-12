import { ChevronRight, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade } from '../../../shared/motion';
import { Surface } from '../../../shared/components/surface/Surface';
import type { HamperSharedSummary } from './hamperLocalStore';

type Props = {
  employeeName: string;
  workspaceRestored: boolean;
  busy: boolean;
  isOffline: boolean;
  onBack: () => void;
  localDraftError: string;
  notice: string;
  onDismissNotice: () => void;
  error: string;
  dirty: boolean;
  hamperName: string;
  draftItemCount: number;
  localDraftSaved: boolean;
  onResumeDraft: () => void;
  onCreate: () => void;
  sharedListReady: boolean;
  sharedHampers: HamperSharedSummary[];
  onOpenHamper: (hamperId: string) => void;
  onArchiveHamper: (hamper: HamperSharedSummary) => void;
};

function formatHamperDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Vừa cập nhật';
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export default function HamperLibraryView({
  employeeName,
  workspaceRestored,
  busy,
  isOffline,
  onBack,
  localDraftError,
  notice,
  onDismissNotice,
  error,
  dirty,
  hamperName,
  draftItemCount,
  localDraftSaved,
  onResumeDraft,
  onCreate,
  sharedListReady,
  sharedHampers,
  onOpenHamper,
  onArchiveHamper,
}: Props) {
  return (
    <>
      <header className="tet-hamper-builder__top">
        <MotionButton variant="control" type="button" className="tet-hamper-back" disabled={busy} onClick={onBack}>‹ <span>Không gian Tết</span></MotionButton>
        <div>
          <span className="tet-hamper-kicker">QUÀ TẾT · THƯ VIỆN BỘ QUÀ</span>
          <h1>Hamper tự chọn</h1>
          <p>Tạo bộ quà theo nhu cầu, lưu lại để tiếp tục sử dụng trên các thiết bị của cửa hàng.</p>
        </div>
        <span className="tet-hamper-employee">{employeeName}</span>
      </header>

      {!workspaceRestored && <div className="tet-hamper-toast" role="status">Bản nháp cũ chưa sẵn sàng để tiếp tục.</div>}
      {localDraftError && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">{localDraftError}</div>}
      {notice && <div className="tet-hamper-toast" role="status"><span>{notice}</span><MotionButton variant="control" type="button" className="tet-hamper-toast__dismiss" aria-label="Đóng thông báo" onClick={onDismissNotice}><Icon icon={X} size={16} /></MotionButton></div>}
      {error && <div className="tet-hamper-alert tet-hamper-alert--error" role="alert">{error}</div>}

      <MotionCascade as="div" className="tet-hamper-library" step="short">
        <section className="tet-hamper-library__intro">
          <div>
            <span className="tet-hamper-kicker">BẮT ĐẦU TỪ ĐÂU?</span>
            <h2>Những bộ quà đã lưu</h2>
            <p>Mở một bộ quà để xem và chỉnh sửa, hoặc bắt đầu một bộ quà mới.</p>
          </div>
          <MotionButton variant="brand" type="button" className="tet-hamper-library__create" disabled={busy || !workspaceRestored} onClick={onCreate}>
            <Icon icon={Plus} size={18} /> Tạo bộ quà
          </MotionButton>
        </section>

        {dirty && (
          <MotionButton variant="control" type="button" className="tet-hamper-draft-card" onClick={onResumeDraft}>
            <span className="tet-hamper-draft-card__eyebrow">BỘ QUÀ ĐANG LÀM</span>
            <strong>{hamperName.trim() || 'Bộ quà chưa đặt tên'}</strong>
            <span>{draftItemCount} sản phẩm{localDraftSaved ? ' · Lưu tự động trên thiết bị này' : ''}</span>
            <span className="tet-hamper-draft-card__action">Tiếp tục <Icon icon={ChevronRight} size={17} /></span>
          </MotionButton>
        )}

        <section className="tet-hamper-library__collection" aria-label="Bộ quà đã lưu">
          <header>
            <div><h2>Bộ quà đã lưu</h2><p>Những bộ quà đã lưu để xem lại hoặc tiếp tục chỉnh sửa.</p></div>
            <span>{sharedListReady ? `${sharedHampers.length} bộ` : ''}</span>
          </header>
          {sharedListReady && sharedHampers.length === 0 && !error && (
            <div className="tet-hamper-library__empty">
              <Icon icon={ShoppingBasket} size={30} />
              <h3>Chưa có bộ quà nào</h3>
              <p>Bắt đầu chọn sản phẩm để tạo bộ quà đầu tiên.</p>
              <MotionButton variant="brand" type="button" className="tet-hamper-library__empty-cta" disabled={busy || !workspaceRestored} onClick={onCreate}>Tạo bộ quà đầu tiên <Icon icon={ChevronRight} size={17} /></MotionButton>
            </div>
          )}
          {sharedListReady && sharedHampers.length > 0 && (
            <div className="tet-hamper-library__grid">
              {sharedHampers.map((hamper, index) => (
                <Surface as="article" variant="raised" interactive className="tet-hamper-library-card" key={hamper.id}>
                  <MotionButton
                    variant="control"
                    type="button"
                    disabled={busy || !workspaceRestored}
                    className="tet-hamper-library-card__open"
                    aria-label={`Mở bộ quà ${hamper.name}`}
                    onClick={() => onOpenHamper(hamper.id)}
                  >
                    <span className="tet-hamper-library-card__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="tet-hamper-library-card__body">
                      <strong>{hamper.name}</strong>
                      <small>{hamper.itemCount !== undefined ? hamper.itemCount + ' sản phẩm' : 'Mở để xem sản phẩm'} · {formatHamperDate(hamper.updated_at)}</small>
                    </span>
                    <Icon icon={ChevronRight} size={19} />
                  </MotionButton>
                  <MotionButton
                    variant="control"
                    type="button"
                    className="tet-hamper-library-card__archive"
                    disabled={busy || !workspaceRestored || isOffline}
                    aria-label={`Xóa bộ quà ${hamper.name}`}
                    title={isOffline ? 'Cần kết nối mạng để xóa bộ quà' : 'Xóa khỏi thư viện'}
                    onClick={() => onArchiveHamper(hamper)}
                  >
                    <Icon icon={Trash2} size={17} />
                  </MotionButton>
                </Surface>
              ))}
            </div>
          )}
        </section>
      </MotionCascade>
    </>
  );
}

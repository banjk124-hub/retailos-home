import { Camera, ChevronRight, Search, X } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton, MotionCascade, MotionSheet, useMotionSheetPresence } from '../../../shared/motion';
import BarcodeScanner from '../../scanner/components/BarcodeScanner';
import { isScannerSupportedDevice } from '../../scanner/integration';
import { useHamperWorkspace } from './useHamperWorkspace';
import { formatHamperMoney, formatHamperSnapshotDate } from './hamperPricing';
import { useModalFocus } from './useModalFocus';
import HamperSelectedProductsPanel from './HamperSelectedProductsPanel';
import HamperProductDetailSheet from './HamperProductDetailSheet';
import HamperLibraryView from './HamperLibraryView';
import HamperArchiveConfirmation from './HamperArchiveConfirmation';
import HamperProductResults from './HamperProductResults';
import './hamperBuilder.css';

type Props = {
  isOffline: boolean;
  isPageActive?: boolean;
  employeeName: string;
  onBack: () => void;
};


export default function HamperBuilder({ isOffline, isPageActive = true, employeeName, onBack }: Props) {
  const {
    catalogMeta,
    sharedHampers,
    sharedListReady,
    workspaceView,
    setWorkspaceView,
    detailProduct,
    setDetailProduct,
    selectedHamper,
    hamperName,
    setHamperName,
    draftItems,
    query,
    setQuery,
    scannerOpen,
    setScannerOpen,
    cartOpen,
    setCartOpen,
    dirty,
    busy,
    notice,
    setNotice,
    error,
    conflict,
    workspaceRestored,
    localDraftError,
    localDraftSaved,
    accountSwitchBlocked,
    retryPendingAccountSwitch,
    showSwitchPrompt,
    setShowSwitchPrompt,
    setPendingHamperId,
    pendingArchiveHamper,
    requestArchiveHamper,
    cancelArchiveHamper,
    confirmArchiveHamper,
    pricedLines,
    total,
    changedPriceCount,
    hasUnresolvedLine,
    hasStockIssue,
    hasDuplicateGoldcodeLines,
    canSave,
    searchResults,
    handleBack,
    requestNewHamper,
    requestOpenHamper,
    addProduct,
    changeQuantity,
    removeProduct,
    reloadLatestVersion,
    keepDraftOnLatestRevision,
    handleSave,
    discardAndSwitchHamper,
    markDraftDirty,
  } = useHamperWorkspace({ isOffline, isPageActive });
  const cartMotion = useMotionSheetPresence(cartOpen, () => setCartOpen(false));
  const cartDialogRef = useModalFocus<HTMLElement>(cartMotion.isPresent, cartMotion.requestClose);
  const switchDialogRef = useModalFocus<HTMLElement>(showSwitchPrompt, () => {
    setShowSwitchPrompt(false);
    setPendingHamperId(null);
  });

  if (accountSwitchBlocked) {
    return (
      <section className="tet-hamper-builder" aria-label="Bảo vệ bản nháp khi chuyển tài khoản">
        <div className="tet-hamper-library__empty" role="alert">
          <strong>Chưa thể chuyển tài khoản an toàn</strong>
          <p>{localDraftError || 'Bản nháp của tài khoản trước chưa được lưu thành công.'}</p>
          <p>Bản nháp hiện chỉ còn trong phiên này. Giữ trang mở và thử lưu lại; không tải lại trang trước khi hoàn tất.</p>
          <MotionButton variant="control" type="button" disabled={busy} onClick={() => void retryPendingAccountSwitch()}>
            {busy ? 'Đang lưu bản nháp…' : 'Thử lưu bản nháp và tiếp tục'}
          </MotionButton>
        </div>
      </section>
    );
  }

  return (
    <section className="tet-hamper-builder" aria-label="Hamper tự chọn">
      {scannerOpen && (
        <BarcodeScanner
          mode="single"
          onDetected={(value) => { setQuery(value); setScannerOpen(false); }}
          onClose={() => setScannerOpen(false)}
        />
      )}

      {workspaceView === 'library' ? (
        <MotionCascade as="div" step="medium" className="tet-hamper-view-enter">
        <HamperLibraryView
          employeeName={employeeName}
          workspaceRestored={workspaceRestored}
          busy={busy}
          isOffline={isOffline}
          onBack={onBack}
          localDraftError={localDraftError}
          notice={notice}
          onDismissNotice={() => setNotice('')}
          error={error}
          dirty={dirty}
          hamperName={hamperName}
          draftItemCount={draftItems.length}
          localDraftSaved={localDraftSaved}
          onResumeDraft={() => setWorkspaceView('builder')}
          onCreate={requestNewHamper}
          sharedListReady={sharedListReady}
          sharedHampers={sharedHampers}
          onOpenHamper={requestOpenHamper}
          onArchiveHamper={requestArchiveHamper}
        />
        </MotionCascade>
      ) : (
        <MotionCascade as="div" step="medium" className="tet-hamper-view-enter">
        <>
          <header className="tet-hamper-builder__top">
            <MotionButton variant="control" type="button" className="tet-hamper-back" disabled={busy} onClick={handleBack}>‹ <span>Danh sách bộ quà</span></MotionButton>
            <div>
              <span className="tet-hamper-kicker">QUÀ TẾT · TỰ CHỌN</span>
              <h1>{selectedHamper ? 'Chỉnh sửa bộ quà' : 'Tạo bộ quà mới'}</h1>
              <p>Tìm sản phẩm phù hợp và ghép thành bộ quà.</p>
            </div>
            <span className="tet-hamper-employee">{employeeName}</span>
          </header>

          {!workspaceRestored && <div className="tet-hamper-toast" role="status">Bản nháp cũ chưa sẵn sàng để tiếp tục.</div>}
          {localDraftError && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">{localDraftError}</div>}
          {notice && <div className="tet-hamper-toast" role="status"><span>{notice}</span><MotionButton variant="control" type="button" className="tet-hamper-toast__dismiss" aria-label="Đóng thông báo" onClick={() => setNotice('')}><Icon icon={X} size={16} /></MotionButton></div>}

          <MotionCascade as="div" className="tet-hamper-builder__layout" step="short">
            <div className="tet-hamper-builder__main">
              <section className="tet-hamper-search" aria-label="Tìm và chọn sản phẩm">
                <div className="tet-hamper-search__heading">
                  <div>
                    <span className="tet-hamper-kicker">KHÁM PHÁ SẢN PHẨM</span>
                    <h2>Thêm sản phẩm vào bộ quà</h2>
                    <p>Tìm theo tên, mã hàng hoặc quét mã vạch.</p>
                  </div>
                  {isScannerSupportedDevice() && (
                    <MotionButton variant="control" type="button" className="tet-hamper-scan" disabled={busy || !workspaceRestored || !catalogMeta} onClick={() => setScannerOpen(true)}>
                      <Icon icon={Camera} size={18} /> Quét mã
                    </MotionButton>
                  )}
                </div>
                <div className="tet-hamper-search__field">
                  <Icon icon={Search} size={19} />
                  <input
                    disabled={busy || !workspaceRestored || !catalogMeta}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Tên sản phẩm, mã hàng hoặc mã vạch…"
                    aria-label="Tìm sản phẩm theo tên hoặc mã"
                  />
                  {query && <MotionButton variant="control" type="button" className="tet-hamper-search__clear" aria-label="Xóa nội dung tìm kiếm" onClick={() => setQuery('')}><Icon icon={X} size={16} /></MotionButton>}
                </div>
                {catalogMeta && (
                  <div className="tet-hamper-snapshot">
                    Giá và tồn đang dùng danh mục ngày {formatHamperSnapshotDate(catalogMeta.snapshotDate)}.
                  </div>
                )}

                <HamperProductResults
                  query={query}
                  products={searchResults}
                  catalogReady={Boolean(catalogMeta)}
                  busy={busy}
                  workspaceRestored={workspaceRestored}
                  onOpenProduct={setDetailProduct}
                  onAddProduct={addProduct}
                />
              </section>
            </div>
            <aside className="tet-hamper-builder__aside"><HamperSelectedProductsPanel
              draftItems={draftItems}
              pricedLines={pricedLines}
              hamperName={hamperName}
              setHamperName={setHamperName}
              markDraftDirty={markDraftDirty}
              busy={busy}
              workspaceRestored={workspaceRestored}
              onChangeQuantity={changeQuantity}
              onRemove={removeProduct}
              total={total}
              hasUnresolvedLine={hasUnresolvedLine}
              changedPriceCount={changedPriceCount}
              hasStockIssue={hasStockIssue}
              hasDuplicateGoldcodeLines={hasDuplicateGoldcodeLines}
              error={error}
              conflict={conflict}
              selectedHamper={Boolean(selectedHamper)}
              onReloadLatest={() => void reloadLatestVersion()}
              onKeepDraft={() => void keepDraftOnLatestRevision()}
              canSave={canSave}
              onSave={() => void handleSave()}
              isOffline={isOffline}
            /></aside>
          </MotionCascade>

          <div className="tet-hamper-mobile-bar">
            <span><small>TỔNG BỘ QUÀ</small><strong>{hasUnresolvedLine ? 'Chưa xác định' : formatHamperMoney(total)}</strong></span>
            <MotionButton variant="brand" type="button" className="tet-hamper-mobile-bar__open" onClick={() => setCartOpen(true)}>Sản phẩm đã chọn ({draftItems.length}) <Icon icon={ChevronRight} size={17} /></MotionButton>
          </div>

          {cartMotion.isPresent && (
            <div className="tet-hamper-sheet-layer motion-backdrop" data-motion-cascade-ignore data-motion-preset="sheet-backdrop" data-motion-state={cartMotion.isExiting ? 'exit' : 'enter'} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) cartMotion.requestClose(); }}>
              <MotionSheet ref={cartDialogRef} className="tet-hamper-sheet" exiting={cartMotion.isExiting} onAnimationEnd={cartMotion.onAnimationEnd} role="dialog" aria-modal="true" aria-label="Sản phẩm đã chọn" tabIndex={-1}>
                <MotionButton variant="control" type="button" className="tet-hamper-sheet__close" aria-label="Đóng danh sách sản phẩm" onClick={cartMotion.requestClose}><Icon icon={X} size={20} /></MotionButton>
                <HamperSelectedProductsPanel
                  draftItems={draftItems}
                  pricedLines={pricedLines}
                  hamperName={hamperName}
                  setHamperName={setHamperName}
                  markDraftDirty={markDraftDirty}
                  busy={busy}
                  workspaceRestored={workspaceRestored}
                  onChangeQuantity={changeQuantity}
                  onRemove={removeProduct}
                  total={total}
                  hasUnresolvedLine={hasUnresolvedLine}
                  changedPriceCount={changedPriceCount}
                  hasStockIssue={hasStockIssue}
                  hasDuplicateGoldcodeLines={hasDuplicateGoldcodeLines}
                  error={error}
                  conflict={conflict}
                  selectedHamper={Boolean(selectedHamper)}
                  onReloadLatest={() => void reloadLatestVersion()}
                  onKeepDraft={() => void keepDraftOnLatestRevision()}
                  canSave={canSave}
                  onSave={() => void handleSave()}
                  isOffline={isOffline}
                />
              </MotionSheet>
            </div>
          )}

          <HamperProductDetailSheet
            product={detailProduct}
            busy={busy}
            workspaceRestored={workspaceRestored}
            onClose={() => setDetailProduct(null)}
            onAdd={addProduct}
          />
        </>
        </MotionCascade>
      )}

      <HamperArchiveConfirmation
        hamper={pendingArchiveHamper}
        busy={busy}
        isOffline={isOffline}
        onCancel={cancelArchiveHamper}
        onConfirm={() => void confirmArchiveHamper()}
      />

      {showSwitchPrompt && (
        <div className="tet-hamper-exit-layer">
          <section ref={switchDialogRef} className="surface surface--floating tet-hamper-exit-dialog" role="dialog" aria-modal="true" aria-labelledby="tet-hamper-switch-title" tabIndex={-1}>
            <strong id="tet-hamper-switch-title">Bản nháp chưa lưu</strong>
            <p>Chuyển sang bộ quà khác sẽ xóa bản nháp hiện tại trên thiết bị. Bạn có muốn tiếp tục?</p>
            <MotionButton variant="control" type="button" onClick={() => { setShowSwitchPrompt(false); setPendingHamperId(null); }}>Ở lại với bản nháp</MotionButton>
            <MotionButton variant="control" type="button" onClick={discardAndSwitchHamper}>Bỏ bản nháp và chuyển</MotionButton>
          </section>
        </div>
      )}
    </section>
  );
}

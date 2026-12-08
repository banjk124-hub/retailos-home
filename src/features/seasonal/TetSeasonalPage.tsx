import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowLeft, CheckCircle2, Database, Gift, House } from 'lucide-react';
import type { JourneyPageProps } from '../../platform/journey/journeyPageRegistry';
import { useJourneyController } from '../../platform/journey/JourneyControllerProvider';
import { useShellNavigationRegistration } from '../../platform/shell/shellNavigationContext';
import {
  getCachedSnapshotDatasets,
  MODULE_SNAPSHOTS_UPDATED_EVENT,
  SNAPSHOT_DATASET_IDS,
} from '../data/moduleDataService';
import type { CachedSnapshotDataset } from '../../shared/contracts/moduleSnapshot';
import './seasonalPageBase.css';
import './tetSeasonalPage.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Trang chủ', icon: House },
  { id: 'tet', label: 'Tết', icon: Gift },
];

const DATASET_LABELS = [
  { id: 'ton-gia', label: 'Tồn giá', description: 'Danh mục, barcode, tồn và giá bán' },
  { id: 'thay-doi-gia', label: 'Thay đổi giá', description: 'Lịch sử và tín hiệu thay đổi giá' },
  { id: 'thung-lo', label: 'Thùng / lô', description: 'Quy cách và thông tin đóng gói' },
  { id: 'date', label: 'DATE', description: 'Hạn dùng và dữ liệu ngày' },
  { id: 'in-gia', label: 'In giá', description: 'Dữ liệu phục vụ nghiệp vụ in giá' },
] as const;

type SnapshotViewState = {
  status: 'loading' | 'missing' | 'partial' | 'ready' | 'error';
  datasets: CachedSnapshotDataset[];
  releaseId: string | null;
  snapshotDate: string | null;
};

const INITIAL_STATE: SnapshotViewState = {
  status: 'loading',
  datasets: [],
  releaseId: null,
  snapshotDate: null,
};

function formatSnapshotDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export default function TetSeasonalPage({}: JourneyPageProps) {
  const journey = useJourneyController();
  const [snapshotState, setSnapshotState] = useState<SnapshotViewState>(INITIAL_STATE);
  const returnHome = useCallback(() => {
    void journey.dispatch({ kind: 'popToHome' });
  }, [journey]);
  const handleShellSelect = useCallback((id: string) => {
    if (id === 'home') returnHome();
  }, [returnHome]);
  const navigationConfig = useMemo(() => ({
    items: NAV_ITEMS,
    activeId: 'tet',
    onSelect: handleShellSelect,
    label: 'Điều hướng không gian Tết',
  }), [handleShellSelect]);

  useShellNavigationRegistration('seasonal-tet', navigationConfig);

  useEffect(() => {
    let active = true;
    let readSequence = 0;
    const refreshFromLocalCache = async () => {
      const sequence = ++readSequence;
      try {
        const datasets = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
        if (!active || sequence !== readSequence) return;
        const firstDataset = datasets[0];
        const releaseIds = new Set(datasets.map((dataset) => dataset.releaseId));
        const complete = datasets.length === SNAPSHOT_DATASET_IDS.length && !!firstDataset && releaseIds.size === 1;
        setSnapshotState({
          status: complete ? 'ready' : datasets.length > 0 ? 'partial' : 'missing',
          datasets,
          releaseId: complete && firstDataset ? firstDataset.releaseId : null,
          snapshotDate: complete && firstDataset ? firstDataset.snapshotDate : null,
        });
      } catch {
        if (active && sequence === readSequence) {
          setSnapshotState({ status: 'error', datasets: [], releaseId: null, snapshotDate: null });
        }
      }
    };

    const handleCacheUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ updatedDatasetIds?: string[] }>).detail;
      if (!detail?.updatedDatasetIds?.some((id) => SNAPSHOT_DATASET_IDS.includes(id as typeof SNAPSHOT_DATASET_IDS[number]))) return;
      void refreshFromLocalCache();
    };

    void refreshFromLocalCache();
    window.addEventListener(MODULE_SNAPSHOTS_UPDATED_EVENT, handleCacheUpdated);
    return () => {
      active = false;
      window.removeEventListener(MODULE_SNAPSHOTS_UPDATED_EVENT, handleCacheUpdated);
    };
  }, []);

  const statusLabel = {
    loading: 'Đang đọc cache local',
    missing: 'Chưa có snapshot trên thiết bị',
    partial: 'Snapshot chưa đầy đủ',
    ready: 'Dữ liệu đã sẵn sàng',
    error: 'Không đọc được Local Cache',
  }[snapshotState.status];

  const statusMessage = {
    loading: 'Đang kiểm tra dữ liệu đã lưu trên thiết bị.',
    missing: 'Khi ETL publish dữ liệu, RetailOS sẽ tự tiếp nhận và lưu vào cache. Nhân viên không cần thao tác đồng bộ.',
    partial: 'Bộ snapshot chưa đầy đủ. RetailOS chỉ công bố release khi đủ cả năm dataset; dữ liệu hợp lệ hiện có vẫn được giữ.',
    ready: 'Năm dataset đã nằm trong Shared Local Cache và sẵn sàng cho các nghiệp vụ Tết.',
    error: 'Không thể đọc cache tại thời điểm này. Dữ liệu snapshot cũ không bị xóa bởi lỗi đọc.',
  }[snapshotState.status];

  return (
    <main className="app-shell has-shell-navigation seasonal-page seasonal-page--tet">
      <div className="seasonal-page__content">
        <header className="seasonal-page__topbar">
          <span className="seasonal-page__brand">RETAILOS <i /> SEASONAL</span>
          <button type="button" className="seasonal-page__back" onClick={returnHome}>
            <ArrowLeft size={16} /> Về Home
          </button>
        </header>
        <section className="seasonal-hero seasonal-hero--tet" aria-labelledby="tet-page-title">
          <div className="seasonal-hero__art seasonal-hero__art--tet" aria-hidden="true">
            <span className="seasonal-hero__sun" />
            <span className="seasonal-hero__ring seasonal-hero__ring--one" />
            <span className="seasonal-hero__ring seasonal-hero__ring--two" />
            <Gift size={46} strokeWidth={1.2} />
          </div>
          <div className="seasonal-hero__copy">
            <span className="seasonal-hero__eyebrow">LUNAR NEW YEAR · SEASONAL WORKSPACE</span>
            <h1 id="tet-page-title">Không gian Tết</h1>
            <p>Dữ liệu vận hành được chuẩn bị nền; các nghiệp vụ Tết khai thác trực tiếp từ cache trên thiết bị.</p>
          </div>
        </section>

        <section className="tet-data-panel" aria-label="Trạng thái dữ liệu Tết" aria-live="polite">
          <div className="tet-data-panel__heading">
            <div>
              <span className="tet-data-panel__eyebrow">SHARED LOCAL CACHE</span>
              <h2>Dữ liệu vận hành</h2>
              <p>{statusMessage}</p>
            </div>
            <div className={'tet-data-panel__status is-' + snapshotState.status}>
              {snapshotState.status === 'ready' ? <CheckCircle2 size={15} /> : <Database size={15} />}
              <span>{statusLabel}</span>
            </div>
          </div>

          <div className="tet-data-grid">
            {DATASET_LABELS.map((definition, index) => {
              const dataset = snapshotState.datasets.find((item) => item.datasetId === definition.id);
              const rowCount = dataset ? Math.max(0, dataset.data.length - 1) : null;
              return (
                <article className="tet-data-card" key={definition.id} style={{ '--reveal-order': index } as CSSProperties}>
                  <div className="tet-data-card__topline">
                    <span>{definition.label}</span>
                    <i className={dataset ? 'is-ready' : ''} />
                  </div>
                  <strong>{rowCount === null ? '—' : rowCount.toLocaleString('vi-VN')}</strong>
                  <span className="tet-data-card__unit">bản ghi</span>
                  <p>{definition.description}</p>
                </article>
              );
            })}
          </div>

          {snapshotState.status === 'ready' && (
            <footer className="tet-data-panel__footer">
              <span>Snapshot ngày {formatSnapshotDate(snapshotState.snapshotDate)}</span>
              <span>Release {snapshotState.releaseId}</span>
            </footer>
          )}
        </section>
      </div>
    </main>
  );
}
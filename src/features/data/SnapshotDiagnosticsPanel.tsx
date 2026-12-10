import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getCachedSnapshotDatasets,
  clearSharedSnapshotCache,
  getAllSnapshotTransferRecords,
  MODULE_SNAPSHOTS_UPDATED_EVENT,
  SNAPSHOT_DATASET_IDS,
  runSnapshotDp02IntegritySuite,
  type SnapshotDp02IntegrityReport,
  type SnapshotTransferRecord,
} from './moduleDataService';

type DiagnosticEvent = { at: string; stage: string; detail?: string };
type CacheRow = { datasetId: string; releaseId: string; snapshotDate: string; cachedAt: string; rows: number; columns: number };

const STORAGE_KEY = 'retailos:dev-snapshot-diagnostics:v1';
const FAULT_INJECTION_KEY = 'retailos:dev-snapshot-fault:v1';
const LABELS: Record<string, string> = {
  'ton-gia': 'Tồn giá',
  'thay-doi-gia': 'Thay đổi giá',
  'thung-lo': 'Thùng, lô',
  date: 'Date',
  'in-gia': 'In giá',
};

function readEvents(): DiagnosticEvent[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.slice(-80) as DiagnosticEvent[] : [];
  } catch { return []; }
}

function statusLabel(status: SnapshotTransferRecord['status']): string {
  return ({ pending: 'Chờ tải', downloading: 'Đang tải', downloaded: 'Đã tải', verified: 'Đã xác thực', committed: 'Đã commit', failed: 'Thất bại' })[status];
}

export default function SnapshotDiagnosticsPanel() {
  const dataApi = import.meta.env.VITE_DATA_API_BASE_URL || 'https://retailos-data-dev.go-retailos.workers.dev';
  const enabled = (import.meta.env.DEV || dataApi.includes('retailos-data-dev')) &&
    new URLSearchParams(window.location.search).get('dataDiagnostics') === '1';
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<DiagnosticEvent[]>(readEvents);
  const [cache, setCache] = useState<CacheRow[]>([]);
  const [journal, setJournal] = useState<SnapshotTransferRecord[]>([]);
  const [checking, setChecking] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheInspectedAt, setCacheInspectedAt] = useState('');
  const inspectSequence = useRef(0);
  const [error, setError] = useState('');
  const [corsChecking, setCorsChecking] = useState(false);
  const [faultDataset, setFaultDataset] = useState<string>(SNAPSHOT_DATASET_IDS[0]);
  const [faultQueued, setFaultQueued] = useState('');
  const [resumeRequested, setResumeRequested] = useState(false);
  const [runningIntegrity, setRunningIntegrity] = useState(false);
  const [integrityReport, setIntegrityReport] = useState<SnapshotDp02IntegrityReport | null>(null);

  const testCorsPreflight = useCallback(async () => {
    setCorsChecking(true);
    const at = new Date().toISOString();
    try {
      const response = await fetch(new URL('/v1/health', dataApi), {
        method: 'GET',
        cache: 'no-store',
        headers: { Authorization: 'Bearer retailos-cors-preflight-probe', Accept: 'application/json' },
      });
      const body = await response.text();
      const detail = 'HTTP ' + response.status + ' · ' + body.slice(0, 300);
      const next = [...readEvents(), { at, stage: 'cors-preflight-test', detail }].slice(-80);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Network/CORS request failed';
      const next = [...readEvents(), { at, stage: 'cors-preflight-test-failed', detail }].slice(-80);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
    } finally { setCorsChecking(false); }
  }, [dataApi]);

  const inspectCache = useCallback(async () => {
    const sequence = ++inspectSequence.current;
    setChecking(true);
    setError('');
    try {
      const records = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      const rows = records.map((record) => ({
        datasetId: record.datasetId,
        releaseId: record.releaseId,
        snapshotDate: record.snapshotDate,
        cachedAt: record.cachedAt,
        rows: Array.isArray(record.data) ? Math.max(0, record.data.length - 1) : -1,
        columns: Array.isArray(record.data) && Array.isArray(record.data[0]) ? record.data[0].length : 0,
      }));
      const transfers = await getAllSnapshotTransferRecords();
      if (sequence !== inspectSequence.current) return;
      setCache(rows);
      setJournal(transfers);
      setCacheInspectedAt(new Date().toISOString());
    } catch (cause) {
      if (sequence === inspectSequence.current) {
        setError(cause instanceof Error ? cause.message : 'Không đọc được IndexedDB.');
      }
    } finally {
      if (sequence === inspectSequence.current) setChecking(false);
    }
  }, []);

  const resetSnapshotCache = async () => {
    if (!enabled || clearingCache) return;
    const confirmed = window.confirm(
      'Xóa Shared Snapshot Cache trên thiết bị này?\n\n' +
      '- Xóa 5 active datasets và toàn bộ Transfer Journal của chúng.\n' +
      '- Không xóa Feature Cache, legacy module cache hoặc dữ liệu nghiệp vụ khác.\n\n' +
      'Sau khi xóa, thiết bị sẽ cần tải lại Snapshot khi runtime nhận release.'
    );
    if (!confirmed) return;

    setClearingCache(true);
    setError('');
    try {
      await clearSharedSnapshotCache();
      const next = [...readEvents(), {
        at: new Date().toISOString(),
        stage: 'shared-snapshot-cache-reset',
        detail: 'Cleared 5 active dataset keys and their transfer journals on this device.',
      }].slice(-80);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
      await inspectCache();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể xóa Shared Snapshot Cache.';
      setError(message);
      const next = [...readEvents(), {
        at: new Date().toISOString(),
        stage: 'shared-snapshot-cache-reset-failed',
        detail: message,
      }].slice(-80);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
    } finally {
      setClearingCache(false);
    }
  };

  const runIntegritySuite = async () => {
    if (!enabled || runningIntegrity) return;
    setRunningIntegrity(true);
    setIntegrityReport(null);
    setError('');
    try {
      const report = await runSnapshotDp02IntegritySuite();
      setIntegrityReport(report);
      const next = [...readEvents(), {
        at: report.finishedAt,
        stage: report.passed ? 'dp02-integrity-suite-passed' : 'dp02-integrity-suite-failed',
        detail: report.checks.map((item) => (item.passed ? 'PASS ' : 'FAIL ') + item.name).join(' · '),
      }].slice(-80);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
      await inspectCache();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'DP-02 self-test failed.');
    } finally {
      setRunningIntegrity(false);
    }
  };

  const queueFault = (mode: 'http-503-once' | 'checksum-corrupt-once' | 'pause-before-download-once' | 'pause-after-checkpoint-once' | 'delay-10s-once') => {
    if (!enabled || !dataApi.includes('retailos-data-dev') && !import.meta.env.DEV) return;
    localStorage.setItem(FAULT_INJECTION_KEY, JSON.stringify({ mode, datasetId: faultDataset }));
    const labels: Record<string, string> = { 'http-503-once': 'HTTP 503 giả lập', 'checksum-corrupt-once': 'Checksum sai giả lập', 'pause-before-download-once': 'Tạm dừng trước GET', 'pause-after-checkpoint-once': 'Tạm dừng sau checkpoint', 'delay-10s-once': 'Delay 10 giây' };
    setFaultQueued(labels[mode] + ' · ' + LABELS[faultDataset]);
    const next = [...readEvents(), { at: new Date().toISOString(), stage: 'fault-injection-queued', detail: mode + ' · ' + faultDataset }].slice(-80);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setEvents(next);
  };

  const resumePausedDataset = () => {
    setResumeRequested(true);
    window.dispatchEvent(new Event('retailos:dev-snapshot-resume'));
    window.setTimeout(() => setResumeRequested(false), 500);
  };

  const clearFault = () => {
    localStorage.removeItem(FAULT_INJECTION_KEY);
    setFaultQueued('');
  };

  useEffect(() => {
    if (!enabled) return;
    const refreshEvents = () => setEvents(readEvents());
    const refreshCache = () => { void inspectCache(); };
    window.addEventListener('retailos:dev-snapshot-diagnostic', refreshEvents);
    window.addEventListener(MODULE_SNAPSHOTS_UPDATED_EVENT, refreshCache);
    void inspectCache();
    return () => {
      window.removeEventListener('retailos:dev-snapshot-diagnostic', refreshEvents);
      window.removeEventListener(MODULE_SNAPSHOTS_UPDATED_EVENT, refreshCache);
    };
  }, [enabled, inspectCache]);

  if (!enabled) return null;

  const latestRelease = cache.length > 0 && cache.every((row) => row.releaseId === cache[0].releaseId)
    ? cache[0].releaseId : 'Chưa đồng nhất / chưa đủ dữ liệu';

  return <div style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 20000, fontFamily: 'ui-monospace, monospace', fontSize: 13, color: '#f8fafc' }}>
    <button type="button" onClick={() => { setOpen((value) => !value); void inspectCache(); }}
      style={{ border: '1px solid #64748b', borderRadius: 10, padding: '9px 12px', background: '#111827', color: '#f8fafc', cursor: 'pointer' }}>
      DEV · Snapshot diagnostics
    </button>
    {open && <section style={{ marginTop: 8, width: 'min(1100px, calc(100vw - 32px))', maxHeight: '88vh', overflow: 'auto', padding: 20, border: '1px solid #64748b', borderRadius: 12, background: '#0f172a', boxShadow: '0 12px 40px #0008' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <strong>Snapshot runtime · DEV QA</strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => void testCorsPreflight()} disabled={corsChecking} style={{ padding: '5px 8px' }}>{corsChecking ? 'Đang kiểm tra…' : 'Kiểm tra CORS'}</button>
          <button type="button" onClick={() => void inspectCache()} disabled={checking} style={{ padding: '5px 8px' }}>{checking ? 'Đang đọc…' : 'Làm mới trạng thái'}</button>
          <button type="button" onClick={() => void resetSnapshotCache()} disabled={clearingCache || checking} style={{ padding: '5px 8px', border: '1px solid #f87171', color: '#991b1b', background: '#fee2e2' }}>{clearingCache ? 'Đang xóa…' : 'Reset Snapshot Cache'}</button>
        </div>
      </header>
      <p style={{ overflowWrap: 'anywhere' }}>Release trong Shared Cache: <strong>{latestRelease}</strong></p>
      <p>Đã đọc {cache.length}/5 datasets từ IndexedDB. Lần đọc gần nhất: {cacheInspectedAt ? new Date(cacheInspectedAt).toLocaleTimeString() : '—'}</p>
      {error && <p style={{ color: '#fca5a5' }}>Lỗi đọc cache: {error}</p>}
      <p style={{ color: '#cbd5e1' }}>Mỗi dataset có một active key cố định (dataset:ID). Release mới ghi đè record tại key đó; bảng dưới đây hiển thị release thực tế đang nằm trong từng key, không phải lịch sử release.</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead><tr><th>Dataset</th><th>Active key</th><th>Dòng</th><th>Cột</th><th>Release ID</th><th>Cached at</th></tr></thead>
          <tbody>{SNAPSHOT_DATASET_IDS.map((id) => {
            const row = cache.find((item) => item.datasetId === id);
            return <tr key={id} style={{ borderTop: '1px solid #334155' }}>
              <td style={{ padding: '6px 4px' }}>{LABELS[id]}</td>
              <td>dataset:{id}</td>
              <td>{row?.rows ?? '—'}</td><td>{row?.columns ?? '—'}</td>
              <td style={{ overflowWrap: 'anywhere' }}>{row?.releaseId ?? 'Thiếu'}</td>
              <td>{row ? new Date(row.cachedAt).toLocaleTimeString() : '—'}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <h4>Transfer Journal · per dataset</h4>
      {journal.length === 0 ? <p>Chưa có checkpoint cho release hiện tại trong cache.</p> : <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead><tr><th>Dataset</th><th>Trạng thái</th><th>Lần tải</th><th>Bytes</th><th>Lỗi</th></tr></thead>
        <tbody>{journal.map((record) => <tr key={record.moduleId} style={{ borderTop: '1px solid #334155' }}>
          <td style={{ padding: '6px 4px' }}>{LABELS[record.datasetId] || record.datasetId}</td>
          <td>{statusLabel(record.status)}</td><td>{record.attempts}</td>
          <td>{record.bytes?.byteLength ?? '—'}</td>
          <td style={{ maxWidth: 170, overflowWrap: 'anywhere', color: record.lastError ? '#fca5a5' : '#cbd5e1' }}>{record.lastError || '—'}</td>
        </tr>)}</tbody>
      </table>}
      <h4>DP-02 Test Lab · chạy độc lập, không cần Cloud/Apps Script</h4>
      <p>Dữ liệu QA dùng namespace riêng trong cùng IndexedDB store. Test không ghi đè 5 active dataset, không xóa Feature Cache và tự dọn dữ liệu sau khi chạy.</p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" onClick={() => void runIntegritySuite()} disabled={runningIntegrity} style={{ padding: '8px 12px', border: '1px solid #4ade80', background: '#14532d', color: '#f0fdf4' }}>
          {runningIntegrity ? 'Đang chạy kiểm chứng…' : 'Chạy DP-02 Integrity Test'}
        </button>
        {integrityReport && <strong style={{ color: integrityReport.passed ? '#86efac' : '#fca5a5' }}>
          {integrityReport.passed ? 'PASS' : 'FAIL'} · {integrityReport.checks.filter((item) => item.passed).length}/{integrityReport.checks.length} checks
        </strong>}
      </div>
      {integrityReport && <div style={{ marginTop: 8, border: '1px solid #334155', borderRadius: 8, padding: 10 }}>
        <div>Run: {integrityReport.runId}</div>
        {integrityReport.checks.map((item) => <div key={item.name} style={{ borderTop: '1px solid #334155', padding: '6px 0' }}>
          <strong style={{ color: item.passed ? '#86efac' : '#fca5a5' }}>{item.passed ? 'PASS' : 'FAIL'}</strong> · {item.name}
          <div style={{ color: '#cbd5e1', overflowWrap: 'anywhere' }}>{item.detail}</div>
        </div>)}
      </div>}
      <h4>Fault Injection · DEV only</h4>
      <p>Chọn dataset. Mỗi fault được tiêu thụ một lần khi runtime xử lý đúng dataset. Pause giữ request tại ranh giới trước GET cho đến khi bấm Resume; đóng/reload app sẽ hủy phiên test như runtime thật.</p>
      <select value={faultDataset} onChange={(event) => setFaultDataset(event.target.value)} style={{ padding: 6, marginRight: 6 }}>
        {SNAPSHOT_DATASET_IDS.map((id) => <option key={id} value={id}>{LABELS[id]}</option>)}
      </select>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        <button type="button" onClick={() => queueFault('http-503-once')} style={{ padding: '6px 8px' }}>Ép HTTP 503 (1 lần)</button>
        <button type="button" onClick={() => queueFault('checksum-corrupt-once')} style={{ padding: '6px 8px' }}>Ép sai checksum (1 lần)</button>
        <button type="button" onClick={() => queueFault('pause-before-download-once')} style={{ padding: '6px 8px' }}>Pause trước GET</button>
        <button type="button" onClick={() => queueFault('pause-after-checkpoint-once')} style={{ padding: '6px 8px' }}>Pause sau checkpoint</button>
        <button type="button" onClick={() => queueFault('delay-10s-once')} style={{ padding: '6px 8px' }}>Delay 10 giây</button>
        <button type="button" onClick={resumePausedDataset} style={{ padding: '6px 8px', border: '1px solid #4ade80' }}>{resumeRequested ? 'Đã gửi Resume' : 'Resume dataset đang pause'}</button>
        <button type="button" onClick={clearFault} style={{ padding: '6px 8px' }}>Hủy lỗi chờ</button>
      </div>
      {faultQueued && <p style={{ color: '#fbbf24' }}>Đang chờ: {faultQueued}</p>}
      <p style={{ color: '#cbd5e1' }}>Ngắt mạng/đóng app được thực hiện từ trình duyệt hoặc thiết bị để kiểm tra phục hồi thực tế.</p>
      <h4>Runtime events</h4>
      <div style={{ maxHeight: 'min(360px, 38vh)', overflow: 'auto' }}>
        {events.length === 0 ? <p>Chưa có sự kiện. Hãy đăng nhập và chờ app kết nối.</p> : events.slice().reverse().map((event, index) =>
          <div key={index} style={{ borderTop: '1px solid #334155', padding: '5px 0' }}>
            <span style={{ color: '#94a3b8' }}>{new Date(event.at).toLocaleTimeString()}</span> · <strong>{event.stage}</strong>
            {event.detail && <div style={{ overflowWrap: 'anywhere', color: '#cbd5e1' }}>{event.detail}</div>}
          </div>)}
      </div>
      <button type="button" onClick={() => { localStorage.removeItem(STORAGE_KEY); setEvents([]); }} style={{ marginTop: 8 }}>Xóa log chẩn đoán</button>
    </section>}
  </div>;
}

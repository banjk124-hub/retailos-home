import { useCallback, useEffect, useState } from 'react';
import { getCachedSnapshotDatasets, SNAPSHOT_DATASET_IDS } from './moduleDataService';

type DiagnosticEvent = { at: string; stage: string; detail?: string };
type CacheRow = { datasetId: string; releaseId: string; snapshotDate: string; cachedAt: string; rows: number; columns: number };

const STORAGE_KEY = 'retailos:dev-snapshot-diagnostics:v1';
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
    return Array.isArray(value) ? value.slice(-40) as DiagnosticEvent[] : [];
  } catch { return []; }
}

export default function SnapshotDiagnosticsPanel() {
  const dataApi = import.meta.env.VITE_DATA_API_BASE_URL || 'https://retailos-data-dev.go-retailos.workers.dev';
  const enabled = (import.meta.env.DEV || dataApi.includes('retailos-data-dev')) &&
    new URLSearchParams(window.location.search).get('dataDiagnostics') === '1';
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<DiagnosticEvent[]>(readEvents);
  const [cache, setCache] = useState<CacheRow[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [corsChecking, setCorsChecking] = useState(false);

  const testCorsPreflight = useCallback(async () => {
    setCorsChecking(true);
    const at = new Date().toISOString();
    try {
      // Authorization forces the browser to perform an OPTIONS preflight before this GET.
      // The health route ignores the dummy token; this test isolates browser CORS handling.
      const response = await fetch(new URL('/v1/health', dataApi), {
        method: 'GET',
        cache: 'no-store',
        headers: { Authorization: 'Bearer retailos-cors-preflight-probe', Accept: 'application/json' },
      });
      const body = await response.text();
      const detail = 'HTTP ' + response.status + ' · ' + body.slice(0, 300);
      const previous = readEvents();
      const next = [...previous, { at, stage: 'cors-preflight-test', detail }].slice(-40);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'Network/CORS request failed';
      const next = [...readEvents(), { at, stage: 'cors-preflight-test-failed', detail }].slice(-40);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setEvents(next);
    } finally { setCorsChecking(false); }
  }, [dataApi]);

  const inspectCache = useCallback(async () => {
    setChecking(true);
    setError('');
    try {
      const records = await getCachedSnapshotDatasets(SNAPSHOT_DATASET_IDS);
      setCache(records.map((record) => ({
        datasetId: record.datasetId,
        releaseId: record.releaseId,
        snapshotDate: record.snapshotDate,
        cachedAt: record.cachedAt,
        rows: Array.isArray(record.data) ? Math.max(0, record.data.length - 1) : -1,
        columns: Array.isArray(record.data) && Array.isArray(record.data[0]) ? record.data[0].length : 0,
      })));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không đọc được IndexedDB.');
    } finally { setChecking(false); }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const refresh = () => setEvents(readEvents());
    window.addEventListener('retailos:dev-snapshot-diagnostic', refresh);
    void inspectCache();
    return () => window.removeEventListener('retailos:dev-snapshot-diagnostic', refresh);
  }, [enabled, inspectCache]);

  if (!enabled) return null;

  const latestRelease = cache.length > 0 && cache.every((row) => row.releaseId === cache[0].releaseId)
    ? cache[0].releaseId : 'Chưa đồng nhất / chưa đủ dữ liệu';

  return <div style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 20000, fontFamily: 'ui-monospace, monospace', fontSize: 12, color: '#f8fafc' }}>
    <button type="button" onClick={() => { setOpen((value) => !value); void inspectCache(); }}
      style={{ border: '1px solid #64748b', borderRadius: 10, padding: '9px 12px', background: '#111827', color: '#f8fafc', cursor: 'pointer' }}>
      DEV · Snapshot diagnostics
    </button>
    {open && <section style={{ marginTop: 8, width: 'min(560px, calc(100vw - 24px))', maxHeight: '70vh', overflow: 'auto', padding: 14, border: '1px solid #64748b', borderRadius: 12, background: '#0f172a', boxShadow: '0 12px 40px #0008' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <strong>Snapshot runtime · DEV</strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => void testCorsPreflight()} disabled={corsChecking} style={{ padding: '5px 8px' }}>{corsChecking ? 'Đang kiểm tra…' : 'Kiểm tra CORS'}</button>
          <button type="button" onClick={() => void inspectCache()} disabled={checking} style={{ padding: '5px 8px' }}>{checking ? 'Đang đọc…' : 'Đọc lại IndexedDB'}</button>
        </div>
      </header>
      <p style={{ overflowWrap: 'anywhere' }}>Release trong cache: <strong>{latestRelease}</strong></p>
      <p>Đã đọc được {cache.length}/5 datasets từ IndexedDB.</p>
      {error && <p style={{ color: '#fca5a5' }}>Lỗi đọc cache: {error}</p>}
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead><tr><th>Dataset</th><th>Dòng</th><th>Cột</th><th>Release</th></tr></thead>
        <tbody>{SNAPSHOT_DATASET_IDS.map((id) => {
          const row = cache.find((item) => item.datasetId === id);
          return <tr key={id} style={{ borderTop: '1px solid #334155' }}>
            <td style={{ padding: '6px 4px' }}>{LABELS[id]}</td>
            <td>{row?.rows ?? '—'}</td><td>{row?.columns ?? '—'}</td>
            <td>{row ? (row.releaseId === latestRelease ? 'Đồng nhất' : 'Khác release') : 'Thiếu'}</td>
          </tr>;
        })}</tbody>
      </table>
      {cache.length > 0 && <p style={{ overflowWrap: 'anywhere' }}>Ghi cache gần nhất: {cache.map((row) => row.cachedAt).sort().slice(-1)[0]}</p>}
      <h4>Runtime events</h4>
      <div style={{ maxHeight: 220, overflow: 'auto' }}>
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

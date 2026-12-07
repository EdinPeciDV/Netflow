import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import ExportButton from '../components/ExportButton';
import { useSort } from '../hooks/useSort';
import { downloadBlob, flowsToCsv, flowsToJson } from '../utils/exportData';
import './Flows.css';

interface Flow {
  id: string;
  srcAddr: string;
  dstAddr: string;
  srcPort: number;
  dstPort: number;
  protocol: number;
  bytes: number;
  packets: number;
  createdAt: string;
}

interface Device {
  id: string;
  name: string;
}

const PROTOCOL_NAMES: Record<number, string> = {
  1: 'ICMP',
  6: 'TCP',
  17: 'UDP',
};

const PROTOCOL_OPTIONS = [
  { value: '', label: 'All Protocols' },
  { value: '6', label: 'TCP' },
  { value: '17', label: 'UDP' },
  { value: '1', label: 'ICMP' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString();
}

export default function Flows() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const limit = 50;

  const [deviceId, setDeviceId] = useState('');
  const [protocol, setProtocol] = useState('');
  const [startFrom, setStartFrom] = useState('');
  const [endBefore, setEndBefore] = useState('');

  useEffect(() => {
    api.get<Device[]>('/devices').then((res) => setDevices(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params: Record<string, string | number> = { limit, offset: page * limit };
    if (deviceId) params.deviceId = deviceId;
    if (protocol) params.protocol = protocol;
    if (startFrom) params.startFrom = new Date(startFrom).toISOString();
    if (endBefore) params.endBefore = new Date(endBefore).toISOString();
    api
      .get<Flow[]>('/flows', { params })
      .then((res) => {
        if (!cancelled) setFlows(res.data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load flows');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [page, deviceId, protocol, startFrom, endBefore]);

  function handleFilterChange(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
      setter(e.target.value);
      setPage(0);
    };
  }

  function clearFilters() {
    setDeviceId('');
    setProtocol('');
    setStartFrom('');
    setEndBefore('');
    setPage(0);
  }

  const hasFilters = deviceId || protocol || startFrom || endBefore;
  const { sorted, sort, toggle } = useSort<Flow, keyof Flow>(flows, 'createdAt');

  const handleExport = useCallback(
    (format: 'csv' | 'json') => {
      const ts = new Date().toISOString().slice(0, 10);
      if (format === 'csv') {
        downloadBlob(flowsToCsv(flows), `flows-${ts}.csv`, 'text/csv');
      } else {
        downloadBlob(flowsToJson(flows), `flows-${ts}.json`, 'application/json');
      }
    },
    [flows],
  );

  if (error) return <div className="flows-error">{error}</div>;

  return (
    <div>
      <div className="flows-header">
        <h2>Flow Records</h2>
        <ExportButton onExport={handleExport} disabled={flows.length === 0} />
      </div>

      <div className="flows-filter-bar">
        <select value={deviceId} onChange={handleFilterChange(setDeviceId)}>
          <option value="">All Devices</option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select value={protocol} onChange={handleFilterChange(setProtocol)}>
          {PROTOCOL_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        <label className="filter-date-label">
          From
          <input
            type="datetime-local"
            value={startFrom}
            onChange={handleFilterChange(setStartFrom)}
          />
        </label>

        <label className="filter-date-label">
          To
          <input
            type="datetime-local"
            value={endBefore}
            onChange={handleFilterChange(setEndBefore)}
          />
        </label>

        {hasFilters && (
          <button className="btn-secondary" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <p style={{ color: '#888', marginTop: '1rem' }}>Loading…</p>
      ) : flows.length === 0 ? (
        <div className="flows-empty">
          {hasFilters ? 'No flows match the current filters.' : 'No flow records yet.'}
        </div>
      ) : (
        <>
          <table className="flows-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggle('createdAt')}>
                  Time {sort.key === 'createdAt' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="sortable" onClick={() => toggle('srcAddr')}>
                  Source {sort.key === 'srcAddr' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="sortable" onClick={() => toggle('dstAddr')}>
                  Destination {sort.key === 'dstAddr' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th>Protocol</th>
                <th className="sortable" onClick={() => toggle('bytes')}>
                  Bytes {sort.key === 'bytes' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </th>
                <th className="sortable" onClick={() => toggle('packets')}>
                  Packets {sort.key === 'packets' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((f) => (
                <tr key={f.id}>
                  <td className="flow-time">{formatTime(f.createdAt)}</td>
                  <td className="flow-addr">{f.srcAddr}:{f.srcPort}</td>
                  <td className="flow-addr">{f.dstAddr}:{f.dstPort}</td>
                  <td>{PROTOCOL_NAMES[f.protocol] ?? f.protocol}</td>
                  <td>{formatBytes(f.bytes)}</td>
                  <td>{f.packets}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flows-pagination">
            <button
              className="btn-secondary"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <span className="page-info">Page {page + 1}</span>
            <button
              className="btn-secondary"
              disabled={flows.length < limit}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

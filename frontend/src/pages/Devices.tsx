import { useEffect, useMemo, useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Pagination from '../components/Pagination';
import Skeleton from '../components/Skeleton';
import { useSort } from '../hooks/useSort';
import './Devices.css';

interface Device {
  id: string;
  name: string;
  ipAddress: string;
  lastSeenAt: string | null;
}

function isOnline(lastSeen: string | null): boolean {
  if (!lastSeen) return false;
  const diff = Date.now() - new Date(lastSeen).getTime();
  return diff < 5 * 60 * 1000;
}

function formatLastSeen(lastSeen: string | null): string {
  if (!lastSeen) return 'Never';
  const d = new Date(lastSeen);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return 'Just now';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h ago`;
  return d.toLocaleDateString();
}

export default function Devices() {
  const navigate = useNavigate();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const limit = 25;

  const filtered = useMemo(() => {
    let result = devices;
    if (statusFilter === 'online') result = result.filter((d) => isOnline(d.lastSeenAt));
    if (statusFilter === 'offline') result = result.filter((d) => !isOnline(d.lastSeenAt));
    const q = search.toLowerCase().trim();
    if (q) result = result.filter((d) => d.name.toLowerCase().includes(q) || d.ipAddress.includes(q));
    return result;
  }, [devices, search, statusFilter]);

  const onlineCount = useMemo(() => devices.filter((d) => isOnline(d.lastSeenAt)).length, [devices]);

  const { sorted, sort, toggle } = useSort<Device, keyof Device>(filtered, 'name');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<Device[]>('/devices', { params: { limit, offset: page * limit } })
      .then((res) => {
        if (!cancelled) setDevices(res.data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load devices');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.post<Device>('/devices', { name, ipAddress });
      setDevices((prev) => [...prev, res.data]);
      setName('');
      setIpAddress('');
    } catch {
      setFormError('Failed to register device');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/devices/${id}`);
      setDevices((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setError('Failed to delete device');
    }
  }

  if (error) return <div className="devices-error">{error}</div>;

  return (
    <div>
      <div className="devices-header">
        <h2>
          Devices
          {devices.length > 0 && (
            <span className="devices-count">
              {onlineCount} online &middot; {devices.length} total
            </span>
          )}
        </h2>
        <div className="devices-toolbar">
          <select
            className="devices-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'online' | 'offline')}
          >
            <option value="all">All Status</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </select>
          <div className="devices-search-wrap">
            <input
              className="devices-search"
              type="text"
              placeholder="Filter by name or IP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {(search || statusFilter !== 'all') && (
              <button
                className="devices-clear-btn"
                onClick={() => { setSearch(''); setStatusFilter('all'); }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <form className="register-form" onSubmit={handleRegister}>
        <div className="field">
          <label>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Core Router"
            required
          />
        </div>
        <div className="field">
          <label>IP Address</label>
          <input
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
            placeholder="192.168.1.1"
            required
          />
        </div>
        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add Device'}
        </button>
      </form>
      {formError && <p className="form-error">{formError}</p>}

      {loading ? (
        <div style={{ marginTop: '1rem' }}>
          <Skeleton variant="row" count={6} />
        </div>
      ) : devices.length === 0 ? (
        <div className="devices-empty">
          <p>No devices registered yet.</p>
        </div>
      ) : sorted.length === 0 ? (
        <div className="devices-empty">
          <p>No devices match &ldquo;{search}&rdquo;</p>
        </div>
      ) : (
        <>
        <table className="devices-table">
          <thead>
            <tr>
              <th>Status</th>
              <th className="sortable" onClick={() => toggle('name')}>
                Name {sort.key === 'name' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="sortable" onClick={() => toggle('ipAddress')}>
                IP Address {sort.key === 'ipAddress' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th className="sortable" onClick={() => toggle('lastSeenAt')}>
                Last Seen {sort.key === 'lastSeenAt' ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d) => (
              <tr key={d.id} onClick={() => navigate(`/devices/${d.id}`)}>
                <td>
                  <span
                    className={`device-status ${isOnline(d.lastSeenAt) ? 'online' : 'offline'}`}
                  />
                </td>
                <td>{d.name}</td>
                <td>{d.ipAddress}</td>
                <td>
                  <span className="last-seen">
                    {formatLastSeen(d.lastSeenAt)}
                  </span>
                </td>
                <td>
                  <button
                    className="btn-danger"
                    onClick={(e) => { e.stopPropagation(); handleDelete(d.id); }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={page}
          hasNext={devices.length >= limit}
          onPageChange={setPage}
          itemCount={devices.length}
        />
      </>
      )}
    </div>
  );
}

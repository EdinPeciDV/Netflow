import './AlertDetailModal.css';

type Severity = 'critical' | 'warning' | 'info';

interface AlertEvent {
  id: string;
  alertRuleId: string;
  deviceId: string | null;
  metric: string;
  value: number;
  severity: Severity;
  createdAt: string;
  acknowledgedAt: string | null;
}

const metricLabels: Record<string, string> = {
  bytes_per_window: 'Bytes / window',
  packets_per_window: 'Packets / window',
  flow_count_per_window: 'Flows / window',
};

const severityColors: Record<Severity, string> = {
  critical: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
};

function deriveSeverity(ev: AlertEvent): Severity {
  if (ev.severity) return ev.severity;
  if (ev.value > 10_000) return 'critical';
  if (ev.value > 1_000) return 'warning';
  return 'info';
}

interface Props {
  event: AlertEvent;
  onClose: () => void;
  onAck: (id: string) => void;
  acking: boolean;
}

export default function AlertDetailModal({ event, onClose, onAck, acking }: Props) {
  const sev = deriveSeverity(event);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Alert Detail</h3>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
          <div className="detail-row">
            <span className="detail-label">Severity</span>
            <span
              className="severity-badge-lg"
              style={{
                background: `${severityColors[sev]}22`,
                color: severityColors[sev],
                borderColor: severityColors[sev],
              }}
            >
              {sev}
            </span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Metric</span>
            <span>{metricLabels[event.metric] ?? event.metric}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Value</span>
            <span className="detail-mono">{event.value.toLocaleString()}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Device</span>
            <span className="detail-mono">{event.deviceId ?? 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Rule ID</span>
            <span className="detail-mono">{event.alertRuleId}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Triggered</span>
            <span>{new Date(event.createdAt).toLocaleString()}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <span>
              {event.acknowledgedAt
                ? `Acknowledged at ${new Date(event.acknowledgedAt).toLocaleString()}`
                : 'Active'}
            </span>
          </div>
        </div>

        {!event.acknowledgedAt && (
          <div className="modal-footer">
            <button
              className="ack-btn-lg"
              disabled={acking}
              onClick={() => onAck(event.id)}
            >
              {acking ? 'Acknowledging…' : 'Acknowledge'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

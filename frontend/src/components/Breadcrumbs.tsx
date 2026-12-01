import { Link, useLocation, useParams } from 'react-router-dom';
import './Breadcrumbs.css';

const labelMap: Record<string, string> = {
  devices: 'Devices',
  flows: 'Flows',
  alerts: 'Alerts',
  'alert-rules': 'Alert Rules',
  profile: 'Profile',
};

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const { id } = useParams();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  const crumbs = segments.map((seg, i) => {
    const path = '/' + segments.slice(0, i + 1).join('/');
    const isLast = i === segments.length - 1;
    const label = labelMap[seg] ?? (id && seg === id ? `#${seg.slice(0, 8)}` : seg);

    return (
      <span key={path} className="breadcrumb-item">
        <span className="breadcrumb-sep">/</span>
        {isLast ? (
          <span className="breadcrumb-current">{label}</span>
        ) : (
          <Link to={path} className="breadcrumb-link">{label}</Link>
        )}
      </span>
    );
  });

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/" className="breadcrumb-link">Home</Link>
      {crumbs}
    </nav>
  );
}

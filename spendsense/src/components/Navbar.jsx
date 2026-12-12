import Icon from './Icons.jsx';

const LINKS = [
  { path: '/', label: 'Dashboard', icon: 'dashboard' },
  { path: '/expenses', label: 'Expenses', icon: 'list' },
];

const STATUS_LABEL = {
  mock: 'Mock data',
  checking: 'Checking API…',
  online: 'API connected',
  offline: 'API unreachable',
};

export default function Navbar({ route, apiStatus }) {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <a className="navbar__brand" href="#/">
          <span className="navbar__logo" aria-hidden="true">
            <Icon name="wallet" size={17} />
          </span>
          <span>
            SpendSense <span className="navbar__ai">AI</span>
          </span>
        </a>
        <nav className="navbar__links" aria-label="Main">
          {LINKS.map((link) => (
            <a
              key={link.path}
              href={`#${link.path}`}
              className={`navbar__link${route === link.path ? ' is-active' : ''}`}
              aria-current={route === link.path ? 'page' : undefined}
            >
              <Icon name={link.icon} size={16} />
              {link.label}
            </a>
          ))}
        </nav>
        <span className={`status status--${apiStatus}`} title="Backend connection status">
          <span className="status__dot" aria-hidden="true" />
          {STATUS_LABEL[apiStatus]}
        </span>
      </div>
    </header>
  );
}

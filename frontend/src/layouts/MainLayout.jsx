import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/', label: 'Metadata', end: true },
  { to: '/upload', label: 'Upload' },
  { to: '/search', label: 'Search' },
];

export function MainLayout() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Document module</p>
          <strong>Canny Minds ECM</strong>
        </div>
        <nav>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}

import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Building2, Map, Users, GitBranch, Sparkles, Settings, Search, Database } from 'lucide-react';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/companies', icon: Building2, label: 'Companies' },
  { to: '/map', icon: Map, label: 'Market Map' },
  { to: '/intermediaries', icon: Users, label: 'Intermediaries' },
  { to: '/pipelines', icon: GitBranch, label: 'Pipelines' },
  { to: '/enrichment', icon: Sparkles, label: 'Enrichment' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Layout() {
  const nav = useNavigate();

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-alt)' }}>
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-[200px] border-r flex-shrink-0" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2.5 px-4 h-14 border-b cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => nav('/')}>
          <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: 'var(--accent)' }}>
            <Database size={12} color="#fff" />
          </div>
          <span className="text-[14px] font-semibold tracking-tight">Market Mapper</span>
        </div>

        <nav className="flex-1 py-1.5 px-2">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className="flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[13px] font-medium transition-colors"
              style={({ isActive }) => ({
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-light)' : 'transparent',
              })}>
              <n.icon size={14} /> {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-3 border-t" style={{ borderColor: 'var(--border)' }}>
          <p className="text-[10px] font-medium" style={{ color: 'var(--text-tertiary)' }}>UK SME Acquisition Platform</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 border-b px-4 h-12 flex items-center gap-2" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: 'var(--accent)' }}>
          <Database size={10} color="#fff" />
        </div>
        <span className="text-[13px] font-semibold">Market Mapper</span>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t flex" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        {NAV.slice(0, 5).map(n => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className="flex-1 flex flex-col items-center gap-0.5 py-2"
            style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text-tertiary)' })}>
            <n.icon size={16} />
            <span className="text-[10px]">{n.label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </div>

      {/* Content */}
      <main className="flex-1 min-w-0 pt-12 md:pt-0 pb-16 md:pb-0">
        <div className="max-w-[1100px] mx-auto p-5 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

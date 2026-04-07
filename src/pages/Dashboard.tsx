import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/appStore';
import { Building2, Users, GitBranch, TrendingUp, ArrowRight, MapPin, Tag, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const nav = useNavigate();
  const { companies, intermediaries, pipelines, logs } = useAppStore();

  const byStatus = (s: string) => companies.filter(c => c.status === s).length;
  const bySector = (s: string) => companies.filter(c => c.sector === s).length;
  const topSectors = ['technology', 'services', 'healthcare', 'manufacturing', 'retail']
    .map(s => ({ sector: s, count: bySector(s) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const stats = [
    { label: 'Total Companies', value: companies.length, icon: Building2, color: 'var(--accent)' },
    { label: 'Intermediaries', value: intermediaries.length, icon: Users, color: '#d946ef' },
    { label: 'Active Pipelines', value: pipelines.filter(p => p.status === 'running').length, icon: GitBranch, color: '#17b169' },
    { label: 'Avg Score', value: companies.length ? Math.round(companies.reduce((a, c) => a + c.score, 0) / companies.length) : 0, icon: TrendingUp, color: '#f5a623' },
  ];

  const pipeline = [
    { label: 'Identified', count: byStatus('identified'), color: 'var(--accent)' },
    { label: 'Researched', count: byStatus('researched'), color: '#8b5cf6' },
    { label: 'Contacted', count: byStatus('contacted'), color: '#f5a623' },
    { label: 'Engaged', count: byStatus('engaged'), color: '#17b169' },
    { label: 'Passed', count: byStatus('passed'), color: '#ee5a5a' },
  ];
  const pipelineTotal = Math.max(pipeline.reduce((a, p) => a + p.count, 0), 1);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>UK SME market mapping overview</p>
        </div>
        <button onClick={() => nav('/companies')} className="btn-primary text-[13px]">
          <Building2 size={13} /> Add company
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map(s => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-tertiary)' }}>{s.label}</span>
              <s.icon size={14} style={{ color: s.color }} />
            </div>
            <p className="text-2xl font-bold tracking-tight">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Pipeline funnel */}
      <div className="card p-5 mb-6">
        <h3 className="text-[13px] font-semibold mb-4">Deal Pipeline</h3>
        <div className="flex gap-1 h-2 rounded-full overflow-hidden mb-3" style={{ background: 'var(--border-light)' }}>
          {pipeline.map(p => p.count > 0 && (
            <div key={p.label} className="rounded-full transition-all" style={{ background: p.color, width: `${(p.count / pipelineTotal) * 100}%` }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {pipeline.map(p => (
            <div key={p.label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
              <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{p.label}</span>
              <span className="text-[12px] font-semibold">{p.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Top Sectors */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[13px] font-semibold">Sectors</h3>
            <button onClick={() => nav('/map')} className="text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--accent)' }}>View map <ArrowRight size={10} /></button>
          </div>
          {companies.length === 0 ? (
            <p className="text-[12px] py-4 text-center" style={{ color: 'var(--text-tertiary)' }}>No companies yet. Import or add companies to see sector breakdown.</p>
          ) : (
            <div className="space-y-2">
              {topSectors.map(s => (
                <div key={s.sector} className="flex items-center justify-between py-1">
                  <span className="text-[13px] capitalize" style={{ color: 'var(--text-secondary)' }}>{s.sector}</span>
                  <span className="text-[13px] font-semibold mono">{s.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[13px] font-semibold">Recent Activity</h3>
          </div>
          {logs.length === 0 ? (
            <p className="text-[12px] py-4 text-center" style={{ color: 'var(--text-tertiary)' }}>Activity will appear here as you add data and run pipelines.</p>
          ) : (
            <div className="space-y-2">
              {logs.slice(0, 6).map(l => (
                <div key={l.id} className="flex items-start gap-2 py-1">
                  <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--accent)' }} />
                  <div>
                    <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{l.action}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{new Date(l.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

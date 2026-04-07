import { useAppStore, type CompanySector } from '@/store/appStore';
import { Building2, TrendingUp, MapPin, Users } from 'lucide-react';

const SECTOR_LABELS: Record<CompanySector, string> = {
  technology: 'Technology', healthcare: 'Healthcare', manufacturing: 'Manufacturing',
  services: 'Professional Services', retail: 'Retail & E-commerce', construction: 'Construction',
  logistics: 'Logistics', education: 'Education', financial: 'Financial Services', other: 'Other',
};

const SECTOR_COLORS: Record<CompanySector, string> = {
  technology: '#2563eb', healthcare: '#17b169', manufacturing: '#f5a623', services: '#8b5cf6',
  retail: '#d946ef', construction: '#78716c', logistics: '#0ea5e9', education: '#6366f1',
  financial: '#ec4899', other: '#999',
};

export default function MarketMap() {
  const { companies } = useAppStore();

  const sectors = (Object.keys(SECTOR_LABELS) as CompanySector[]).map(sector => {
    const list = companies.filter(c => c.sector === sector);
    const locations = list.reduce<Record<string, number>>((acc, c) => {
      if (c.location) acc[c.location] = (acc[c.location] || 0) + 1;
      return acc;
    }, {});
    const topLocations = Object.entries(locations).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([loc]) => loc);
    const avgScore = list.length ? Math.round(list.reduce((a, c) => a + c.score, 0) / list.length) : 0;
    return { sector, label: SECTOR_LABELS[sector], color: SECTOR_COLORS[sector], count: list.length, avgScore, topLocations };
  }).sort((a, b) => b.count - a.count);

  const total = Math.max(companies.length, 1);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight">Market Map</h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Sector breakdown of {companies.length} mapped companies</p>
      </div>

      {companies.length === 0 ? (
        <div className="card p-12 text-center">
          <Building2 size={24} className="mx-auto mb-3" style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
          <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>Add companies to see your market map. Import a CSV or add manually.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sectors.filter(s => s.count > 0).map(s => (
            <div key={s.sector} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-sm" style={{ background: s.color }} />
                  <span className="text-[13px] font-semibold">{s.label}</span>
                </div>
                <span className="text-[13px] font-bold mono">{s.count}</span>
              </div>

              {/* Bar */}
              <div className="h-1.5 rounded-full mb-3" style={{ background: 'var(--border-light)' }}>
                <div className="h-full rounded-full transition-all" style={{ background: s.color, width: `${(s.count / total) * 100}%` }} />
              </div>

              <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                <span className="flex items-center gap-1"><TrendingUp size={10} /> Avg score: {s.avgScore}</span>
                {s.topLocations.length > 0 && <span className="flex items-center gap-1"><MapPin size={10} /> {s.topLocations[0]}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Location heatmap */}
      {companies.length > 0 && (
        <div className="card p-5 mt-6">
          <h3 className="text-[13px] font-semibold mb-4">Top Locations</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(
              companies.reduce<Record<string, number>>((acc, c) => { if (c.location) acc[c.location] = (acc[c.location] || 0) + 1; return acc; }, {})
            ).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([loc, count]) => (
              <span key={loc} className="badge" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                <MapPin size={10} /> {loc} <strong>{count}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

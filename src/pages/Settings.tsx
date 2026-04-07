import { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { Key, Target, MapPin, Check, RefreshCw, Sliders } from 'lucide-react';

export default function Settings() {
  const { config, updateConfig, rescoreAll, companies } = useAppStore();
  const [saved, setSaved] = useState(false);

  const save = () => {
    rescoreAll();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-xl font-bold tracking-tight">Settings</h1>
        <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>API keys, target criteria, and scoring</p>
      </div>

      <div className="space-y-4 max-w-xl">
        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><Key size={13} style={{ color: 'var(--accent)' }} /> API Keys</h3>
          <div className="space-y-2.5">
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Companies House API Key</label>
              <input value={config.companiesHouseKey} onChange={e => updateConfig({ companiesHouseKey: e.target.value })} type="password" className="input text-[12px]" placeholder="Your CH API key" />
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                Free at <a href="https://developer.company-information.service.gov.uk/" target="_blank" className="underline" style={{ color: 'var(--accent)' }}>developer.company-information.service.gov.uk</a>. Enables real company search and enrichment.
              </p>
            </div>
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>OpenAI API Key (optional)</label>
              <input value={config.openaiKey} onChange={e => updateConfig({ openaiKey: e.target.value })} type="password" className="input text-[12px]" placeholder="sk-..." />
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>For AI-powered company analysis and scoring</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><Target size={13} style={{ color: '#d946ef' }} /> Target Criteria</h3>
          <p className="text-[11px] mb-3" style={{ color: 'var(--text-tertiary)' }}>Companies matching these criteria score higher.</p>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Min Revenue (£)</label>
              <input value={config.targetRevenue.min} onChange={e => updateConfig({ targetRevenue: { ...config.targetRevenue, min: Number(e.target.value) || 0 } })} className="input text-[12px] mono" placeholder="1000000" type="number" />
            </div>
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Max Revenue (£)</label>
              <input value={config.targetRevenue.max} onChange={e => updateConfig({ targetRevenue: { ...config.targetRevenue, max: Number(e.target.value) || 0 } })} className="input text-[12px] mono" placeholder="10000000" type="number" />
            </div>
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Min Employees</label>
              <input value={config.targetEmployees.min} onChange={e => updateConfig({ targetEmployees: { ...config.targetEmployees, min: Number(e.target.value) || 0 } })} className="input text-[12px] mono" placeholder="10" type="number" />
            </div>
            <div>
              <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Max Employees</label>
              <input value={config.targetEmployees.max} onChange={e => updateConfig({ targetEmployees: { ...config.targetEmployees, max: Number(e.target.value) || 0 } })} className="input text-[12px] mono" placeholder="100" type="number" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><MapPin size={13} style={{ color: '#17b169' }} /> Target Locations</h3>
          <input value={config.targetLocations.join(', ')} onChange={e => updateConfig({ targetLocations: e.target.value.split(',').map(l => l.trim()).filter(Boolean) })} className="input text-[12px]" placeholder="London, Manchester, Birmingham" />
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Comma-separated. Companies in these locations score higher.</p>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><Sliders size={13} style={{ color: '#f5a623' }} /> Scoring Weights</h3>
          <p className="text-[11px] mb-3" style={{ color: 'var(--text-tertiary)' }}>Toggle which factors affect the attractiveness score (0 = off, 1 = on).</p>
          <div className="space-y-2">
            {[
              { key: 'revenue', label: 'Revenue match (30 pts)' },
              { key: 'employees', label: 'Employee count match (20 pts)' },
              { key: 'location', label: 'Location match (20 pts)' },
              { key: 'age', label: 'Company age (15 pts)' },
              { key: 'sector', label: 'Sector match (15 pts)' },
            ].map(w => (
              <div key={w.key} className="flex items-center justify-between py-1">
                <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{w.label}</span>
                <button
                  onClick={() => updateConfig({ scoringWeights: { ...config.scoringWeights, [w.key]: config.scoringWeights[w.key as keyof typeof config.scoringWeights] ? 0 : 1 } })}
                  className="w-8 h-5 rounded-full transition-colors flex items-center px-0.5"
                  style={{ background: config.scoringWeights[w.key as keyof typeof config.scoringWeights] ? 'var(--accent)' : 'var(--border)' }}
                >
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm transition-transform" style={{ transform: config.scoringWeights[w.key as keyof typeof config.scoringWeights] ? 'translateX(12px)' : 'translateX(0)' }} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3">Target Sectors</h3>
          <div className="flex flex-wrap gap-1.5">
            {['technology', 'healthcare', 'manufacturing', 'services', 'retail', 'construction', 'logistics', 'education', 'financial'].map(s => {
              const active = config.defaultSectors.includes(s as any);
              return (
                <button key={s} onClick={() => {
                  const next = active ? config.defaultSectors.filter(x => x !== s) : [...config.defaultSectors, s as any];
                  updateConfig({ defaultSectors: next });
                }} className="px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-colors"
                  style={{ background: active ? 'var(--accent-light)' : 'var(--bg-alt)', color: active ? 'var(--accent)' : 'var(--text-tertiary)', border: `1px solid ${active ? 'var(--accent)30' : 'var(--border)'}` }}>
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={save} className="btn-primary text-[12px]">
            {saved ? <><Check size={12} /> Saved & rescored</> : <><RefreshCw size={12} /> Save & rescore all ({companies.length})</>}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { Key, Target, MapPin, Check } from 'lucide-react';

export default function Settings() {
  const { config, updateConfig } = useAppStore();
  const [saved, setSaved] = useState(false);

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight">Settings</h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>API keys, target criteria, and preferences</p>
      </div>

      <div className="space-y-4 max-w-xl">
        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><Key size={14} style={{ color: 'var(--accent)' }} /> API Keys</h3>
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Companies House API Key</label>
              <input value={config.companiesHouseKey} onChange={e => updateConfig({ companiesHouseKey: e.target.value })} type="password" className="input" placeholder="Your API key" />
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>For enrichment — company filings, financials, officers</p>
            </div>
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>OpenAI API Key</label>
              <input value={config.openaiKey} onChange={e => updateConfig({ openaiKey: e.target.value })} type="password" className="input" placeholder="sk-..." />
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>For AI-powered scoring and analysis</p>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><Target size={14} style={{ color: '#d946ef' }} /> Target Criteria</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Min Revenue</label>
              <input value={config.targetRevenue.min} onChange={e => updateConfig({ targetRevenue: { ...config.targetRevenue, min: e.target.value } })} className="input" placeholder="1000000" />
            </div>
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Max Revenue</label>
              <input value={config.targetRevenue.max} onChange={e => updateConfig({ targetRevenue: { ...config.targetRevenue, max: e.target.value } })} className="input" placeholder="10000000" />
            </div>
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Min Employees</label>
              <input value={config.targetEmployees.min} onChange={e => updateConfig({ targetEmployees: { ...config.targetEmployees, min: e.target.value } })} className="input" placeholder="10" />
            </div>
            <div>
              <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Max Employees</label>
              <input value={config.targetEmployees.max} onChange={e => updateConfig({ targetEmployees: { ...config.targetEmployees, max: e.target.value } })} className="input" placeholder="100" />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-[13px] font-semibold mb-3 flex items-center gap-2"><MapPin size={14} style={{ color: '#17b169' }} /> Target Locations</h3>
          <p className="text-[11px] mb-2" style={{ color: 'var(--text-tertiary)' }}>Comma-separated list of target cities/regions</p>
          <input
            value={config.targetLocations.join(', ')}
            onChange={e => updateConfig({ targetLocations: e.target.value.split(',').map(l => l.trim()).filter(Boolean) })}
            className="input" placeholder="London, Manchester, Birmingham"
          />
        </div>

        <button onClick={save} className="btn-primary text-[13px]">
          {saved ? <><Check size={13} /> Saved</> : 'Save settings'}
        </button>
      </div>
    </div>
  );
}

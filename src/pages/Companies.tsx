import { useState } from 'react';
import { useAppStore, type Company, type CompanyStatus, type CompanySector } from '@/store/appStore';
import { Plus, Search, Filter, Upload, Trash2, ExternalLink, ChevronDown, X, FileDown } from 'lucide-react';

const SECTORS: CompanySector[] = ['technology', 'healthcare', 'manufacturing', 'services', 'retail', 'construction', 'logistics', 'education', 'financial', 'other'];
const STATUSES: CompanyStatus[] = ['identified', 'researched', 'contacted', 'engaged', 'passed'];
const STATUS_COLORS: Record<CompanyStatus, string> = { identified: 'var(--accent)', researched: '#8b5cf6', contacted: '#f5a623', engaged: '#17b169', passed: '#ee5a5a' };

export default function Companies() {
  const { companies, addCompany, updateCompany, removeCompany, addLog, importCompanies } = useAppStore();
  const [search, setSearch] = useState('');
  const [filterSector, setFilterSector] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', sector: 'technology' as CompanySector, subsector: '', revenue: '', employees: '', location: '', postcode: '', website: '', companiesHouseNumber: '', description: '', foundedYear: '', ownerName: '', ownerAge: '', ownerLinkedin: '', notes: '' });

  const filtered = companies.filter(c => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.location.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterSector && c.sector !== filterSector) return false;
    if (filterStatus && c.status !== filterStatus) return false;
    return true;
  });

  const add = () => {
    if (!form.name.trim()) return;
    const company: Company = {
      ...form, id: crypto.randomUUID(), status: 'identified', source: 'manual', intermediaryId: '', tags: [],
      enrichedAt: '', createdAt: new Date().toISOString(), score: 0,
    };
    addCompany(company);
    addLog({ id: crypto.randomUUID(), action: `Added company: ${form.name}`, detail: form.sector, timestamp: new Date().toISOString() });
    setForm({ name: '', sector: 'technology', subsector: '', revenue: '', employees: '', location: '', postcode: '', website: '', companiesHouseNumber: '', description: '', foundedYear: '', ownerName: '', ownerAge: '', ownerLinkedin: '', notes: '' });
    setShowAdd(false);
  };

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split('\n').filter(Boolean);
      if (lines.length < 2) return;
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('company'));
      const sectorIdx = headers.findIndex(h => h.includes('sector') || h.includes('industry'));
      const locationIdx = headers.findIndex(h => h.includes('location') || h.includes('city') || h.includes('region'));
      const revenueIdx = headers.findIndex(h => h.includes('revenue') || h.includes('turnover'));
      const employeesIdx = headers.findIndex(h => h.includes('employee') || h.includes('size') || h.includes('staff'));
      const websiteIdx = headers.findIndex(h => h.includes('website') || h.includes('url'));

      const newCompanies: Company[] = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/^"/, '').replace(/"$/, ''));
        return {
          id: crypto.randomUUID(), name: cols[nameIdx] || 'Unknown', sector: (cols[sectorIdx]?.toLowerCase() as CompanySector) || 'other',
          subsector: '', status: 'identified' as CompanyStatus, revenue: cols[revenueIdx] || '', employees: cols[employeesIdx] || '',
          location: cols[locationIdx] || '', postcode: '', website: cols[websiteIdx] || '', companiesHouseNumber: '', description: '',
          foundedYear: '', ownerName: '', ownerAge: '', ownerLinkedin: '', source: 'csv-import' as const,
          intermediaryId: '', tags: [], notes: '', enrichedAt: '', createdAt: new Date().toISOString(), score: 0,
        };
      }).filter(c => c.name !== 'Unknown');

      importCompanies(newCompanies);
      addLog({ id: crypto.randomUUID(), action: `Imported ${newCompanies.length} companies from CSV`, detail: file.name, timestamp: new Date().toISOString() });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportCSV = () => {
    const headers = 'Name,Sector,Status,Revenue,Employees,Location,Website,Owner,Score';
    const rows = filtered.map(c => `"${c.name}","${c.sector}","${c.status}","${c.revenue}","${c.employees}","${c.location}","${c.website}","${c.ownerName}",${c.score}`);
    const blob = new Blob([headers + '\n' + rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'companies.csv'; a.click();
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Companies</h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{companies.length} total · {filtered.length} shown</p>
        </div>
        <div className="flex gap-2">
          <label className="btn-secondary cursor-pointer text-[13px]">
            <Upload size={13} /> Import CSV
            <input type="file" accept=".csv" onChange={handleCSV} hidden />
          </label>
          <button onClick={exportCSV} className="btn-secondary text-[13px]"><FileDown size={13} /> Export</button>
          <button onClick={() => setShowAdd(true)} className="btn-primary text-[13px]"><Plus size={13} /> Add</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search companies..." className="input pl-9" />
        </div>
        <select value={filterSector} onChange={e => setFilterSector(e.target.value)} className="input w-auto" style={{ minWidth: 120 }}>
          <option value="">All sectors</option>
          {SECTORS.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input w-auto" style={{ minWidth: 120 }}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Company', 'Sector', 'Location', 'Revenue', 'Employees', 'Score', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                  {companies.length === 0 ? 'No companies yet. Add manually or import a CSV.' : 'No matches for your filters.'}
                </td></tr>
              ) : filtered.map(c => (
                <tr key={c.id} className="hover:bg-[var(--surface-hover)] transition-colors" style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td className="px-4 py-3">
                    <p className="text-[13px] font-medium">{c.name}</p>
                    {c.website && <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{c.website}</p>}
                  </td>
                  <td className="px-4 py-3 text-[13px] capitalize" style={{ color: 'var(--text-secondary)' }}>{c.sector}</td>
                  <td className="px-4 py-3 text-[13px]" style={{ color: 'var(--text-secondary)' }}>{c.location || '—'}</td>
                  <td className="px-4 py-3 text-[13px] mono" style={{ color: 'var(--text-secondary)' }}>{c.revenue || '—'}</td>
                  <td className="px-4 py-3 text-[13px] mono" style={{ color: 'var(--text-secondary)' }}>{c.employees || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="text-[13px] font-semibold mono" style={{ color: c.score >= 70 ? '#17b169' : c.score >= 40 ? '#f5a623' : 'var(--text-tertiary)' }}>{c.score}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select value={c.status} onChange={e => updateCompany(c.id, { status: e.target.value as CompanyStatus })} className="text-[11px] font-semibold px-2 py-0.5 rounded-full border-none cursor-pointer" style={{ background: `${STATUS_COLORS[c.status]}12`, color: STATUS_COLORS[c.status] }}>
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => removeCompany(c.id)} className="p-1 rounded hover:bg-red-50 transition-colors" style={{ color: 'var(--text-tertiary)' }}>
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="card p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add Company</h2>
              <button onClick={() => setShowAdd(false)}><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Company Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="Acme Ltd" autoFocus />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Sector</label>
                <select value={form.sector} onChange={e => setForm(f => ({ ...f, sector: e.target.value as CompanySector }))} className="input">{SECTORS.map(s => <option key={s} value={s}>{s}</option>)}</select>
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Subsector</label>
                <input value={form.subsector} onChange={e => setForm(f => ({ ...f, subsector: e.target.value }))} className="input" placeholder="e.g. SaaS" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Revenue</label>
                <input value={form.revenue} onChange={e => setForm(f => ({ ...f, revenue: e.target.value }))} className="input" placeholder="£2.5M" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Employees</label>
                <input value={form.employees} onChange={e => setForm(f => ({ ...f, employees: e.target.value }))} className="input" placeholder="45" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Location</label>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="input" placeholder="London" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Postcode</label>
                <input value={form.postcode} onChange={e => setForm(f => ({ ...f, postcode: e.target.value }))} className="input" placeholder="W1A 1AA" />
              </div>
              <div className="col-span-2">
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Website</label>
                <input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} className="input" placeholder="acme.co.uk" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Companies House #</label>
                <input value={form.companiesHouseNumber} onChange={e => setForm(f => ({ ...f, companiesHouseNumber: e.target.value }))} className="input" placeholder="12345678" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Founded Year</label>
                <input value={form.foundedYear} onChange={e => setForm(f => ({ ...f, foundedYear: e.target.value }))} className="input" placeholder="2015" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Owner Name</label>
                <input value={form.ownerName} onChange={e => setForm(f => ({ ...f, ownerName: e.target.value }))} className="input" placeholder="John Smith" />
              </div>
              <div>
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Owner LinkedIn</label>
                <input value={form.ownerLinkedin} onChange={e => setForm(f => ({ ...f, ownerLinkedin: e.target.value }))} className="input" placeholder="linkedin.com/in/..." />
              </div>
              <div className="col-span-2">
                <label className="text-[11px] font-medium mb-1 block" style={{ color: 'var(--text-tertiary)' }}>Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="input" rows={2} style={{ resize: 'none' }} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-secondary text-[13px]">Cancel</button>
              <button onClick={add} disabled={!form.name.trim()} className="btn-primary text-[13px]">Add Company</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

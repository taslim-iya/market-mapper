import { useState } from 'react';
import { useAppStore, type Company, type CompanyStatus, type CompanySector, parseRevenue, parseEmployees } from '@/store/appStore';
import { Plus, Search, Upload, Trash2, X, FileDown, ExternalLink, Edit, Eye, ChevronRight, Building2, Loader2 } from 'lucide-react';

const SECTORS: CompanySector[] = ['technology', 'healthcare', 'manufacturing', 'services', 'retail', 'construction', 'logistics', 'education', 'financial', 'other'];
const STATUSES: CompanyStatus[] = ['identified', 'researched', 'contacted', 'engaged', 'passed'];
const STATUS_COLORS: Record<CompanyStatus, string> = { identified: 'var(--accent)', researched: '#8b5cf6', contacted: '#f5a623', engaged: '#17b169', passed: '#ee5a5a' };

function emptyCompany(): Omit<Company, 'id' | 'createdAt' | 'score'> {
  return { name: '', sector: 'other', subsector: '', status: 'identified', revenue: '', revenueNum: 0, employees: '', employeesNum: 0, location: '', postcode: '', website: '', companiesHouseNumber: '', sicCodes: [], description: '', incorporatedDate: '', companyType: '', companyStatus: '', ownerName: '', ownerRole: '', ownerAppointedDate: '', ownerLinkedin: '', source: 'manual', intermediaryId: '', tags: [], notes: '', enrichedAt: '', lastFilingDate: '', registeredAddress: '' };
}

export default function Companies() {
  const { companies, intermediaries, addCompany, updateCompany, removeCompany, addLog, importCompanies, config } = useAppStore();
  const [search, setSearch] = useState('');
  const [sectorF, setSectorF] = useState('');
  const [statusF, setStatusF] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'score' | 'created'>('created');
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState<Company | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Company>>({});
  const [form, setForm] = useState(emptyCompany());
  const [chSearch, setChSearch] = useState('');
  const [chResults, setChResults] = useState<any[]>([]);
  const [chLoading, setChLoading] = useState(false);

  const filtered = companies
    .filter(c => {
      if (search) {
        const q = search.toLowerCase();
        if (!c.name.toLowerCase().includes(q) && !c.location.toLowerCase().includes(q) && !c.website.toLowerCase().includes(q) && !c.ownerName.toLowerCase().includes(q) && !c.companiesHouseNumber.includes(q)) return false;
      }
      if (sectorF && c.sector !== sectorF) return false;
      if (statusF && c.status !== statusF) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'score') return b.score - a.score;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const add = () => {
    if (!form.name.trim()) return;
    addCompany({
      ...form, id: crypto.randomUUID(), revenueNum: parseRevenue(form.revenue), employeesNum: parseEmployees(form.employees),
      createdAt: new Date().toISOString(), score: 0,
    });
    addLog({ id: crypto.randomUUID(), action: `Added company: ${form.name}`, detail: form.sector, timestamp: new Date().toISOString(), type: 'success' });
    setForm(emptyCompany());
    setShowAdd(false);
  };

  const saveEdit = () => {
    if (!detail) return;
    const patch = { ...editForm };
    if (patch.revenue) patch.revenueNum = parseRevenue(patch.revenue);
    if (patch.employees) patch.employeesNum = parseEmployees(patch.employees);
    updateCompany(detail.id, patch);
    setDetail({ ...detail, ...patch } as Company);
    setEditing(false);
    addLog({ id: crypto.randomUUID(), action: `Updated company: ${detail.name}`, detail: '', timestamp: new Date().toISOString(), type: 'info' });
  };

  // Companies House search
  const searchCH = async () => {
    if (!chSearch.trim() || !config.companiesHouseKey) return;
    setChLoading(true);
    try {
      const resp = await fetch('/api/companies-house', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: config.companiesHouseKey, action: 'search', query: chSearch }),
      });
      const data = await resp.json();
      setChResults(data.items || []);
    } catch { setChResults([]); }
    setChLoading(false);
  };

  const importFromCH = (item: any) => {
    const addr = item.address || {};
    const loc = [addr.locality, addr.region].filter(Boolean).join(', ');
    setForm({
      ...emptyCompany(),
      name: item.title || '',
      companiesHouseNumber: item.company_number || '',
      location: loc,
      postcode: addr.postal_code || '',
      registeredAddress: item.address_snippet || '',
      incorporatedDate: item.date_of_creation || '',
      companyType: item.company_type || '',
      companyStatus: item.company_status || '',
      description: item.description || '',
      source: 'companies-house',
    });
    setChResults([]);
    setChSearch('');
  };

  const handleCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) return;
      const hdr = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
      const col = (names: string[]) => hdr.findIndex(h => names.some(n => h.includes(n)));
      const nameI = col(['name', 'company']);
      const sectorI = col(['sector', 'industry', 'sic']);
      const locI = col(['location', 'city', 'region', 'town']);
      const revI = col(['revenue', 'turnover', 'sales']);
      const empI = col(['employee', 'size', 'staff', 'headcount']);
      const webI = col(['website', 'url', 'domain']);
      const chI = col(['companies house', 'company number', 'ch number', 'registration']);
      const postcodeI = col(['postcode', 'zip', 'postal']);
      const ownerI = col(['owner', 'director', 'contact']);

      const newCos: Company[] = lines.slice(1).map(line => {
        // Handle quoted CSV properly
        const cols: string[] = [];
        let cur = '';
        let inQuote = false;
        for (const ch of line) {
          if (ch === '"') inQuote = !inQuote;
          else if (ch === ',' && !inQuote) { cols.push(cur.trim()); cur = ''; }
          else cur += ch;
        }
        cols.push(cur.trim());

        const get = (i: number) => (i >= 0 && i < cols.length ? cols[i].replace(/^["']|["']$/g, '').trim() : '');
        const name = get(nameI);
        if (!name) return null;
        const rev = get(revI);
        const emp = get(empI);
        return {
          id: crypto.randomUUID(), name, sector: (get(sectorI).toLowerCase() as CompanySector) || 'other',
          subsector: '', status: 'identified' as CompanyStatus, revenue: rev, revenueNum: parseRevenue(rev),
          employees: emp, employeesNum: parseEmployees(emp), location: get(locI), postcode: get(postcodeI),
          website: get(webI), companiesHouseNumber: get(chI), sicCodes: [], description: '',
          incorporatedDate: '', companyType: '', companyStatus: '', ownerName: get(ownerI), ownerRole: '',
          ownerAppointedDate: '', ownerLinkedin: '', source: 'csv-import' as const, intermediaryId: '',
          tags: [], notes: '', enrichedAt: '', createdAt: new Date().toISOString(), score: 0,
          lastFilingDate: '', registeredAddress: '',
        };
      }).filter(Boolean) as Company[];

      importCompanies(newCos);
      addLog({ id: crypto.randomUUID(), action: `Imported ${newCos.length} companies from CSV`, detail: file.name, timestamp: new Date().toISOString(), type: 'success' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportCSV = () => {
    const h = ['Name', 'Sector', 'Status', 'Revenue', 'Employees', 'Location', 'Postcode', 'Website', 'Companies House #', 'Owner', 'Score', 'Incorporated', 'Source'];
    const rows = filtered.map(c => [c.name, c.sector, c.status, c.revenue, c.employees, c.location, c.postcode, c.website, c.companiesHouseNumber, c.ownerName, c.score, c.incorporatedDate, c.source].map(v => `"${v}"`).join(','));
    const blob = new Blob([h.join(',') + '\n' + rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `companies-${new Date().toISOString().split('T')[0]}.csv`; a.click();
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Companies</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>{companies.length} total · {filtered.length} shown</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer text-[12px]">
            <Upload size={12} /> Import CSV
            <input type="file" accept=".csv" onChange={handleCSV} hidden />
          </label>
          <button onClick={exportCSV} className="btn-secondary text-[12px]"><FileDown size={12} /> Export</button>
          <button onClick={() => setShowAdd(true)} className="btn-primary text-[12px]"><Plus size={12} /> Add Company</button>
        </div>
      </div>

      {/* Filters + sort */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-tertiary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, location, owner, CH#..." className="input pl-8 text-[12px]" />
        </div>
        <select value={sectorF} onChange={e => setSectorF(e.target.value)} className="input w-auto text-[12px]" style={{ minWidth: 110 }}>
          <option value="">All sectors</option>
          {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={statusF} onChange={e => setStatusF(e.target.value)} className="input w-auto text-[12px]" style={{ minWidth: 110 }}>
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="input w-auto text-[12px]" style={{ minWidth: 100 }}>
          <option value="created">Newest</option>
          <option value="score">Score</option>
          <option value="name">Name</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Company', 'Sector', 'Location', 'Revenue', 'Score', 'Status', ''].map(h => (
                  <th key={h} className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)', background: 'var(--bg-alt)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                  {companies.length === 0 ? 'No companies yet. Add manually, search Companies House, or import CSV.' : 'No results match your filters.'}
                </td></tr>
              ) : filtered.map(c => (
                <tr key={c.id} onClick={() => { setDetail(c); setEditing(false); }} className="cursor-pointer hover:bg-[var(--surface-hover)] transition-colors" style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td className="px-3 py-2.5">
                    <p className="text-[13px] font-medium">{c.name}</p>
                    {c.companiesHouseNumber && <p className="text-[10px] mono" style={{ color: 'var(--text-tertiary)' }}>CH: {c.companiesHouseNumber}</p>}
                  </td>
                  <td className="px-3 py-2.5 text-[12px] capitalize" style={{ color: 'var(--text-secondary)' }}>{c.sector}</td>
                  <td className="px-3 py-2.5 text-[12px]" style={{ color: 'var(--text-secondary)' }}>{c.location || '—'}</td>
                  <td className="px-3 py-2.5 text-[12px] mono" style={{ color: 'var(--text-secondary)' }}>{c.revenue || '—'}</td>
                  <td className="px-3 py-2.5">
                    <span className="text-[12px] font-bold mono" style={{ color: c.score >= 70 ? '#17b169' : c.score >= 40 ? '#f5a623' : 'var(--text-tertiary)' }}>{c.score}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="badge" style={{ background: `${STATUS_COLORS[c.status]}12`, color: STATUS_COLORS[c.status] }}>{c.status}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <ChevronRight size={14} style={{ color: 'var(--text-tertiary)' }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {detail && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setDetail(null)}>
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.3)' }} />
          <div className="relative w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-5 py-3 flex items-center justify-between z-10" style={{ borderColor: 'var(--border)' }}>
              <h2 className="text-base font-semibold">{detail.name}</h2>
              <div className="flex items-center gap-2">
                {!editing && <button onClick={() => { setEditing(true); setEditForm({ ...detail }); }} className="btn-secondary text-[11px] py-1 px-2"><Edit size={11} /> Edit</button>}
                {editing && <button onClick={saveEdit} className="btn-primary text-[11px] py-1 px-2">Save</button>}
                {editing && <button onClick={() => setEditing(false)} className="btn-secondary text-[11px] py-1 px-2">Cancel</button>}
                <button onClick={() => setDetail(null)} className="p-1"><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
              </div>
            </div>
            <div className="p-5 space-y-4">
              {/* Score + Status */}
              <div className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-3xl font-bold mono" style={{ color: detail.score >= 70 ? '#17b169' : detail.score >= 40 ? '#f5a623' : 'var(--text-tertiary)' }}>{detail.score}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>Score</p>
                </div>
                <div className="flex-1">
                  {editing ? (
                    <select value={editForm.status || detail.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as CompanyStatus }))} className="input text-[12px]">
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : (
                    <span className="badge" style={{ background: `${STATUS_COLORS[detail.status]}12`, color: STATUS_COLORS[detail.status] }}>{detail.status}</span>
                  )}
                </div>
              </div>

              {/* Fields */}
              {[
                { label: 'Sector', key: 'sector', type: 'select', options: SECTORS },
                { label: 'Subsector', key: 'subsector' },
                { label: 'Revenue', key: 'revenue' },
                { label: 'Employees', key: 'employees' },
                { label: 'Location', key: 'location' },
                { label: 'Postcode', key: 'postcode' },
                { label: 'Website', key: 'website' },
                { label: 'Companies House #', key: 'companiesHouseNumber' },
                { label: 'Incorporated', key: 'incorporatedDate' },
                { label: 'Company Type', key: 'companyType' },
                { label: 'Registered Address', key: 'registeredAddress' },
                { label: 'Owner Name', key: 'ownerName' },
                { label: 'Owner Role', key: 'ownerRole' },
                { label: 'Owner LinkedIn', key: 'ownerLinkedin' },
                { label: 'Source', key: 'source' },
              ].map(f => (
                <div key={f.key} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: 'var(--border-light)' }}>
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-tertiary)' }}>{f.label}</span>
                  {editing && f.type !== 'select' ? (
                    <input value={(editForm as any)[f.key] ?? (detail as any)[f.key] ?? ''} onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))} className="input text-[12px] w-48 text-right" />
                  ) : editing && f.type === 'select' ? (
                    <select value={(editForm as any)[f.key] ?? (detail as any)[f.key] ?? ''} onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))} className="input text-[12px] w-48">
                      {f.options?.map((o: string) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <span className="text-[12px] text-right max-w-[200px] truncate" style={{ color: (detail as any)[f.key] ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                      {(detail as any)[f.key] || '—'}
                    </span>
                  )}
                </div>
              ))}

              {/* Notes */}
              <div>
                <span className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-tertiary)' }}>Notes</span>
                {editing ? (
                  <textarea value={editForm.notes ?? detail.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} className="input text-[12px]" rows={3} style={{ resize: 'vertical' }} />
                ) : (
                  <p className="text-[12px]" style={{ color: detail.notes ? 'var(--text-secondary)' : 'var(--text-tertiary)' }}>{detail.notes || 'No notes'}</p>
                )}
              </div>

              {/* Intermediary */}
              <div>
                <span className="text-[11px] font-medium block mb-1" style={{ color: 'var(--text-tertiary)' }}>Intermediary</span>
                {editing ? (
                  <select value={editForm.intermediaryId ?? detail.intermediaryId} onChange={e => setEditForm(f => ({ ...f, intermediaryId: e.target.value }))} className="input text-[12px]">
                    <option value="">None</option>
                    {intermediaries.map(i => <option key={i.id} value={i.id}>{i.name} ({i.firm})</option>)}
                  </select>
                ) : (
                  <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    {intermediaries.find(i => i.id === detail.intermediaryId)?.name || 'None assigned'}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                {detail.website && <a href={detail.website.startsWith('http') ? detail.website : `https://${detail.website}`} target="_blank" className="btn-secondary text-[11px] py-1 px-2"><ExternalLink size={11} /> Website</a>}
                {detail.companiesHouseNumber && <a href={`https://find-and-update.company-information.service.gov.uk/company/${detail.companiesHouseNumber}`} target="_blank" className="btn-secondary text-[11px] py-1 px-2"><Building2 size={11} /> CH Profile</a>}
                <button onClick={() => { removeCompany(detail.id); setDetail(null); }} className="btn-secondary text-[11px] py-1 px-2" style={{ color: '#ee5a5a', borderColor: '#ee5a5a30' }}><Trash2 size={11} /> Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.4)' }}>
          <div className="card p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Add Company</h2>
              <button onClick={() => setShowAdd(false)}><X size={16} style={{ color: 'var(--text-tertiary)' }} /></button>
            </div>

            {/* Companies House search */}
            {config.companiesHouseKey && (
              <div className="mb-4 p-3 rounded-lg" style={{ background: 'var(--accent-light)' }}>
                <p className="text-[11px] font-medium mb-1.5" style={{ color: 'var(--accent)' }}>Search Companies House</p>
                <div className="flex gap-2">
                  <input value={chSearch} onChange={e => setChSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchCH()} className="input text-[12px] flex-1" placeholder="Search by company name..." />
                  <button onClick={searchCH} disabled={chLoading} className="btn-primary text-[11px] py-1">
                    {chLoading ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />} Search
                  </button>
                </div>
                {chResults.length > 0 && (
                  <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                    {chResults.map((r: any) => (
                      <button key={r.company_number} onClick={() => importFromCH(r)} className="w-full text-left p-2 rounded hover:bg-white text-[12px] transition-colors">
                        <span className="font-medium">{r.title}</span>
                        <span className="ml-2 mono" style={{ color: 'var(--text-tertiary)' }}>{r.company_number}</span>
                        {r.address_snippet && <p className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{r.address_snippet}</p>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Company Name *', key: 'name', span: 2, ph: 'Acme Ltd' },
                { label: 'Sector', key: 'sector', type: 'select' },
                { label: 'Subsector', key: 'subsector', ph: 'SaaS, B2B, etc' },
                { label: 'Revenue', key: 'revenue', ph: '£2.5M' },
                { label: 'Employees', key: 'employees', ph: '45' },
                { label: 'Location', key: 'location', ph: 'London' },
                { label: 'Postcode', key: 'postcode', ph: 'EC2A 1NT' },
                { label: 'Website', key: 'website', span: 2, ph: 'acme.co.uk' },
                { label: 'Companies House #', key: 'companiesHouseNumber', ph: '12345678' },
                { label: 'Founded', key: 'incorporatedDate', ph: '2015-01-01' },
                { label: 'Owner Name', key: 'ownerName', ph: 'John Smith' },
                { label: 'Owner LinkedIn', key: 'ownerLinkedin', ph: 'linkedin.com/in/...' },
              ].map(f => (
                <div key={f.key} className={f.span === 2 ? 'col-span-2' : ''}>
                  <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>{f.label}</label>
                  {f.type === 'select' ? (
                    <select value={(form as any)[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} className="input text-[12px]">
                      {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : (
                    <input value={(form as any)[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} className="input text-[12px]" placeholder={f.ph} />
                  )}
                </div>
              ))}
              <div className="col-span-2">
                <label className="text-[10px] font-medium mb-0.5 block" style={{ color: 'var(--text-tertiary)' }}>Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="input text-[12px]" rows={2} style={{ resize: 'none' }} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-secondary text-[12px]">Cancel</button>
              <button onClick={add} disabled={!form.name.trim()} className="btn-primary text-[12px]">Add Company</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

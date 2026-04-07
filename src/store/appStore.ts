import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/* ── Types ── */
export type CompanyStatus = 'identified' | 'researched' | 'contacted' | 'engaged' | 'passed';
export type CompanySector = 'technology' | 'healthcare' | 'manufacturing' | 'services' | 'retail' | 'construction' | 'logistics' | 'education' | 'financial' | 'other';
export type IntermediaryType = 'broker' | 'accountant' | 'advisor' | 'lawyer' | 'bank' | 'network' | 'other';
export type EnrichmentSource = 'companies-house' | 'linkedin' | 'manual' | 'scraper' | 'csv-import';
export type PipelineStatus = 'idle' | 'running' | 'completed' | 'failed';

export interface Company {
  id: string;
  name: string;
  sector: CompanySector;
  subsector: string;
  status: CompanyStatus;
  revenue: string;
  employees: string;
  location: string;
  postcode: string;
  website: string;
  companiesHouseNumber: string;
  description: string;
  foundedYear: string;
  ownerName: string;
  ownerAge: string;
  ownerLinkedin: string;
  source: EnrichmentSource;
  intermediaryId: string;
  tags: string[];
  notes: string;
  enrichedAt: string;
  createdAt: string;
  score: number; // 0-100 attractiveness score
}

export interface Intermediary {
  id: string;
  name: string;
  type: IntermediaryType;
  firm: string;
  email: string;
  phone: string;
  linkedin: string;
  location: string;
  specialisms: string[];
  dealCount: number;
  lastContact: string;
  notes: string;
  createdAt: string;
}

export interface Pipeline {
  id: string;
  name: string;
  type: 'scraper' | 'csv-import' | 'api-enrichment' | 'manual-research';
  status: PipelineStatus;
  source: string;
  companiesFound: number;
  companiesEnriched: number;
  lastRun: string;
  schedule: string;
  config: Record<string, string>;
  createdAt: string;
}

export interface SectorMap {
  sector: CompanySector;
  count: number;
  avgRevenue: string;
  avgScore: number;
  topLocations: string[];
}

export interface ActivityLog {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
}

export interface Config {
  companiesHouseKey: string;
  openaiKey: string;
  defaultSectors: CompanySector[];
  targetRevenue: { min: string; max: string };
  targetEmployees: { min: string; max: string };
  targetLocations: string[];
}

interface AppState {
  companies: Company[];
  intermediaries: Intermediary[];
  pipelines: Pipeline[];
  logs: ActivityLog[];
  config: Config;
  addCompany: (c: Company) => void;
  updateCompany: (id: string, patch: Partial<Company>) => void;
  removeCompany: (id: string) => void;
  addIntermediary: (i: Intermediary) => void;
  updateIntermediary: (id: string, patch: Partial<Intermediary>) => void;
  removeIntermediary: (id: string) => void;
  addPipeline: (p: Pipeline) => void;
  updatePipeline: (id: string, patch: Partial<Pipeline>) => void;
  addLog: (l: ActivityLog) => void;
  updateConfig: (patch: Partial<Config>) => void;
  importCompanies: (companies: Company[]) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      companies: [],
      intermediaries: [],
      pipelines: [],
      logs: [],
      config: {
        companiesHouseKey: '',
        openaiKey: '',
        defaultSectors: ['technology', 'services', 'healthcare'],
        targetRevenue: { min: '1000000', max: '10000000' },
        targetEmployees: { min: '10', max: '100' },
        targetLocations: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol'],
      },

      addCompany: (c) => set((s) => ({ companies: [...s.companies, c] })),
      updateCompany: (id, patch) => set((s) => ({ companies: s.companies.map(c => c.id === id ? { ...c, ...patch } : c) })),
      removeCompany: (id) => set((s) => ({ companies: s.companies.filter(c => c.id !== id) })),

      addIntermediary: (i) => set((s) => ({ intermediaries: [...s.intermediaries, i] })),
      updateIntermediary: (id, patch) => set((s) => ({ intermediaries: s.intermediaries.map(i => i.id === id ? { ...i, ...patch } : i) })),
      removeIntermediary: (id) => set((s) => ({ intermediaries: s.intermediaries.filter(i => i.id !== id) })),

      addPipeline: (p) => set((s) => ({ pipelines: [...s.pipelines, p] })),
      updatePipeline: (id, patch) => set((s) => ({ pipelines: s.pipelines.map(p => p.id === id ? { ...p, ...patch } : p) })),

      addLog: (l) => set((s) => ({ logs: [l, ...s.logs].slice(0, 200) })),
      updateConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),
      importCompanies: (companies) => set((s) => ({ companies: [...s.companies, ...companies] })),
    }),
    { name: 'market-mapper-store' }
  )
);

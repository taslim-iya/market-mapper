import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/layouts/Layout';
import Dashboard from '@/pages/Dashboard';
import Companies from '@/pages/Companies';
import MarketMap from '@/pages/MarketMap';
import Intermediaries from '@/pages/Intermediaries';
import Pipelines from '@/pages/Pipelines';
import Enrichment from '@/pages/Enrichment';
import Settings from '@/pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="companies" element={<Companies />} />
          <Route path="map" element={<MarketMap />} />
          <Route path="intermediaries" element={<Intermediaries />} />
          <Route path="pipelines" element={<Pipelines />} />
          <Route path="enrichment" element={<Enrichment />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

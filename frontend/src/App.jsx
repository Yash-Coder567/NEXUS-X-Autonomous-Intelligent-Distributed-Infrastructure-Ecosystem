import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Topology from './pages/Topology';
import Routing from './pages/Routing';
import Security from './pages/Security';
import AIInsights from './pages/AIInsights';
import OSSimulator from './pages/OSSimulator';
import Blockchain from './pages/Blockchain';
import Network from './pages/Network';
import Analytics from './pages/Analytics';
import { api } from './services/api';
import { useStore } from './store/useStore';

function AppInit() {
  const setTopology = useStore(s => s.setTopology);
  useEffect(() => {
    api.getTopology().then(setTopology).catch(() => {});
  }, []);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInit />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/topology" element={<Topology />} />
          <Route path="/routing" element={<Routing />} />
          <Route path="/security" element={<Security />} />
          <Route path="/ai" element={<AIInsights />} />
          <Route path="/os" element={<OSSimulator />} />
          <Route path="/blockchain" element={<Blockchain />} />
          <Route path="/network" element={<Network />} />
          <Route path="/analytics" element={<Analytics />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

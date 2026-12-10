import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './store.jsx';
import Auth from './Auth.jsx';
import Layout from './Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Contracts from './pages/Contracts.jsx';
import ContractForm from './pages/ContractForm.jsx';
import ContractDetail from './pages/ContractDetail.jsx';
import Counterparties from './pages/Counterparties.jsx';
import Categories from './pages/Categories.jsx';
import Renewals from './pages/Renewals.jsx';
import Documents from './pages/Documents.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  const { user } = useApp();
  if (!user) return <Auth />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="contracts" element={<Contracts />} />
        <Route path="contracts/new" element={<ContractForm />} />
        <Route path="contracts/:id" element={<ContractDetail />} />
        <Route path="contracts/:id/edit" element={<ContractForm />} />
        <Route path="counterparties" element={<Counterparties />} />
        <Route path="categories" element={<Categories />} />
        <Route path="renewals" element={<Renewals />} />
        <Route path="documents" element={<Documents />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

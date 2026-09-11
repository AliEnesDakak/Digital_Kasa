import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import QuickOrder from './pages/QuickOrder';
import DailySession from './pages/DailySession';
import Reports from './pages/Reports';
import Orders from './pages/Orders';
import Stock from './pages/Stock';

import Register from './pages/Register';

import Settings from './pages/Settings';
import PrinterSettings from './pages/PrinterSettings';
import { initDbSync } from './services/dbSync';

export default function App() {
  useEffect(() => {
    initDbSync();
  }, []);
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="quick-order" element={<QuickOrder />} />
        <Route path="daily-session" element={<DailySession />} />
        <Route path="reports" element={<Reports />} />
        <Route path="orders" element={<Orders />} />
        <Route path="stock" element={<Stock />} />

        <Route path="register" element={<Register />} />

        <Route path="settings" element={<Settings />} />
        <Route path="printer-settings" element={<PrinterSettings />} />
      </Route>
    </Routes>
  );
}

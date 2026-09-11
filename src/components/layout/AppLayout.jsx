import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      <Header onToggleSidebar={() => setSidebarCollapsed(v => !v)} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar collapsed={sidebarCollapsed} />
        <main className="flex-1 overflow-hidden bg-surface-muted">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

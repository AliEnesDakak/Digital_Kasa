import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  Zap,
  ClipboardList,
  Sun,
  BarChart3,
  Package,
  Printer,
  Settings,
} from 'lucide-react';

const navGroups = [
  {
    items: [
      { to: '/', label: 'Ana sayfa', icon: LayoutDashboard },
    ],
  },
  {
    header: 'RESTORAN',
    items: [

      { to: '/register', label: 'Kasa', icon: Calculator },
      { to: '/quick-order', label: 'Hızlı sipariş', icon: Zap },
      { to: '/orders', label: 'Siparişler', icon: ClipboardList },
      { to: '/stock', label: 'Stok', icon: Package },
      { to: '/daily-session', label: 'Gün', icon: Sun },
    ],
  },
  {
    header: 'DİĞER',
    items: [
      { to: '/reports', label: 'Raporlar', icon: BarChart3 },
      { to: '/printer-settings', label: 'Yazıcı', icon: Printer },
      { to: '/settings', label: 'Ayarlar', icon: Settings },
    ],
  },
];

export default function Sidebar({ collapsed }) {
  return (
    <aside
      style={{ width: collapsed ? 0 : 220 }}
      className="bg-charcoal flex flex-col shrink-0 overflow-hidden transition-[width] duration-200 ease-in-out"
    >
      {/* Navigation */}
      <nav className="flex-1 py-2 overflow-y-auto scrollbar-hide min-w-[220px]">
        {navGroups.map((group, gi) => (
          <div key={gi} className="mb-1">
            {group.header && (
              <div className="px-4 pt-4 pb-1.5 text-[10px] font-bold tracking-[0.12em] text-charcoal-hover uppercase select-none whitespace-nowrap">
                {group.header}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 mx-2 px-3 h-9 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-charcoal-lighter text-white'
                        : 'text-gray-400 hover:bg-charcoal-light hover:text-gray-200'
                    }`
                  }
                >
                  <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer version badge */}
      <div className="px-4 py-3 border-t border-charcoal-lighter min-w-[220px]">
        <span className="text-[11px] text-gray-500 font-mono select-none whitespace-nowrap">
          Ally Cafe v1.0.0
        </span>
      </div>
    </aside>
  );
}

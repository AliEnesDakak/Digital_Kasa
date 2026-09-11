import { Zap, BarChart3, ClipboardList, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import useSessionStore from '../stores/sessionStore';
import useHistoryStore from '../stores/historyStore';
import { formatTLFull } from '../utils/formatCurrency';

export default function Dashboard() {
  const dailyTotals = useSessionStore(s => s.dailyTotals);
  const dailyOrderCount = useSessionStore(s => s.dailyOrderCount);
  const orders = useHistoryStore(s => s.orders);

  const totalSales = dailyTotals.cash + dailyTotals.creditCard + dailyTotals.accountTransfer + dailyTotals.other;

  // Today's orders
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter(o => new Date(o.createdAt) >= todayStart);

  const quickLinks = [
    { to: '/quick-order', label: 'Hızlı sipariş', icon: Zap, color: 'bg-pos-blue' },
    { to: '/orders', label: 'Siparişler', icon: ClipboardList, color: 'bg-pos-green' },
    { to: '/daily-session', label: 'Gün özeti', icon: Sun, color: 'bg-pos-orange' },
    { to: '/reports', label: 'Raporlar', icon: BarChart3, color: 'bg-charcoal' },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[900px] mx-auto p-5">
        <h2 className="text-[18px] font-extrabold text-text-primary mb-1">Ana sayfa</h2>
        <p className="text-[13px] text-text-muted mb-5">Hoş geldiniz. Bugünkü özet aşağıda.</p>

        {/* Summary row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Bugün Satış</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">{formatTLFull(totalSales)}</div>
          </div>
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Adisyon Sayısı</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">{dailyOrderCount}</div>
          </div>
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Ortalama</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">
              {dailyOrderCount > 0 ? formatTLFull(totalSales / dailyOrderCount) : '0,00 TL'}
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {quickLinks.map(link => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="flex flex-col items-center gap-2 p-4 bg-white border border-border rounded-xl hover:shadow-sm transition group"
              >
                <div className={`w-10 h-10 ${link.color} rounded-lg flex items-center justify-center`}>
                  <Icon size={20} className="text-white" />
                </div>
                <span className="text-[12px] font-bold text-text-primary group-hover:text-text-primary">
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Recent orders */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <span className="text-[13px] font-bold text-text-primary">Son siparişler</span>
          </div>
          {todayOrders.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-text-muted">Bugün henüz sipariş yok.</p>
            </div>
          ) : (
            <div>
              {todayOrders.slice(-10).reverse().map(order => (
                <div key={order.id} className="flex items-center justify-between px-4 py-2.5 border-b border-border last:border-0 hover:bg-surface-muted">
                  <div>
                    <span className="text-[12px] font-bold text-text-primary">#{order.id.slice(-6)}</span>
                    <span className="text-[11px] text-text-muted ml-2">
                      {new Date(order.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-[11px] text-text-muted ml-2">
                      {order.items.length} ürün
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-muted border border-border font-medium">
                      {order.paymentMethod}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums">{formatTLFull(order.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import useHistoryStore from '../stores/historyStore';
import { formatTLFull } from '../utils/formatCurrency';

export default function Orders() {
  const orders = useHistoryStore(s => s.orders);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, Nakit, Kredi Kartı

  const filtered = orders
    .filter(o => {
      if (filter !== 'all' && o.paymentMethod !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        return o.id.toLowerCase().includes(q) ||
          o.items.some(i => i.name.toLowerCase().includes(q));
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[900px] mx-auto p-5">
        <h2 className="text-[18px] font-extrabold text-text-primary mb-4">Siparişler</h2>

        {/* Search & filter bar */}
        <div className="flex items-center gap-2 mb-4">
          <div className="flex-1 flex items-center gap-2 px-3 h-9 bg-white border border-border rounded-lg">
            <Search size={15} className="text-text-muted" />
            <input
              type="text"
              placeholder="Sipariş ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 text-[13px] bg-transparent outline-none placeholder:text-text-muted"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 h-9 text-[13px] bg-white border border-border rounded-lg outline-none cursor-pointer"
          >
            <option value="all">Tümü</option>
            <option value="Nakit">Nakit</option>
            <option value="Kredi Kartı">Kredi Kartı</option>
          </select>
        </div>

        {/* Orders list */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-text-muted">Sipariş bulunamadı.</p>
            </div>
          ) : (
            <div>
              {/* Table header */}
              <div className="flex items-center px-4 py-2 border-b border-border bg-surface-muted text-[11px] font-bold text-text-muted uppercase">
                <div className="w-[100px]">Sipariş No</div>
                <div className="w-[140px]">Tarih</div>
                <div className="flex-1">Ürünler</div>
                <div className="w-[100px] text-center">Ödeme</div>
                <div className="w-[100px] text-right">Tutar</div>
              </div>
              {filtered.slice(0, 50).map(order => (
                <div key={order.id} className="flex items-center px-4 py-2.5 border-b border-border last:border-0 hover:bg-surface-muted">
                  <div className="w-[100px] text-[12px] font-bold">#{order.id.slice(-6)}</div>
                  <div className="w-[140px] text-[12px] text-text-muted">
                    {new Date(order.createdAt).toLocaleString('tr-TR', {
                      day: '2-digit', month: '2-digit', year: 'numeric',
                      hour: '2-digit', minute: '2-digit'
                    })}
                  </div>
                  <div className="flex-1 text-[12px] text-text-secondary truncate">
                    {order.items.map(i => `${i.name} ×${i.qty}`).join(', ')}
                  </div>
                  <div className="w-[100px] text-center">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-muted border border-border font-medium">
                      {order.paymentMethod}
                    </span>
                  </div>
                  <div className="w-[100px] text-right text-[13px] font-bold tabular-nums">
                    {formatTLFull(order.total)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="text-[11px] text-text-muted mt-2 text-right">
          Toplam: {filtered.length} sipariş
        </div>
      </div>
    </div>
  );
}

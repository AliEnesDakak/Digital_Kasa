import { useState } from 'react';
import { Search, Printer, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import useHistoryStore from '../stores/historyStore';
import usePrinterStore from '../stores/printerStore';
import { printReceipt } from '../services/printService';
import { formatTLFull } from '../utils/formatCurrency';
import { useDragScroll } from '../hooks/useDragScroll';

export default function Orders() {
  const orders = useHistoryStore((s) => s.orders);
  const printerStore = usePrinterStore();
  const pageScrollRef = useDragScroll({ direction: 'vertical' });

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, Nakit, Kredi Kartı
  const [printingOrderId, setPrintingOrderId] = useState(null);
  const [printFeedback, setPrintFeedback] = useState({}); // { [orderId]: 'success' | { error: string } }

  const filtered = orders
    .filter((o) => {
      if (filter !== 'all' && o.paymentMethod !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          o.id.toLowerCase().includes(q) ||
          o.items.some((i) => i.name.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handlePrintOrder = async (order, index) => {
    setPrintingOrderId(order.id);
    setPrintFeedback((prev) => ({ ...prev, [order.id]: null }));

    try {
      const config = printerStore.getConfig ? printerStore.getConfig() : printerStore;
      // Derive a friendly order number (e.g. from index or order id)
      const orderNumber = filtered.length - index || 1;

      const result = await printReceipt(order, orderNumber, config);

      if (result.success) {
        setPrintFeedback((prev) => ({ ...prev, [order.id]: 'success' }));
        setTimeout(() => {
          setPrintFeedback((prev) => {
            const copy = { ...prev };
            delete copy[order.id];
            return copy;
          });
        }, 3500);
      } else {
        setPrintFeedback((prev) => ({
          ...prev,
          [order.id]: { error: result.error || 'Yazdırılamadı' },
        }));
        setTimeout(() => {
          setPrintFeedback((prev) => {
            const copy = { ...prev };
            delete copy[order.id];
            return copy;
          });
        }, 6000);
      }
    } catch {
      setPrintFeedback((prev) => ({
        ...prev,
        [order.id]: { error: 'Yazıcıya ulaşılamadı' },
      }));
      setTimeout(() => {
        setPrintFeedback((prev) => {
          const copy = { ...prev };
          delete copy[order.id];
          return copy;
        });
      }, 6000);
    } finally {
      setPrintingOrderId(null);
    }
  };

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto scroll-smooth"
    >
      <div className="max-w-[1000px] mx-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[18px] font-extrabold text-text-primary">Siparişler</h2>
            <p className="text-[12px] text-text-muted mt-0.5">Geçmiş siparişler ve adisyon kayıtları</p>
          </div>
          <span className="text-[12px] font-bold bg-white border border-border px-3 py-1 rounded-lg text-text-secondary">
            Toplam: {filtered.length} sipariş
          </span>
        </div>

        {/* Search & filter bar */}
        <div className="flex items-center gap-2 mb-4">
          <div className="flex-1 flex items-center gap-2 px-3 h-9 bg-white border border-border rounded-lg shadow-2xs">
            <Search size={15} className="text-text-muted" />
            <input
              type="text"
              placeholder="Sipariş No veya ürün ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 text-[13px] bg-transparent outline-none placeholder:text-text-muted"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 h-9 text-[13px] bg-white border border-border rounded-lg outline-none cursor-pointer shadow-2xs font-medium"
          >
            <option value="all">Tüm Ödemeler</option>
            <option value="Nakit">Nakit</option>
            <option value="Kredi Kartı">Kredi Kartı</option>
          </select>
        </div>

        {/* Orders list */}
        <div className="bg-white border border-border rounded-xl overflow-hidden shadow-2xs">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13px] text-text-muted font-medium">Sipariş bulunamadı.</p>
            </div>
          ) : (
            <div>
              {/* Table header */}
              <div className="flex items-center px-4 py-2.5 border-b border-border bg-surface-muted text-[11px] font-bold text-text-muted uppercase tracking-wide">
                <div className="w-[90px]">Sipariş No</div>
                <div className="w-[140px]">Tarih</div>
                <div className="flex-1 px-2">Ürünler</div>
                <div className="w-[95px] text-center">Ödeme</div>
                <div className="w-[95px] text-right">Tutar</div>
                <div className="w-[125px] text-right">İşlem</div>
              </div>

              {filtered.slice(0, 100).map((order, idx) => {
                const isPrinting = printingOrderId === order.id;
                const feedback = printFeedback[order.id];

                return (
                  <div
                    key={order.id}
                    className="flex items-center px-4 py-3 border-b border-border last:border-0 hover:bg-gray-50/70 transition"
                  >
                    {/* Sipariş No */}
                    <div className="w-[90px] text-[12px] font-bold text-text-primary">
                      #{order.id.slice(-6)}
                    </div>

                    {/* Tarih */}
                    <div className="w-[140px] text-[12px] text-text-muted font-mono">
                      {new Date(order.createdAt).toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>

                    {/* Ürünler */}
                    <div className="flex-1 min-w-0 px-2 text-[12px] text-text-secondary leading-snug whitespace-normal break-words">
                      {order.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                    </div>

                    {/* Ödeme Yöntemi */}
                    <div className="w-[95px] text-center">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-muted border border-border font-bold text-text-secondary">
                        {order.paymentMethod}
                      </span>
                    </div>

                    {/* Tutar */}
                    <div className="w-[95px] text-right text-[13px] font-extrabold tabular-nums text-text-primary">
                      {formatTLFull(order.total)}
                    </div>

                    {/* Fiş Yazdır Butonu */}
                    <div className="w-[125px] flex flex-col items-end justify-center">
                      <button
                        type="button"
                        onClick={() => handlePrintOrder(order, idx)}
                        disabled={isPrinting}
                        className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-[11px] font-bold border transition shadow-2xs cursor-pointer active:scale-95 disabled:opacity-50 ${
                          feedback === 'success'
                            ? 'bg-emerald-50 text-pos-green border-emerald-200'
                            : feedback?.error
                              ? 'bg-rose-50 text-pos-red border-rose-200'
                              : 'bg-white text-text-secondary border-border hover:bg-charcoal hover:text-white hover:border-charcoal'
                        }`}
                        title="Bu sipariş için termal yazıcıdan fiş bas"
                      >
                        {isPrinting ? (
                          <>
                            <Loader2 size={13} className="animate-spin text-charcoal" />
                            <span>Yazdırılıyor</span>
                          </>
                        ) : feedback === 'success' ? (
                          <>
                            <CheckCircle size={13} className="text-pos-green" />
                            <span>Yazdırıldı</span>
                          </>
                        ) : (
                          <>
                            <Printer size={13} />
                            <span>Fiş Yazdır</span>
                          </>
                        )}
                      </button>

                      {feedback?.error && (
                        <span className="text-[9px] text-pos-red font-medium mt-0.5 text-right line-clamp-1">
                          {feedback.error}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { RotateCcw, CheckCircle, ShoppingBag, Banknote, CreditCard, Printer, AlertCircle, Loader2 } from 'lucide-react';
import useOrderStore from '../../stores/orderStore';
import useSessionStore from '../../stores/sessionStore';
import useHistoryStore from '../../stores/historyStore';
import useStockStore from '../../stores/stockStore';
import usePrinterStore from '../../stores/printerStore';
import { printReceipt } from '../../services/printService';
import { syncToServerNow } from '../../services/dbSync';
import CartItem from './CartItem';
import { formatTL } from '../../utils/formatCurrency';
import { useDragScroll } from '../../hooks/useDragScroll';

export default function ReceiptPanel() {
  const cartScrollRef = useDragScroll({ direction: 'vertical' });
  const {
    items,
    lastPayment,
    lastCompletedOrder,
    addItem,
    removeItem,
    incrementQty,
    decrementQty,
    clearOrder,
    processPayment,
    reopenLastOrder,
    dismissPayment,
  } = useOrderStore();

  const addSale = useSessionStore(s => s.addSale);
  const revertSale = useSessionStore(s => s.revertSale);
  const addOrder = useHistoryStore(s => s.addOrder);
  const decreaseStockBatch = useStockStore(s => s.decreaseStockBatch);
  const increaseStockBatch = useStockStore(s => s.increaseStockBatch);
  const printerStore = usePrinterStore();
  const { autoPrint } = printerStore;

  const [bulkMode, setBulkMode] = useState(false);
  const [printStatus, setPrintStatus] = useState(null); // null | 'printing' | 'success' | { error: string }

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  const handlePayment = async (method) => {
    const order = processPayment(method);
    if (order) {
      addSale(order.total, method);
      addOrder(order);
      // Satış sonrası stoktan anında düş
      decreaseStockBatch(order.items);
      // Sunucu ve Excel veritabanına anında kaydet
      syncToServerNow();

      // Otomatik fiş yazdırma
      if (autoPrint) {
        const orderNumber = useSessionStore.getState().dailyOrderCount;
        setPrintStatus('printing');
        try {
          const config = printerStore.getConfig ? printerStore.getConfig() : printerStore;
          const result = await printReceipt(order, orderNumber, config);
          if (result.success) {
            setPrintStatus('success');
            setTimeout(() => setPrintStatus(null), 3000);
          } else {
            setPrintStatus({ error: result.error });
            setTimeout(() => setPrintStatus(null), 6000);
          }
        } catch {
          setPrintStatus({ error: 'Yazıcıya bağlanılamadı' });
          setTimeout(() => setPrintStatus(null), 6000);
        }
      }
    }
  };

  const handleReopen = () => {
    if (lastCompletedOrder) {
      // Geri açılan siparişin stoğunu iade et
      increaseStockBatch(lastCompletedOrder.items);
      // Kasadaki satış toplamından düş
      revertSale(lastCompletedOrder.total, lastCompletedOrder.paymentMethod);
      // Siparişi sepete geri al
      reopenLastOrder();
      // Sunucu ve Excel dosyasını güncelle
      syncToServerNow();
    }
  };

  const handleReprint = async () => {
    if (!lastCompletedOrder) return;
    const orderNumber = useSessionStore.getState().dailyOrderCount || 1;
    setPrintStatus('printing');
    try {
      const config = printerStore.getConfig ? printerStore.getConfig() : printerStore;
      const result = await printReceipt(lastCompletedOrder, orderNumber, config);
      if (result.success) {
        setPrintStatus('success');
        setTimeout(() => setPrintStatus(null), 3000);
      } else {
        setPrintStatus({ error: result.error });
        setTimeout(() => setPrintStatus(null), 6000);
      }
    } catch {
      setPrintStatus({ error: 'Yazıcıya bağlanılamadı' });
      setTimeout(() => setPrintStatus(null), 6000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 h-11 border-b border-border bg-surface-muted shrink-0">
        <span className="text-[13px] font-bold text-text-primary">Adisyon</span>
        <label className="flex items-center gap-1.5 cursor-pointer select-none">
          <span className="text-[11px] text-text-muted font-medium">Toplu</span>
          <div
            onClick={() => setBulkMode(!bulkMode)}
            className={`relative w-8 h-[18px] rounded-full transition-colors cursor-pointer ${
              bulkMode ? 'bg-pos-blue' : 'bg-gray-300'
            }`}
          >
            <div
              className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow transition-transform ${
                bulkMode ? 'translate-x-[16px]' : 'translate-x-[2px]'
              }`}
            />
          </div>
        </label>
      </div>

      {/* Payment success banner */}
      {lastPayment && (
        <div className="mx-2 mt-2 p-2.5 bg-pos-green-light border border-green-200 rounded-xl shadow-2xs">
          <div className="flex items-center gap-1.5 text-pos-green">
            <CheckCircle size={15} />
            <span className="text-[12px] font-bold">
              ✔ {formatTL(lastPayment.total)} {lastPayment.method} ödeme alındı
            </span>
          </div>

          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-green-200/70">
            {/* Tekrar Fiş Yazdır Butonu */}
            <button
              type="button"
              onClick={handleReprint}
              disabled={printStatus === 'printing'}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 bg-charcoal text-white hover:bg-charcoal-light active:scale-95 text-[11px] font-bold rounded-lg transition cursor-pointer disabled:opacity-50 shadow-2xs"
              title="Bu sipariş için tekrar fiş çıkart (Mutfak / Müşteri nüshası)"
            >
              <Printer size={13} />
              Tekrar Fiş Yazdır
            </button>

            {/* Geri Aç Butonu */}
            <button
              type="button"
              onClick={handleReopen}
              className="flex items-center justify-center gap-1 py-1.5 px-2 bg-white text-pos-blue hover:bg-blue-50 border border-blue-200 active:scale-95 text-[11px] font-bold rounded-lg transition cursor-pointer shadow-2xs"
              title="Siparişi iptal edip sepete geri yükle"
            >
              <RotateCcw size={12} />
              Geri Aç
            </button>
          </div>
        </div>
      )}

      {/* Print status notification */}
      {printStatus && (
        <div className={`mx-2 mt-2 p-2 rounded-lg flex items-center gap-1.5 ${
          printStatus === 'printing'
            ? 'bg-blue-50 border border-blue-200 text-pos-blue'
            : printStatus === 'success'
              ? 'bg-pos-green-light border border-green-200 text-pos-green'
              : 'bg-pos-red-light border border-red-200 text-pos-red'
        }`}>
          {printStatus === 'printing' && (
            <><Loader2 size={13} className="animate-spin" /><span className="text-[11px] font-bold">Fiş yazdırılıyor...</span></>
          )}
          {printStatus === 'success' && (
            <><Printer size={13} /><span className="text-[11px] font-bold">Fiş yazdırıldı ✓</span></>
          )}
          {printStatus?.error && (
            <><AlertCircle size={13} /><span className="text-[11px] font-bold">Yazıcı hatası: {printStatus.error}</span></>
          )}
        </div>
      )}

      {/* Cart items or empty state */}
      <div
        ref={cartScrollRef}
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
        }}
        className="flex-1 overflow-y-auto scrollbar-hide scroll-smooth"
      >
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <ShoppingBag size={36} className="text-gray-300 mb-2" />
            <p className="text-[13px] text-text-muted font-medium">
              Bu masada adisyon yok
            </p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Sağdaki menüden ürün ekleyin
            </p>
          </div>
        ) : (
          <div>
            {items.map(item => (
              <CartItem
                key={item.id}
                item={item}
                onIncrement={incrementQty}
                onDecrement={decrementQty}
                onRemove={removeItem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer: total + payment buttons */}
      {items.length > 0 && (
        <div className="border-t border-border shrink-0">
          {/* Total */}
          <div className="flex items-center justify-between px-3 py-2.5 bg-surface-muted">
            <span className="text-[13px] font-bold text-text-secondary">TOPLAM</span>
            <span className="text-[18px] font-extrabold tabular-nums text-text-primary">
              {formatTL(total)}
            </span>
          </div>

          {/* Payment buttons */}
          <div className="flex gap-1.5 p-2">
            <button
              id="btn-pay-cash"
              onClick={() => handlePayment('Nakit')}
              className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-lg bg-pos-green text-white text-[13px] font-bold hover:brightness-110 transition"
            >
              <Banknote size={17} />
              Nakit
            </button>
            <button
              id="btn-pay-card"
              onClick={() => handlePayment('Kredi Kartı')}
              className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-lg bg-pos-blue text-white text-[13px] font-bold hover:brightness-110 transition"
            >
              <CreditCard size={17} />
              Kredi Kartı
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

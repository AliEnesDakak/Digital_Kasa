import { useState } from 'react';
import { Clock, Plus, Trash2, Search, X } from 'lucide-react';
import useSessionStore from '../stores/sessionStore';
import { useDragScroll } from '../hooks/useDragScroll';

// Native date formatting helpers (replaces date-fns)
const formatDateTimeTR = (date) =>
  new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);

const formatTimeTR = (date) =>
  new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(date);
import useHistoryStore from '../stores/historyStore';
import MetricCard from '../components/session/MetricCard';
import SessionTabs from '../components/session/SessionTabs';
import EndOfDay from '../components/session/EndOfDay';
import { formatTLFull } from '../utils/formatCurrency';

export default function DailySession() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const {
    sessionOpenedAt,
    isSessionOpen,
    dailyTotals,
    dailyOrderCount,
    openTabs,
    openTabsTotal,
    openSession,
    closeSession,
    expenses,
    addExpense,
    removeExpense,
  } = useSessionStore();

  const orders = useHistoryStore(s => s.orders);
  const [activeTab, setActiveTab] = useState('ozet');

  // Search states for lists
  const [ordersSearch, setOrdersSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');

  // Expense form state
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');

  const totalSales = dailyTotals.cash + dailyTotals.creditCard + dailyTotals.accountTransfer + dailyTotals.other;
  const totalExpenses = (expenses || []).reduce((sum, e) => sum + e.amount, 0);

  const formattedDate = (() => {
    try {
      return formatDateTimeTR(new Date(sessionOpenedAt));
    } catch {
      return sessionOpenedAt;
    }
  })();

  const handleCloseDay = () => {
    if (window.confirm('Gün sonu işlemini onaylıyor musunuz? Bu işlem geri alınamaz.')) {
      closeSession();
    }
  };

  const handleOpenDay = () => {
    openSession();
  };

  const handleAddExpense = () => {
    const desc = expenseDesc.trim();
    const amount = parseFloat(expenseAmount);
    if (!desc || isNaN(amount) || amount <= 0) return;
    addExpense(desc, amount);
    setExpenseDesc('');
    setExpenseAmount('');
  };

  const handleExpenseKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleAddExpense();
    }
  };

  // Get today's orders — use sessionOpenedAt so orders from the current session always show
  const sessionStart = new Date(sessionOpenedAt);
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  // Use whichever is earlier so we capture all relevant orders
  const filterStart = sessionStart < todayMidnight ? sessionStart : todayMidnight;
  const todayOrders = orders.filter(o => new Date(o.createdAt) >= filterStart);

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto scroll-smooth"
    >
      <div className="max-w-[900px] mx-auto p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[18px] font-extrabold text-text-primary">Gün Özeti</h2>
            <div className="flex items-center gap-1.5 mt-1 text-[12px] text-text-muted">
              <Clock size={13} />
              <span>Açılış: {formattedDate}</span>
            </div>
          </div>
          {!isSessionOpen && (
            <button
              onClick={handleOpenDay}
              className="px-4 h-9 bg-pos-green text-white text-[13px] font-bold rounded-lg hover:brightness-110 transition"
            >
              Yeni gün aç
            </button>
          )}
        </div>

        {/* Metric cards */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <MetricCard
            title="Masalarda açık adisyon"
            amount={openTabsTotal}
            subtitle={`Açık: ${openTabs} adisyon`}
            variant="orange"
          />
          <MetricCard
            title="Toplam satış"
            amount={totalSales}
            variant="green"
          >
            <div className="space-y-1 text-[11px] text-green-100">
              <div className="flex justify-between gap-4">
                <span>Nakit:</span>
                <span className="font-bold tabular-nums">{formatTLFull(dailyTotals.cash)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Kredi kartı:</span>
                <span className="font-bold tabular-nums">{formatTLFull(dailyTotals.creditCard)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Cariye aktarılan:</span>
                <span className="font-bold tabular-nums">{formatTLFull(dailyTotals.accountTransfer)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span>Diğer:</span>
                <span className="font-bold tabular-nums">{formatTLFull(dailyTotals.other)}</span>
              </div>
            </div>
          </MetricCard>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <SessionTabs activeTab={activeTab} onTabChange={setActiveTab}>
            {activeTab === 'ozet' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Toplam satış</span>
                  <span className="text-[13px] font-bold">{formatTLFull(totalSales)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Adisyon sayısı</span>
                  <span className="text-[13px] font-bold">{dailyOrderCount}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Nakit</span>
                  <span className="text-[13px] font-bold">{formatTLFull(dailyTotals.cash)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Kredi Kartı</span>
                  <span className="text-[13px] font-bold">{formatTLFull(dailyTotals.creditCard)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Ortalama adisyon</span>
                  <span className="text-[13px] font-bold">
                    {dailyOrderCount > 0 ? formatTLFull(totalSales / dailyOrderCount) : '0,00 TL'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-[13px] text-text-secondary">Toplam harcama</span>
                  <span className="text-[13px] font-bold text-red-500">{formatTLFull(totalExpenses)}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[13px] text-text-secondary font-bold">Net kazanç</span>
                  <span className="text-[13px] font-extrabold">
                    {formatTLFull(totalSales - totalExpenses)}
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'adisyonlar' && (
              <div>
                {todayOrders.length === 0 ? (
                  <p className="text-[13px] text-text-muted py-4 text-center">Bugün henüz adisyon yok.</p>
                ) : (
                  <div>
                    {/* Search bar for orders */}
                    <div className="flex items-center gap-2 px-3 h-8 mb-2.5 bg-gray-50 border border-border rounded-lg">
                      <Search size={14} className="text-text-muted shrink-0" />
                      <input
                        type="text"
                        value={ordersSearch}
                        onChange={(e) => setOrdersSearch(e.target.value)}
                        placeholder="Adisyon No veya ödeme ara..."
                        className="flex-1 text-[12px] bg-transparent outline-none placeholder:text-text-muted"
                      />
                      {ordersSearch && (
                        <button
                          type="button"
                          onClick={() => setOrdersSearch('')}
                          className="p-0.5 text-text-muted hover:text-text-primary"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      {todayOrders
                        .filter((order) => {
                          if (!ordersSearch.trim()) return true;
                          const q = ordersSearch.toLowerCase();
                          return (
                            order.id.toLowerCase().includes(q) ||
                            (order.paymentMethod || '').toLowerCase().includes(q) ||
                            (order.items || []).some((i) => i.name.toLowerCase().includes(q))
                          );
                        })
                        .map((order) => (
                          <div key={order.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface-muted">
                            <div>
                              <span className="text-[12px] font-bold text-text-primary">#{order.id.slice(-6)}</span>
                              <span className="text-[11px] text-text-muted ml-2">
                                {formatTimeTR(new Date(order.createdAt))}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-border font-medium">
                                {order.paymentMethod}
                              </span>
                              <span className="text-[13px] font-bold tabular-nums">{formatTLFull(order.total)}</span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'odemeler' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-pos-green" />
                    <span className="text-[13px]">Nakit</span>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{formatTLFull(dailyTotals.cash)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-pos-blue" />
                    <span className="text-[13px]">Kredi Kartı</span>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{formatTLFull(dailyTotals.creditCard)}</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-pos-orange" />
                    <span className="text-[13px]">Cariye</span>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{formatTLFull(dailyTotals.accountTransfer)}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                    <span className="text-[13px]">Diğer</span>
                  </div>
                  <span className="text-[13px] font-bold tabular-nums">{formatTLFull(dailyTotals.other)}</span>
                </div>
              </div>
            )}

            {activeTab === 'urun-raporu' && (
              <div>
                {todayOrders.length === 0 ? (
                  <p className="text-[13px] text-text-muted py-4 text-center">Bugün henüz satış yok.</p>
                ) : (
                  <div>
                    {/* Search bar for products report */}
                    <div className="flex items-center gap-2 px-3 h-8 mb-2.5 bg-gray-50 border border-border rounded-lg">
                      <Search size={14} className="text-text-muted shrink-0" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Satılan ürün ara..."
                        className="flex-1 text-[12px] bg-transparent outline-none placeholder:text-text-muted"
                      />
                      {productSearch && (
                        <button
                          type="button"
                          onClick={() => setProductSearch('')}
                          className="p-0.5 text-text-muted hover:text-text-primary"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      {(() => {
                        const productMap = {};
                        todayOrders.forEach(order => {
                          (order.items || []).forEach(item => {
                            const key = item.id || item.name;
                            if (productMap[key]) {
                              productMap[key].qty += item.qty;
                              productMap[key].total += item.price * item.qty;
                            } else {
                              productMap[key] = { name: item.name, qty: item.qty, total: item.price * item.qty };
                            }
                          });
                        });
                        return Object.values(productMap)
                          .filter(p => !productSearch.trim() || p.name.toLowerCase().includes(productSearch.toLowerCase()))
                          .sort((a, b) => b.qty - a.qty)
                          .map((p, i) => (
                            <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface-muted">
                              <div>
                                <span className="text-[12px] font-bold text-text-primary">{p.name}</span>
                                <span className="text-[11px] text-text-muted ml-2">×{p.qty}</span>
                              </div>
                              <span className="text-[13px] font-bold tabular-nums">{formatTLFull(p.total)}</span>
                            </div>
                          ));
                      })()}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'harcamalar' && (
              <div>
                {/* Expense add form */}
                {isSessionOpen && (
                  <div className="flex items-end gap-2 mb-4 pb-4 border-b border-border">
                    <div className="flex-1 min-w-0">
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Ne aldın?</label>
                      <input
                        type="text"
                        value={expenseDesc}
                        onChange={e => setExpenseDesc(e.target.value)}
                        onKeyDown={handleExpenseKeyDown}
                        placeholder="Örn: Süt, Peçete..."
                        className="w-full h-9 px-3 text-[13px] border border-border rounded-lg bg-surface-muted focus:outline-none focus:ring-2 focus:ring-pos-blue/30 focus:border-pos-blue transition"
                      />
                    </div>
                    <div className="w-[120px] shrink-0">
                      <label className="block text-[11px] font-bold text-text-muted mb-1">Tutar (₺)</label>
                      <input
                        type="number"
                        value={expenseAmount}
                        onChange={e => setExpenseAmount(e.target.value)}
                        onKeyDown={handleExpenseKeyDown}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        className="w-full h-9 px-3 text-[13px] border border-border rounded-lg bg-surface-muted focus:outline-none focus:ring-2 focus:ring-pos-blue/30 focus:border-pos-blue transition tabular-nums"
                      />
                    </div>
                    <button
                      onClick={handleAddExpense}
                      disabled={!expenseDesc.trim() || !expenseAmount || parseFloat(expenseAmount) <= 0}
                      className="h-9 px-3 bg-pos-blue text-white text-[12px] font-bold rounded-lg hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Plus size={14} />
                      Ekle
                    </button>
                  </div>
                )}

                {/* Search bar for expenses */}
                {expenses && expenses.length > 0 && (
                  <div className="flex items-center gap-2 px-3 h-8 mb-2.5 bg-gray-50 border border-border rounded-lg">
                    <Search size={14} className="text-text-muted shrink-0" />
                    <input
                      type="text"
                      value={expenseSearch}
                      onChange={(e) => setExpenseSearch(e.target.value)}
                      placeholder="Harcama ara..."
                      className="flex-1 text-[12px] bg-transparent outline-none placeholder:text-text-muted"
                    />
                    {expenseSearch && (
                      <button
                        type="button"
                        onClick={() => setExpenseSearch('')}
                        className="p-0.5 text-text-muted hover:text-text-primary"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                )}

                {/* Expense list */}
                {(!expenses || expenses.length === 0) ? (
                  <p className="text-[13px] text-text-muted py-4 text-center">Henüz harcama eklenmedi.</p>
                ) : (
                  <div className="space-y-1">
                    {expenses
                      .filter(e => !expenseSearch.trim() || e.description.toLowerCase().includes(expenseSearch.toLowerCase()))
                      .map(expense => (
                      <div key={expense.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-surface-muted group">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[12px] font-bold text-text-primary truncate">{expense.description}</span>
                          <span className="text-[11px] text-text-muted shrink-0">
                            {formatTimeTR(new Date(expense.createdAt))}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-bold tabular-nums text-red-500">
                            -{formatTLFull(expense.amount)}
                          </span>
                          {isSessionOpen && (
                            <button
                              onClick={() => removeExpense(expense.id)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg bg-pos-red-light text-pos-red hover:bg-pos-red hover:text-white active:scale-90 transition cursor-pointer"
                              title="Harcamayı sil"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Total */}
                    <div className="flex items-center justify-between py-2.5 px-3 mt-2 border-t border-border">
                      <span className="text-[13px] font-bold text-text-secondary">Toplam Harcama</span>
                      <span className="text-[14px] font-extrabold tabular-nums text-red-500">
                        -{formatTLFull(totalExpenses)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </SessionTabs>
        </div>

        {/* End of Day */}
        {isSessionOpen && (
          <EndOfDay orderCount={dailyOrderCount} onClose={handleCloseDay} />
        )}
      </div>
    </div>
  );
}

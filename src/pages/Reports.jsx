import { useState, useMemo } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import useHistoryStore from '../stores/historyStore';
import DateRangePicker from '../components/reports/DateRangePicker';
import SalesChart from '../components/reports/SalesChart';
import { formatTLFull } from '../utils/formatCurrency';
import { downloadExcelDatabase, syncToServerNow } from '../services/dbSync';
import { useDragScroll } from '../hooks/useDragScroll';

export default function Reports() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const getDailySalesSummary = useHistoryStore(s => s.getDailySalesSummary);
  const orders = useHistoryStore(s => s.orders);

  // Default date range: last 7 days
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const [startDate, setStartDate] = useState(weekAgo.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const chartData = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return getDailySalesSummary(Math.max(diffDays, 1));
  }, [startDate, endDate, getDailySalesSummary, orders]);

  const totalInRange = chartData.reduce((sum, d) => sum + d.total, 0);
  const totalOrders = chartData.reduce((sum, d) => sum + d.count, 0);

  const handleDownloadFullExcel = async () => {
    setIsExportingExcel(true);
    await syncToServerNow();
    downloadExcelDatabase();
    setIsExportingExcel(false);
  };

  const handleExport = () => {
    // Generate CSV
    let csv = 'Tarih,Satış (TL),Sipariş Sayısı\n';
    chartData.forEach(d => {
      csv += `${d.date},${d.total.toFixed(2)},${d.count}\n`;
    });
    csv += `\nToplam,${totalInRange.toFixed(2)},${totalOrders}\n`;

    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ally-cafe-rapor-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto select-none scroll-smooth"
    >
      <div className="max-w-[950px] mx-auto p-4 md:p-6 pb-20">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[20px] font-black text-text-primary">Raporlar & Analiz</h2>
            <p className="text-[12px] text-text-muted mt-0.5">Satış performansı, gelir-gider ve 90 günlük kasa analizleri</p>
          </div>

          <button
            onClick={handleDownloadFullExcel}
            disabled={isExportingExcel}
            title="90 günlük tüm satış, gelir, gider, stok ve analizleri içeren Excel dosyasını indir"
            className="h-11 px-4 flex items-center justify-center gap-2 bg-pos-green text-white text-[13px] font-bold rounded-xl shadow-xs hover:brightness-105 active:scale-95 transition cursor-pointer"
          >
            <FileSpreadsheet size={18} />
            <span>{isExportingExcel ? 'Hazırlanıyor...' : 'Tüm Verileri Excel İndir (90 Gün)'}</span>
          </button>
        </div>

        {/* Date range + export */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onStartChange={setStartDate}
            onEndChange={setEndDate}
          />
          <button
            id="btn-export"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3.5 h-10 bg-white border border-border hover:bg-gray-50 text-text-secondary text-[12px] font-bold rounded-xl shadow-xs active:scale-95 transition cursor-pointer"
          >
            <Download size={15} />
            Seçili Dönemi CSV İndir
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Toplam Satış</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">{formatTLFull(totalInRange)}</div>
          </div>
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Sipariş Sayısı</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">{totalOrders}</div>
          </div>
          <div className="bg-white border border-border rounded-xl p-4">
            <div className="text-[11px] font-bold text-text-muted uppercase">Ortalama Sipariş</div>
            <div className="text-[22px] font-extrabold tabular-nums mt-1">
              {totalOrders > 0 ? formatTLFull(totalInRange / totalOrders) : '0,00 TL'}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white border border-border rounded-xl p-4">
          <div className="text-[13px] font-bold text-text-primary mb-3">Satış Trendi</div>
          {chartData.length > 0 ? (
            <SalesChart data={chartData} />
          ) : (
            <div className="h-[320px] flex items-center justify-center text-[13px] text-text-muted">
              Seçili tarih aralığında veri yok.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Store, Database, Trash2, FileSpreadsheet, FolderOpen, RefreshCw, CheckCircle } from 'lucide-react';
import { downloadExcelDatabase, openDataFolder, syncToServerNow } from '../services/dbSync';
import { useDragScroll } from '../hooks/useDragScroll';

export default function Settings() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const [storeName, setStoreName] = useState('Ally Cafe');
  const [currency, setCurrency] = useState('TRY');
  const [syncStatus, setSyncStatus] = useState('');

  const handleManualSync = async () => {
    setSyncStatus('Senkronize ediliyor...');
    const res = await syncToServerNow();
    if (res?.success) {
      setSyncStatus('Veritabanı ve Excel dosyası başarıyla güncellendi.');
    } else {
      setSyncStatus('Hata: ' + (res?.error || 'Sunucuya bağlanılamadı'));
    }
    setTimeout(() => setSyncStatus(''), 4000);
  };

  const handleClearData = () => {
    if (window.confirm('Tüm verileri silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
      localStorage.clear();
      window.location.reload();
    }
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
      <div className="max-w-[650px] mx-auto p-4 md:p-6 pb-20">
        <h2 className="text-[20px] font-black text-text-primary mb-4">Ayarlar</h2>

        {/* Excel & File Database Section */}
        <div className="bg-white border border-border rounded-2xl overflow-hidden mb-4 shadow-xs">
          <div className="px-4 py-3 border-b border-border bg-surface-muted flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet size={16} className="text-pos-green" />
              <span className="text-[12px] font-black text-text-primary uppercase tracking-wide">
                Excel & Dosya Tabanlı Veritabanı
              </span>
            </div>
            <span className="text-[11px] font-bold text-pos-green bg-pos-green-light px-2 py-0.5 rounded-full">
              Kalıcı Dosya Aktif
            </span>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Tüm kasa verileriniz (Stok, Satış Geçmişi, Menü, Giderler) bilgisayarınızda kalıcı <strong>database.json</strong> ve doğrudan Microsoft Excel ile açılabilen çok sekmeli <strong>kasa_veritabani.xlsx</strong> dosyasına anlık kaydedilir.
            </p>

            {syncStatus && (
              <div className="p-2.5 bg-pos-blue/10 border border-pos-blue/20 text-pos-blue text-[12px] font-bold rounded-xl flex items-center gap-2">
                <CheckCircle size={15} />
                <span>{syncStatus}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                onClick={downloadExcelDatabase}
                className="h-11 px-3 flex items-center justify-center gap-2 bg-pos-green text-white text-[12px] font-bold rounded-xl shadow-xs hover:brightness-105 active:scale-95 transition cursor-pointer"
              >
                <FileSpreadsheet size={16} />
                <span>Excel İndir</span>
              </button>

              <button
                type="button"
                onClick={handleManualSync}
                className="h-11 px-3 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-text-primary text-[12px] font-bold rounded-xl active:scale-95 transition cursor-pointer"
              >
                <RefreshCw size={15} />
                <span>Şimdi Eşitle</span>
              </button>

              <button
                type="button"
                onClick={openDataFolder}
                className="h-11 px-3 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-text-primary text-[12px] font-bold rounded-xl active:scale-95 transition cursor-pointer"
              >
                <FolderOpen size={16} />
                <span>Klasörü Aç</span>
              </button>
            </div>
          </div>
        </div>

        {/* Store settings */}
        <div className="bg-white border border-border rounded-xl overflow-hidden mb-4">
          <div className="px-4 py-3 border-b border-border bg-surface-muted">
            <div className="flex items-center gap-2">
              <Store size={15} className="text-text-muted" />
              <span className="text-[12px] font-bold text-text-muted uppercase">İşletme Bilgileri</span>
            </div>
          </div>

          <div className="px-4 py-3 border-b border-border">
            <label className="text-[11px] font-bold text-text-muted uppercase">İşletme Adı</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full mt-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none focus:border-charcoal-lighter"
            />
          </div>

          <div className="px-4 py-3">
            <label className="text-[11px] font-bold text-text-muted uppercase">Para Birimi</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full mt-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none cursor-pointer"
            >
              <option value="TRY">Türk Lirası (TRY)</option>
              <option value="USD">US Dollar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
            </select>
          </div>
        </div>

        {/* Data management */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface-muted">
            <div className="flex items-center gap-2">
              <Database size={15} className="text-text-muted" />
              <span className="text-[12px] font-bold text-text-muted uppercase">Veri Yönetimi</span>
            </div>
          </div>

          <div className="px-4 py-3 border-b border-border">
            <div className="text-[13px] font-semibold text-text-primary">Otomatik veri temizliği</div>
            <div className="text-[11px] text-text-muted mt-0.5">90 günden eski kayıtlar otomatik olarak silinir.</div>
            <div className="mt-2 flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-pos-green" />
              <span className="text-[11px] text-pos-green font-medium">Aktif</span>
            </div>
          </div>

          <div className="px-4 py-3">
            <button
              onClick={handleClearData}
              className="flex items-center gap-1.5 px-4 h-9 bg-pos-red text-white text-[13px] font-bold rounded-lg hover:brightness-110 transition"
            >
              <Trash2 size={15} />
              Tüm verileri sil
            </button>
            <div className="text-[11px] text-text-muted mt-1.5">Bu işlem geri alınamaz.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

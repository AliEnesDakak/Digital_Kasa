import { Printer as PrinterIcon, Wifi, WifiOff, RefreshCw, ChevronDown, CheckCircle, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import usePrinterStore from '../stores/printerStore';
import { testPrint, fetchPrinters } from '../services/printService';

export default function PrinterSettings() {
  const {
    printerName, setPrinterName,
    autoPrint, setAutoPrint,
    backendUrl, setBackendUrl,
    storeName, setStoreName,
    paperWidth, setPaperWidth,
  } = usePrinterStore();

  const [testResult, setTestResult] = useState(null);    // null | 'testing' | 'success' | { error: string }
  const [availablePrinters, setAvailablePrinters] = useState([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [serverStatus, setServerStatus] = useState('unknown'); // 'unknown' | 'online' | 'offline'

  // Check server status & load printers on mount
  useEffect(() => {
    checkServerStatus();
    loadPrinters();
  }, [backendUrl]);

  const checkServerStatus = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/health`, { signal: AbortSignal.timeout(3000) });
      setServerStatus(res.ok ? 'online' : 'offline');
    } catch {
      setServerStatus('offline');
    }
  };

  const loadPrinters = async () => {
    setLoadingPrinters(true);
    const printers = await fetchPrinters(backendUrl);
    setAvailablePrinters(printers);
    setLoadingPrinters(false);
  };

  const handleTest = async () => {
    setTestResult('testing');
    const result = await testPrint({ backendUrl, printerName, storeName, paperWidth });
    if (result.success) {
      setTestResult('success');
      setTimeout(() => setTestResult(null), 4000);
    } else {
      setTestResult({ error: result.error });
      setTimeout(() => setTestResult(null), 8000);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[600px] mx-auto p-5">
        <h2 className="text-[18px] font-extrabold text-text-primary mb-1">Yazıcı Ayarları</h2>
        <p className="text-[12px] text-text-muted mb-4">USB termal fiş yazıcısı yapılandırması</p>

        {/* Server status card */}
        <div className={`flex items-center gap-3 p-3.5 mb-4 rounded-xl border ${
          serverStatus === 'online'
            ? 'bg-pos-green-light border-green-200'
            : serverStatus === 'offline'
              ? 'bg-pos-red-light border-red-200'
              : 'bg-gray-50 border-border'
        }`}>
          {serverStatus === 'online' ? (
            <Wifi size={18} className="text-pos-green shrink-0" />
          ) : (
            <WifiOff size={18} className={serverStatus === 'offline' ? 'text-pos-red' : 'text-text-muted'} />
          )}
          <div className="flex-1 min-w-0">
            <div className={`text-[13px] font-bold ${
              serverStatus === 'online' ? 'text-pos-green' : serverStatus === 'offline' ? 'text-pos-red' : 'text-text-secondary'
            }`}>
              {serverStatus === 'online' ? 'Print Server çalışıyor' : serverStatus === 'offline' ? 'Print Server kapalı' : 'Kontrol ediliyor...'}
            </div>
            <div className="text-[11px] text-text-muted">{backendUrl}</div>
          </div>
          <button
            onClick={() => { checkServerStatus(); loadPrinters(); }}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/60 hover:bg-white transition"
          >
            <RefreshCw size={14} className="text-text-muted" />
          </button>
        </div>

        {/* Printer settings card */}
        <div className="bg-white border border-border rounded-xl overflow-hidden mb-4">
          {/* Printer name */}
          <div className="px-4 py-3 border-b border-border">
            <label className="text-[11px] font-bold text-text-muted uppercase">Yazıcı Adı (Windows Kuyruk Adı)</label>
            <div className="flex items-center gap-2 mt-1">
              {availablePrinters.length > 0 ? (
                <select
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  className="flex-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none cursor-pointer focus:border-charcoal-lighter"
                >
                  {!availablePrinters.includes(printerName) && (
                    <option value={printerName}>{printerName} (elle girildi)</option>
                  )}
                  {availablePrinters.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  placeholder="Örn: POS80"
                  className="flex-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none focus:border-charcoal-lighter"
                />
              )}
              <button
                onClick={loadPrinters}
                disabled={loadingPrinters}
                className="h-9 px-3 text-[11px] font-bold bg-gray-100 text-text-muted rounded-lg hover:bg-gray-200 transition flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw size={12} className={loadingPrinters ? 'animate-spin' : ''} />
                {loadingPrinters ? 'Arıyor...' : 'Yazıcıları bul'}
              </button>
            </div>
            <div className="text-[10px] text-text-muted mt-1.5">
              Windows Ayarlar → Yazıcılar bölümündeki yazıcı adını girin veya listeden seçin
            </div>
          </div>

          {/* Store name for receipt */}
          <div className="px-4 py-3 border-b border-border">
            <label className="text-[11px] font-bold text-text-muted uppercase">Fiş Başlığı (İşletme Adı)</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full mt-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none focus:border-charcoal-lighter"
            />
          </div>

          {/* Paper width */}
          <div className="px-4 py-3 border-b border-border">
            <label className="text-[11px] font-bold text-text-muted uppercase">Kağıt Genişliği</label>
            <select
              value={paperWidth}
              onChange={(e) => setPaperWidth(Number(e.target.value))}
              className="w-full mt-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none cursor-pointer focus:border-charcoal-lighter"
            >
              <option value={48}>80mm (48 karakter)</option>
              <option value={32}>58mm (32 karakter)</option>
            </select>
          </div>

          {/* Auto-print toggle */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
            <div>
              <div className="text-[13px] font-semibold text-text-primary">Otomatik yazdır</div>
              <div className="text-[11px] text-text-muted mt-0.5">Ödeme sonrası fiş otomatik yazdırılsın</div>
            </div>
            <div
              onClick={() => setAutoPrint(!autoPrint)}
              className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${autoPrint ? 'bg-pos-green' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${autoPrint ? 'translate-x-[21px]' : 'translate-x-[3px]'}`} />
            </div>
          </div>

          {/* Backend URL (advanced) */}
          <div className="px-4 py-3">
            <label className="text-[11px] font-bold text-text-muted uppercase">Print Server URL</label>
            <input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              className="w-full mt-1 px-3 h-9 text-[13px] border border-border rounded-lg outline-none focus:border-charcoal-lighter font-mono"
            />
            <div className="text-[10px] text-text-muted mt-1">Varsayılan: http://localhost:3001</div>
          </div>
        </div>

        {/* Test print card */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-surface-muted">
            <span className="text-[12px] font-bold text-text-muted uppercase">Yazıcı Testi</span>
          </div>
          <div className="px-4 py-3">
            <button
              onClick={handleTest}
              disabled={testResult === 'testing'}
              className="flex items-center gap-1.5 px-4 h-9 bg-charcoal text-white text-[13px] font-bold rounded-lg hover:bg-charcoal-light transition disabled:opacity-50"
            >
              {testResult === 'testing' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Test ediliyor...
                </>
              ) : (
                <>
                  <PrinterIcon size={15} />
                  Test yazdır
                </>
              )}
            </button>

            {testResult === 'success' && (
              <div className="mt-2.5 p-2.5 bg-pos-green-light rounded-lg flex items-center gap-1.5 text-pos-green">
                <CheckCircle size={14} />
                <span className="text-[12px] font-bold">Yazıcıya bağlantı başarılı — test fişi yazdırıldı.</span>
              </div>
            )}

            {testResult?.error && (
              <div className="mt-2.5 p-2.5 bg-pos-red-light rounded-lg flex items-start gap-1.5 text-pos-red">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <div>
                  <span className="text-[12px] font-bold block">Yazıcıya bağlanılamadı</span>
                  <span className="text-[11px] block mt-0.5 opacity-80">{testResult.error}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

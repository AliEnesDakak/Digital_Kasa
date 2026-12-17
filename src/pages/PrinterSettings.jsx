import { useState, useEffect } from 'react';
import {
  Printer,
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Save,
  FileText,
  Scissors,
  Calendar,
  Hash,
  CreditCard,
  Type,
  Sliders,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import usePrinterStore from '../stores/printerStore';
import {
  testPrint,
  fetchPrinters,
  savePrinterSettingsApi,
  fetchPrinterSettings,
} from '../services/printService';
import { useDragScroll } from '../hooks/useDragScroll';

// Helper component for granular font selection
function FontSelector({ label, description, value, onChange, options = ['normal', 'bold', 'double_height', 'double'] }) {
  const labels = {
    normal: 'Normal',
    bold: 'Kalın',
    double_height: 'Büyük (2x Boy)',
    double: 'Çok Büyük (2x En & Boy)',
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b border-border/50 last:border-0">
      <div>
        <div className="text-[12px] font-bold text-text-primary">{label}</div>
        {description && <div className="text-[10px] text-text-muted">{description}</div>}
      </div>
      <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg shrink-0 flex-wrap">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-2 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
              value === opt
                ? 'bg-charcoal text-white shadow-2xs'
                : 'text-text-muted hover:text-text-primary hover:bg-gray-200/70'
            }`}
          >
            {labels[opt] || opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function PrinterSettings() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const {
    printerName, setPrinterName,
    storeName, setStoreName,
    footerMessage, setFooterMessage,
    itemFontSize, setItemFontSize,
    paperWidth, setPaperWidth,
    showOrderNumber, setShowOrderNumber,
    showDateTime, setShowDateTime,
    showPaymentMethod, setShowPaymentMethod,
    autoCut, setAutoCut,
    autoPrint, setAutoPrint,
    backendUrl, setBackendUrl,

    // Granular item font states & setters
    headerFont, setHeaderFont,
    orderNumberFont, setOrderNumberFont,
    dateTimeFont, setDateTimeFont,
    itemFont, setItemFont,
    totalFont, setTotalFont,
    paymentFont, setPaymentFont,
    footerFont, setFooterFont,

    setSettings,
    resetDefaults,
    getConfig,
  } = usePrinterStore();

  const [availablePrinters, setAvailablePrinters] = useState([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [serverStatus, setServerStatus] = useState('unknown'); // 'unknown' | 'online' | 'offline'
  const [testResult, setTestResult] = useState(null); // null | 'testing' | 'success' | { error: string }
  const [saveStatus, setSaveStatus] = useState(null); // null | 'saving' | 'saved' | { error: string }

  // Load server status, printers, and settings on mount
  useEffect(() => {
    checkServerStatus();
    loadPrinters();
    loadServerSettings();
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

  const loadServerSettings = async () => {
    const serverConfig = await fetchPrinterSettings(backendUrl);
    if (serverConfig) {
      setSettings(serverConfig);
    }
  };

  // Save settings to backend and local storage
  const handleSave = async () => {
    setSaveStatus('saving');
    const config = getConfig();
    const result = await savePrinterSettingsApi(backendUrl, config);
    if (result && result.success !== false) {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 3500);
    } else {
      setSaveStatus({ error: result?.error || 'Ayarlar kaydedilemedi' });
      setTimeout(() => setSaveStatus(null), 6000);
    }
  };

  // Send physical test print
  const handleTestPrint = async () => {
    setTestResult('testing');
    const config = getConfig();
    const result = await testPrint(config);
    if (result.success) {
      setTestResult('success');
      setTimeout(() => setTestResult(null), 4000);
    } else {
      setTestResult({ error: result.error || 'Test fişi yazdırılamadı' });
      setTimeout(() => setTestResult(null), 8000);
    }
  };

  // Live preview helpers
  const widthChars = Number(paperWidth) === 32 ? 32 : 48;
  const doubleSeparator = '='.repeat(widthChars);
  const singleSeparator = '-'.repeat(widthChars);

  // Current preview timestamp
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeFormatted = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  // Sample items for preview
  const sampleItems = [
    { name: 'Filtre Kahve', qty: 2, unitPrice: 45.0, total: 90.0 },
    { name: 'San Sebastian Cheesecake', qty: 1, unitPrice: 85.0, total: 85.0 },
    { name: 'Maden Suyu', qty: 1, unitPrice: 15.0, total: 15.0 },
  ];
  const sampleTotal = sampleItems.reduce((acc, i) => acc + i.total, 0);

  // Helper for font styles in preview
  const getFontClass = (fontType) => {
    switch (fontType) {
      case 'double': // 2x width + 2x height
        return 'text-[17px] sm:text-[18px] font-black tracking-wide leading-tight text-neutral-950';
      case 'double_height': // 2x height
        return 'text-[15px] sm:text-[16px] font-black tracking-tight leading-tight text-neutral-950';
      case 'bold': // normal + bold
        return 'text-[12px] font-black tracking-tight leading-snug text-neutral-900';
      case 'normal':
      default:
        return 'text-[12px] font-medium tracking-tight leading-snug text-neutral-800';
    }
  };

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto bg-surface-muted scroll-smooth"
    >
      <div className="max-w-[1240px] mx-auto p-4 sm:p-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-charcoal text-white flex items-center justify-center shadow-xs">
                <Printer size={18} />
              </div>
              <h1 className="text-[20px] font-extrabold text-text-primary tracking-tight">
                Yazıcı Ayarları & Fiş Şablonu
              </h1>
            </div>
            <p className="text-[12px] text-text-muted mt-1">
              Fiş üzerindeki her bir maddenin fontunu özelleştirin ve USB termal yazıcıdan çıktı alın
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saveStatus === 'saving'}
              className="flex items-center gap-1.5 px-4 h-9 bg-pos-green text-white text-[13px] font-bold rounded-lg hover:bg-emerald-600 transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {saveStatus === 'saving' ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Kaydediliyor...
                </>
              ) : (
                <>
                  <Save size={15} />
                  Ayarları Kaydet
                </>
              )}
            </button>

            <button
              onClick={handleTestPrint}
              disabled={testResult === 'testing'}
              className="flex items-center gap-1.5 px-4 h-9 bg-charcoal text-white text-[13px] font-bold rounded-lg hover:bg-charcoal-light transition shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {testResult === 'testing' ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Yazdırılıyor...
                </>
              ) : (
                <>
                  <Printer size={15} />
                  Test Fişi Yazdır
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status Alerts */}
        {saveStatus === 'saved' && (
          <div className="mb-4 p-3 bg-pos-green-light border border-green-200 rounded-xl flex items-center gap-2 text-pos-green text-[13px] font-bold animate-in fade-in">
            <CheckCircle size={16} />
            <span>Fiş ayarları ve font seçimleri başarıyla kaydedildi!</span>
          </div>
        )}

        {saveStatus?.error && (
          <div className="mb-4 p-3 bg-pos-red-light border border-red-200 rounded-xl flex items-center gap-2 text-pos-red text-[13px] font-bold">
            <AlertCircle size={16} />
            <span>{saveStatus.error}</span>
          </div>
        )}

        {testResult === 'success' && (
          <div className="mb-4 p-3 bg-pos-green-light border border-green-200 rounded-xl flex items-center gap-2 text-pos-green text-[13px] font-bold animate-in fade-in">
            <CheckCircle size={16} />
            <span>Test fişi USB yazıcıya başarıyla iletildi!</span>
          </div>
        )}

        {testResult?.error && (
          <div className="mb-4 p-3 bg-pos-red-light border border-red-200 rounded-xl flex items-start gap-2 text-pos-red text-[13px] font-bold">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <span>Yazıcıya gönderilemedi:</span>
              <span className="block text-[11px] font-normal opacity-90 mt-0.5">{testResult.error}</span>
            </div>
          </div>
        )}

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ======================================================== */}
          {/* SOL TARAF: ÖZELLEŞTİRME FORMU (AYARLAR)                  */}
          {/* ======================================================== */}
          <div className="lg:col-span-7 space-y-4">
            {/* Sunucu Durumu Kartı */}
            <div className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
              serverStatus === 'online'
                ? 'bg-emerald-50/70 border-emerald-200'
                : serverStatus === 'offline'
                  ? 'bg-rose-50/70 border-rose-200'
                  : 'bg-white border-border'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  serverStatus === 'online' ? 'bg-emerald-100 text-pos-green' : 'bg-rose-100 text-pos-red'
                }`}>
                  {serverStatus === 'online' ? <Wifi size={18} /> : <WifiOff size={18} />}
                </div>
                <div>
                  <div className={`text-[13px] font-bold ${
                    serverStatus === 'online' ? 'text-pos-green' : 'text-pos-red'
                  }`}>
                    {serverStatus === 'online' ? 'Yazıcı Sunucusu (Print Server) Aktif' : 'Yazıcı Sunucusu Bağlantısı Yok'}
                  </div>
                  <div className="text-[11px] text-text-muted font-mono">{backendUrl}</div>
                </div>
              </div>
              <button
                onClick={() => { checkServerStatus(); loadPrinters(); }}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-border/60 hover:bg-gray-50 text-text-muted hover:text-text-primary transition"
                title="Sunucu durumunu yenile"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {/* Bölüm 1: Fiş Maddelerine Özel Font Boyutu Ayarları */}
            <div className="bg-white border border-border rounded-xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <Type size={16} className="text-charcoal" />
                  <h3 className="text-[13px] font-extrabold text-text-primary uppercase tracking-wide">
                    Fiş Maddeleri Font & Boyut Ayarları
                  </h3>
                </div>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  Canlı Simülasyon
                </span>
              </div>

              <div className="space-y-1">
                {/* 1. İşletme Başlığı Fontu */}
                <FontSelector
                  label="1. İşletme Başlığı Fontu"
                  description="Fişin en tepesindeki dükkan adı"
                  value={headerFont || 'double'}
                  onChange={setHeaderFont}
                  options={['normal', 'bold', 'double_height', 'double']}
                />

                {/* 2. Sipariş No Fontu */}
                <FontSelector
                  label="2. Sipariş Numarası Fontu"
                  description="En üstte yer alan sıra/adisyon numarası"
                  value={orderNumberFont || 'bold'}
                  onChange={setOrderNumberFont}
                  options={['normal', 'bold', 'double_height', 'double']}
                />

                {/* 3. Tarih & Saat Fontu */}
                <FontSelector
                  label="3. Tarih ve Saat Fontu"
                  description="Başlık altındaki tarih ve saat bilgisi"
                  value={dateTimeFont || 'normal'}
                  onChange={setDateTimeFont}
                  options={['normal', 'bold', 'double_height']}
                />

                {/* 4. Ürün Listesi Fontu */}
                <FontSelector
                  label="4. Ürünler Listesi Fontu"
                  description="Siparişteki ürün adları ve adet/fiyat satırları"
                  value={itemFont || 'double'}
                  onChange={setItemFont}
                  options={['normal', 'bold', 'double_height', 'double']}
                />

                {/* 5. Toplam Tutarı Fontu */}
                <FontSelector
                  label="5. Toplam Tutarı Fontu"
                  description="Fişteki TOPLAM satırı ve toplam tutar"
                  value={totalFont || 'double_height'}
                  onChange={setTotalFont}
                  options={['normal', 'bold', 'double_height', 'double']}
                />

                {/* 6. Ödeme Yöntemi Fontu */}
                <FontSelector
                  label="6. Ödeme Yöntemi Fontu"
                  description="Toplam altındaki ODEME (Nakit / Kredi Kartı) yazısı"
                  value={paymentFont || 'normal'}
                  onChange={setPaymentFont}
                  options={['normal', 'bold', 'double_height']}
                />

                {/* 7. Kapanış Mesajı Fontu */}
                <FontSelector
                  label="7. Alt Bilgi / Kapanış Mesajı Fontu"
                  description="En alttaki teşekkür / iyi günler mesajı"
                  value={footerFont || 'normal'}
                  onChange={setFooterFont}
                  options={['normal', 'bold', 'double_height', 'double']}
                />
              </div>
            </div>

            {/* Bölüm 2: Fiş Metin Alanları */}
            <div className="bg-white border border-border rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                <FileText size={16} className="text-charcoal" />
                <h3 className="text-[13px] font-extrabold text-text-primary uppercase tracking-wide">
                  Fiş Metin İçerikleri
                </h3>
              </div>

              <div className="space-y-3.5">
                {/* İşletme Başlığı */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    İşletme Başlığı (Metin)
                  </label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Örn: ALLY CAFE"
                    className="w-full px-3 h-9 text-[13px] font-semibold bg-gray-50/50 border border-border rounded-lg outline-none focus:border-charcoal focus:bg-white transition"
                  />
                </div>

                {/* Alt Bilgi / Kapanış Mesajı */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Alt Bilgi / Kapanış Mesajı (Metin)
                  </label>
                  <input
                    type="text"
                    value={footerMessage}
                    onChange={(e) => setFooterMessage(e.target.value)}
                    placeholder="Örn: Tesekkur ederiz!"
                    className="w-full px-3 h-9 text-[13px] font-semibold bg-gray-50/50 border border-border rounded-lg outline-none focus:border-charcoal focus:bg-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Bölüm 3: Aç/Kapat Alanları (Checkbox / Switch) */}
            <div className="bg-white border border-border rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                <Sliders size={16} className="text-charcoal" />
                <h3 className="text-[13px] font-extrabold text-text-primary uppercase tracking-wide">
                  Fiş Gösterim ve Kesme Alanları
                </h3>
              </div>

              <div className="divide-y divide-border/60">
                {/* Sipariş No Göster/Gizle */}
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted">
                      <Hash size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-primary">Sipariş Numarası</div>
                      <div className="text-[11px] text-text-muted">Fişin en üstünde sola yaslı (Siparis No: 4)</div>
                    </div>
                  </div>
                  <div
                    onClick={() => setShowOrderNumber(!showOrderNumber)}
                    className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${
                      showOrderNumber ? 'bg-pos-green' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${
                        showOrderNumber ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </div>
                </div>

                {/* Tarih ve Saat Göster/Gizle */}
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted">
                      <Calendar size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-primary">Tarih & Saat</div>
                      <div className="text-[11px] text-text-muted">İşletme başlığı altında tarih ve saati yazdırır</div>
                    </div>
                  </div>
                  <div
                    onClick={() => setShowDateTime(!showDateTime)}
                    className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${
                      showDateTime ? 'bg-pos-green' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${
                        showDateTime ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </div>
                </div>

                {/* Ödeme Yöntemi Göster/Gizle */}
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted">
                      <CreditCard size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-primary">Ödeme Yöntemi</div>
                      <div className="text-[11px] text-text-muted">Toplam tutarın altında ödeme türünü gösterir (Nakit/Kart)</div>
                    </div>
                  </div>
                  <div
                    onClick={() => setShowPaymentMethod(!showPaymentMethod)}
                    className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${
                      showPaymentMethod ? 'bg-pos-green' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${
                        showPaymentMethod ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </div>
                </div>

                {/* Fiş Sonunda Otomatik Kağıt Kes (Auto Cut) */}
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted">
                      <Scissors size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-primary">Otomatik Kağıt Kesme (Auto Cut)</div>
                      <div className="text-[11px] text-text-muted">Fiş bittiğinde ESC/POS bıçak kesme komutu gönderir (GS V 66 0)</div>
                    </div>
                  </div>
                  <div
                    onClick={() => setAutoCut(!autoCut)}
                    className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${
                      autoCut ? 'bg-pos-green' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${
                        autoCut ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </div>
                </div>

                {/* Satış Sonrası Otomatik Yazdır */}
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted">
                      <Printer size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-text-primary">Satış Sonrası Otomatik Yazdır</div>
                      <div className="text-[11px] text-text-muted">Kasa ekranında ödeme alındığı anda fişi otomatik basar</div>
                    </div>
                  </div>
                  <div
                    onClick={() => setAutoPrint(!autoPrint)}
                    className={`relative w-10 h-[22px] rounded-full cursor-pointer transition-colors ${
                      autoPrint ? 'bg-pos-green' : 'bg-gray-300'
                    }`}
                  >
                    <div
                      className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white shadow transition-transform ${
                        autoPrint ? 'translate-x-[21px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bölüm 4: Donanım & Yazıcı Yapılandırması */}
            <div className="bg-white border border-border rounded-xl p-4 shadow-2xs">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                <Printer size={16} className="text-charcoal" />
                <h3 className="text-[13px] font-extrabold text-text-primary uppercase tracking-wide">
                  Donanım & Yazıcı Bağlantısı
                </h3>
              </div>

              <div className="space-y-3.5">
                {/* Yazıcı Adı */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Yazıcı Adı (Windows Yazıcı Kuyruğu)
                  </label>
                  <div className="flex items-center gap-2">
                    {availablePrinters.length > 0 ? (
                      <select
                        value={printerName}
                        onChange={(e) => setPrinterName(e.target.value)}
                        className="flex-1 px-3 h-9 text-[13px] bg-gray-50/50 border border-border rounded-lg outline-none cursor-pointer focus:border-charcoal focus:bg-white transition"
                      >
                        {!availablePrinters.includes(printerName) && (
                          <option value={printerName}>{printerName} (elle girildi)</option>
                        )}
                        {availablePrinters.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={printerName}
                        onChange={(e) => setPrinterName(e.target.value)}
                        placeholder="Örn: POS80 veya XP-80C"
                        className="flex-1 px-3 h-9 text-[13px] bg-gray-50/50 border border-border rounded-lg outline-none focus:border-charcoal focus:bg-white transition font-mono"
                      />
                    )}
                    <button
                      onClick={loadPrinters}
                      disabled={loadingPrinters}
                      className="h-9 px-3 text-[11px] font-bold bg-gray-100 hover:bg-gray-200 text-text-secondary rounded-lg transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw size={12} className={loadingPrinters ? 'animate-spin' : ''} />
                      {loadingPrinters ? 'Aranıyor...' : 'Yazıcıları Bul'}
                    </button>
                  </div>
                  <span className="text-[10px] text-text-muted mt-1 block">
                    Windows Ayarlar → Aygıtlar ve Yazıcılar ekranındaki ad (Örn: POS80, XP-80C)
                  </span>
                </div>

                {/* Kağıt Genişliği */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Kağıt Genişliği
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaperWidth(48)}
                      className={`h-9 px-3 text-[12px] font-bold rounded-lg border transition-all cursor-pointer ${
                        Number(paperWidth) === 48
                          ? 'bg-charcoal text-white border-charcoal'
                          : 'bg-white text-text-secondary border-border hover:bg-gray-50'
                      }`}
                    >
                      80 mm (48 Karakter)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaperWidth(32)}
                      className={`h-9 px-3 text-[12px] font-bold rounded-lg border transition-all cursor-pointer ${
                        Number(paperWidth) === 32
                          ? 'bg-charcoal text-white border-charcoal'
                          : 'bg-white text-text-secondary border-border hover:bg-gray-50'
                      }`}
                    >
                      58 mm (32 Karakter)
                    </button>
                  </div>
                </div>

                {/* Print Server URL */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Print Server Backend URL
                  </label>
                  <input
                    type="text"
                    value={backendUrl}
                    onChange={(e) => setBackendUrl(e.target.value)}
                    className="w-full px-3 h-9 text-[12px] font-mono bg-gray-50/50 border border-border rounded-lg outline-none focus:border-charcoal focus:bg-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Alt İşlem Butonları */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={resetDefaults}
                className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-text-muted hover:text-text-primary transition cursor-pointer"
              >
                <RotateCcw size={14} />
                Varsayılan Şablona Sıfırla
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                  className="flex items-center gap-1.5 px-4 h-9 bg-pos-green text-white text-[13px] font-bold rounded-lg hover:bg-emerald-600 transition cursor-pointer disabled:opacity-50"
                >
                  <Save size={15} />
                  Ayarları Kaydet
                </button>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* SAĞ TARAF: CANLI FİŞ ÖNİZLEMESİ (LIVE PREVIEW)           */}
          {/* ======================================================== */}
          <div className="lg:col-span-5 sticky top-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={15} className="text-amber-500" />
                <h3 className="text-[13px] font-extrabold text-text-primary uppercase tracking-wide">
                  Canlı Termal Fiş Önizlemesi
                </h3>
              </div>
              <span className="text-[11px] font-bold text-text-muted">
                {paperWidth}mm Kağıt
              </span>
            </div>

            {/* Simülasyon Konteyneri */}
            <div className="p-4 sm:p-6 bg-neutral-200/60 rounded-2xl border border-neutral-300/60 flex justify-center items-start shadow-inner">
              {/* Termal Fiş Kağıdı */}
              <div
                style={{
                  width: Number(paperWidth) === 32 ? '280px' : '340px',
                  maxWidth: '100%',
                }}
                className="bg-white text-neutral-900 shadow-2xl relative transition-all duration-300 border-x border-neutral-200 select-none"
              >
                {/* Tırtıklı Üst Kenar (Zigzag) */}
                <div className="w-full h-2.5 overflow-hidden -mt-2.5 leading-none">
                  <svg className="w-full h-2.5 text-white fill-current" viewBox="0 0 340 10" preserveAspectRatio="none">
                    <polygon points="0,10 5,0 10,10 15,0 20,10 25,0 30,10 35,0 40,10 45,0 50,10 55,0 60,10 65,0 70,10 75,0 80,10 85,0 90,10 95,0 100,10 105,0 110,10 115,0 120,10 125,0 130,10 135,0 140,10 145,0 150,10 155,0 160,10 165,0 170,10 175,0 180,10 185,0 190,10 195,0 200,10 205,0 210,10 215,0 220,10 225,0 230,10 235,0 240,10 245,0 250,10 255,0 260,10 265,0 270,10 275,0 280,10 285,0 290,10 295,0 300,10 305,0 310,10 315,0 320,10 325,0 330,10 335,0 340,10" />
                  </svg>
                </div>

                {/* Fiş İçeriği */}
                <div className="px-4 py-3 font-mono text-neutral-900 leading-snug">
                  {/* 1. Sipariş No: En üstte sola yaslı */}
                  {showOrderNumber && (
                    <div className={`text-left pb-1 ${getFontClass(orderNumberFont || 'bold')}`}>
                      Siparis No: 4
                    </div>
                  )}

                  {/* 2. Ayraç: Çift çizgi */}
                  <div className="text-[10px] text-neutral-600 truncate font-mono select-none overflow-hidden my-0.5 tracking-tight font-bold">
                    {doubleSeparator}
                  </div>

                  {/* 3. İşletme Başlığı: Ortalı */}
                  <div className={`text-center uppercase py-1 ${getFontClass(headerFont || 'double')}`}>
                    {storeName || 'ALLY CAFE'}
                  </div>

                  {/* 4. Tarih & Saat: Çift çizgi altında */}
                  {showDateTime && (
                    <div className={`text-center py-0.5 ${getFontClass(dateTimeFont || 'normal')}`}>
                      {dateFormatted}  {timeFormatted}
                    </div>
                  )}

                  {/* 5. Ayraç: Tek çizgi */}
                  <div className="text-[10px] text-neutral-500 truncate font-mono select-none overflow-hidden my-0.5 tracking-tight">
                    {singleSeparator}
                  </div>

                  {/* 6. Ürün Listesi */}
                  <div className="py-1 space-y-1.5">
                    {sampleItems.map((item, idx) => {
                      const isDouble = (itemFont || 'double') === 'double';
                      const isDHeight = (itemFont || 'double') === 'double_height';
                      const isBold = (itemFont || 'double') === 'bold';

                      return (
                        <div key={idx} className="transition-all">
                          {isDouble ? (
                            /* ÇOK BÜYÜK FONT (Double Width + Height) */
                            <div>
                              <div className="flex items-baseline justify-between text-[15px] sm:text-[16px] font-black tracking-tight text-neutral-950 leading-tight">
                                <span className="truncate pr-1">
                                  {item.qty}x {item.name.toUpperCase()}
                                </span>
                                <span className="shrink-0 font-mono">
                                  {item.total.toFixed(2)}
                                </span>
                              </div>
                              <div className="text-[10px] text-neutral-500 font-mono">
                                ({item.qty} x {item.unitPrice.toFixed(2)} TL)
                              </div>
                            </div>
                          ) : isDHeight ? (
                            /* BÜYÜK FONT (Double Height) */
                            <div className="flex items-baseline justify-between text-[14px] font-black tracking-tight text-neutral-950 leading-tight">
                              <span className="truncate pr-2">
                                {item.qty}x {item.name}
                              </span>
                              <span className="shrink-0 font-mono">
                                {item.total.toFixed(2)} TL
                              </span>
                            </div>
                          ) : isBold ? (
                            /* KALIN FONT (Standard Bold) */
                            <div className="flex items-center justify-between text-[12px] font-black text-neutral-900">
                              <span className="truncate pr-2">
                                {item.qty}x {item.name}
                              </span>
                              <span className="shrink-0 font-mono">
                                {item.total.toFixed(2)} TL
                              </span>
                            </div>
                          ) : (
                            /* NORMAL FONT (Standard Regular) */
                            <div className="flex items-center justify-between text-[12px] font-medium text-neutral-800">
                              <span className="truncate pr-2">
                                {item.qty}x {item.name}
                              </span>
                              <span className="shrink-0 font-mono">
                                {item.total.toFixed(2)} TL
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* 7. Ayraç: Tek çizgi */}
                  <div className="text-[10px] text-neutral-500 truncate font-mono select-none overflow-hidden my-0.5 tracking-tight">
                    {singleSeparator}
                  </div>

                  {/* 8. Toplam & Ödeme */}
                  <div className="py-1">
                    {/* TOPLAM Tutarı */}
                    <div className={`flex items-baseline justify-between ${getFontClass(totalFont || 'double_height')}`}>
                      <span>TOPLAM:</span>
                      <span className="font-mono">{sampleTotal.toFixed(2)} TL</span>
                    </div>

                    {/* ODEME Yöntemi */}
                    {showPaymentMethod && (
                      <div className={`flex items-center justify-between mt-1 ${getFontClass(paymentFont || 'normal')}`}>
                        <span>ODEME:</span>
                        <span>Kredi Karti</span>
                      </div>
                    )}
                  </div>

                  {/* 9. Kapanış Ayracı: Çift çizgi */}
                  <div className="text-[10px] text-neutral-600 truncate font-mono select-none overflow-hidden my-0.5 tracking-tight font-bold">
                    {doubleSeparator}
                  </div>

                  {/* 10. Kapanış Mesajı */}
                  {footerMessage && (
                    <div className={`text-center py-1.5 ${getFontClass(footerFont || 'normal')}`}>
                      {footerMessage}
                    </div>
                  )}

                  {/* 11. Kağıt Kesme Çizgisi Göstergesi */}
                  {autoCut && (
                    <div className="pt-4 pb-2 border-t border-dashed border-neutral-300 mt-2 flex items-center justify-center gap-1.5 text-neutral-400 text-[10px]">
                      <Scissors size={12} />
                      <span className="font-mono tracking-wider">[ OTOMATİK KESİM (CUT) ]</span>
                    </div>
                  )}
                </div>

                {/* Tırtıklı Alt Kenar (Zigzag) */}
                <div className="w-full h-2.5 overflow-hidden -mb-2.5 leading-none">
                  <svg className="w-full h-2.5 text-white fill-current" viewBox="0 0 340 10" preserveAspectRatio="none">
                    <polygon points="0,0 5,10 10,0 15,10 20,0 25,10 30,0 35,10 40,0 45,10 50,0 55,10 60,0 65,10 70,0 75,10 80,0 85,10 90,0 95,10 100,0 105,10 110,0 115,10 120,0 125,10 130,0 135,10 140,0 145,10 150,0 155,10 160,0 165,10 170,0 175,10 180,0 185,10 190,0 195,10 200,0 205,10 210,0 215,10 220,0 225,10 230,0 235,10 240,0 245,10 250,0 255,10 260,0 265,10 270,0 275,10 280,0 285,10 290,0 295,10 300,0 305,10 310,0 315,10 320,0 325,10 330,0 335,10 340,0" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Önizleme Bilgi Kartı */}
            <div className="mt-3 p-3 bg-white border border-border rounded-xl text-[11px] text-text-muted flex items-center justify-between">
              <span>Termal Yazıcı Kuyruğu: <strong className="text-text-primary font-mono">{printerName || 'Tanımlanmadı'}</strong></span>
              <button
                onClick={handleTestPrint}
                disabled={testResult === 'testing'}
                className="text-[11px] font-bold text-charcoal hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Printer size={12} />
                Baskıyı Sına
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

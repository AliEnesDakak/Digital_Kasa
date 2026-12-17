import { useState, useMemo, useEffect } from 'react';
import {
  Package,
  Search,
  Plus,
  Minus,
  AlertTriangle,
  CheckCircle,
  Archive,
  Trash2,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  ArrowUpDown,
  Link2,
  X,
  RefreshCw,
  Zap,
} from 'lucide-react';
import useMenuStore from '../stores/menuStore';
import useStockStore from '../stores/stockStore';
import { downloadExcelDatabase, openDataFolder, syncToServerNow } from '../services/dbSync';
import { isStockMatch } from '../utils/stockMatcher';
import { useDragScroll } from '../hooks/useDragScroll';

const UNIT_OPTIONS = ['Adet', 'Şişe', 'Kutu', 'Paket', 'Porsiyon', 'Kg', 'Litre'];

export default function Stock() {
  const pageScrollRef = useDragScroll({ direction: 'vertical' });
  const {
    items,
    addStockItem,
    updateStockItem,
    removeStockItem,
    adjustQuantity,
    autoLinkMenuProducts,
    importAllMenuProducts,
  } = useStockStore();
  const categories = useMenuStore(s => s.categories);
  const products = useMenuStore(s => s.products);

  // Flatten all menu products for easy linking
  const menuProductList = useMemo(() => {
    const list = [];
    categories.forEach(cat => {
      (products[cat.id] || []).forEach(p => {
        list.push({
          id: p.id,
          name: p.name,
          categoryName: cat.name,
          categoryIcon: cat.icon,
          price: p.price,
        });
      });
    });
    return list;
  }, [categories, products]);

  // Auto-link missing product IDs for existing stock items on mount
  useEffect(() => {
    if (menuProductList.length > 0) {
      autoLinkMenuProducts(menuProductList);
    }
  }, [menuProductList, autoLinkMenuProducts]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'low' | 'out' | 'sufficient'

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null = new, object = edit

  // Form state
  const [formName, setFormName] = useState('');
  const [formProductId, setFormProductId] = useState('');
  const [formProductName, setFormProductName] = useState('');
  const [formQuantity, setFormQuantity] = useState('100');
  const [formUnit, setFormUnit] = useState('Adet');
  const [formThreshold, setFormThreshold] = useState('10');
  const [formCost, setFormCost] = useState('');

  // Quick Adjustment Modal
  const [adjustModalItem, setAdjustModalItem] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustMode, setAdjustMode] = useState('add'); // 'add' | 'subtract'

  // Delete confirm modal
  const [deleteConfirmItem, setDeleteConfirmItem] = useState(null);

  // Sync state banner
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  // Filtered items
  const filteredItems = useMemo(() => {
    let list = items;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        i =>
          i.name.toLowerCase().includes(q) ||
          (i.productName && i.productName.toLowerCase().includes(q))
      );
    }

    if (filter === 'low') {
      list = list.filter(i => i.quantity > 0 && i.quantity <= i.lowStockThreshold);
    } else if (filter === 'out') {
      list = list.filter(i => i.quantity <= 0);
    } else if (filter === 'sufficient') {
      list = list.filter(i => i.quantity > i.lowStockThreshold);
    }

    return list;
  }, [items, searchQuery, filter]);

  // Statistics
  const stats = useMemo(() => {
    let low = 0,
      out = 0,
      sufficient = 0;
    items.forEach(i => {
      if (i.quantity <= 0) out++;
      else if (i.quantity <= i.lowStockThreshold) low++;
      else sufficient++;
    });
    return { total: items.length, low, out, sufficient };
  }, [items]);

  // Open modal for NEW item
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormName('');
    setFormProductId('');
    setFormProductName('');
    setFormQuantity('100');
    setFormUnit('Adet');
    setFormThreshold('10');
    setFormCost('');
    setIsAddEditOpen(true);
  };

  // Open modal for EDIT item
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormProductId(item.productId || '');
    setFormProductName(item.productName || '');
    setFormQuantity(String(item.quantity));
    setFormUnit(item.unit || 'Adet');
    setFormThreshold(String(item.lowStockThreshold || 10));
    setFormCost(item.costPrice ? String(item.costPrice) : '');
    setIsAddEditOpen(true);
  };

  // When selecting a menu item from dropdown
  const handleSelectMenuItem = (e) => {
    const pId = e.target.value;
    setFormProductId(pId);
    if (pId) {
      const found = menuProductList.find(p => p.id === pId);
      if (found) {
        setFormProductName(found.name);
        setFormName(found.name);
      }
    } else {
      setFormProductName('');
    }
  };

  // Save Add/Edit
  const handleSaveItem = (e) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;

    // If no menu product was explicitly selected, try to auto-match by name
    let finalPid = formProductId || null;
    let finalPName = formProductName || '';
    if (!finalPid) {
      const autoFound = menuProductList.find(p => isStockMatch({ name: cleanName, productName: cleanName }, p));
      if (autoFound) {
        finalPid = autoFound.id;
        finalPName = autoFound.name;
      }
    }

    const payload = {
      name: cleanName,
      productId: finalPid,
      productName: finalPName,
      quantity: Number(formQuantity) || 0,
      unit: formUnit,
      lowStockThreshold: Number(formThreshold) || 10,
      costPrice: Number(formCost) || 0,
    };

    if (editingItem) {
      updateStockItem(editingItem.id, payload);
    } else {
      addStockItem(payload);
    }

    setIsAddEditOpen(false);
  };

  // 1-Click Import all menu products into stock tracking
  const handleImportAllMenu = async () => {
    const added = importAllMenuProducts(categories, products);
    if (added > 0) {
      showNotice(`${added} yeni menü ürünü stok listesine eklendi ve bağlandı.`);
      await syncToServerNow();
    } else {
      showNotice('Menüdeki tüm ürünler zaten stok takibinde mevcut.');
    }
  };

  // Quick adjust (+/-)
  const handleApplyAdjust = (delta) => {
    if (!adjustModalItem) return;
    const amount = Number(delta);
    if (isNaN(amount) || amount === 0) return;
    adjustQuantity(adjustModalItem.id, amount);
  };

  const handleCustomAdjust = (e) => {
    e.preventDefault();
    if (!adjustModalItem) return;
    const val = parseInt(adjustAmount);
    if (isNaN(val) || val <= 0) return;

    const delta = adjustMode === 'add' ? val : -val;
    adjustQuantity(adjustModalItem.id, delta);
    setAdjustModalItem(null);
    setAdjustAmount('');
  };

  // Handle Excel download & sync
  const handleDownloadExcel = async () => {
    setIsSyncing(true);
    await syncToServerNow();
    downloadExcelDatabase();
    setIsSyncing(false);
    showNotice('Excel veritabanı indirildi.');
  };

  const handleOpenFolder = async () => {
    const res = await openDataFolder();
    if (res?.success) {
      showNotice('Veritabanı klasörü açıldı: ' + res.path);
    } else {
      showNotice('Klasör açılamadı: ' + (res?.error || 'Hata'));
    }
  };

  const showNotice = (msg) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(''), 3500);
  };

  return (
    <div
      ref={pageScrollRef}
      style={{
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
      className="h-full overflow-y-auto bg-surface-base select-none scroll-smooth"
    >
      <div className="max-w-[1100px] mx-auto p-4 md:p-6 pb-20">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Package size={24} className="text-pos-blue" />
              <h1 className="text-[20px] font-extrabold text-text-primary">Stok & Envanter Yönetimi</h1>
            </div>
            <p className="text-[12px] text-text-muted mt-0.5">
              Kendi belirlediğiniz stok kalemlerini yönetin; kasada satış yapıldıkça stoktan otomatik düşer.
            </p>
          </div>

          {/* Action buttons: Add Item, Import Menu & Excel DB */}
          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={handleOpenAdd}
              className="h-11 px-4 flex items-center gap-2 bg-pos-green text-white text-[13px] font-bold rounded-xl shadow-sm hover:brightness-105 active:scale-95 transition cursor-pointer"
            >
              <Plus size={18} />
              <span>Yeni Stok Kalemi Ekle</span>
            </button>

            <button
              onClick={handleImportAllMenu}
              title="Menüde olan fakat stokta henüz bulunmayan tüm ürünleri tek tıkla stoğa ekle"
              className="h-11 px-3.5 flex items-center gap-1.5 bg-white border border-border hover:border-pos-blue text-text-primary text-[12px] font-bold rounded-xl shadow-xs active:scale-95 transition cursor-pointer"
            >
              <Zap size={16} className="text-pos-blue" />
              <span>Tüm Menüyü Stoğa Ekle</span>
            </button>

            <button
              onClick={handleDownloadExcel}
              disabled={isSyncing}
              title="Excel dosyasını indir (kasa_veritabani.xlsx)"
              className="h-11 px-3.5 flex items-center gap-2 bg-white border border-border hover:border-pos-green/60 text-text-primary text-[12px] font-bold rounded-xl shadow-xs active:scale-95 transition cursor-pointer"
            >
              <FileSpreadsheet size={16} className="text-pos-green" />
              <span>{isSyncing ? 'Hazırlanıyor...' : 'Excel İndir'}</span>
            </button>

            <button
              onClick={handleOpenFolder}
              title="Bilgisayardaki veritabanı klasörünü aç"
              className="h-11 w-11 flex items-center justify-center bg-white border border-border hover:bg-gray-50 text-text-muted hover:text-text-primary rounded-xl shadow-xs active:scale-95 transition cursor-pointer"
            >
              <FolderOpen size={16} />
            </button>
          </div>
        </div>

        {/* Notice Alert */}
        {syncNotice && (
          <div className="mb-4 px-4 py-2.5 bg-pos-blue/10 border border-pos-blue/20 text-pos-blue text-[12px] font-bold rounded-xl flex items-center justify-between animate-fadeIn">
            <span>{syncNotice}</span>
            <button onClick={() => setSyncNotice('')} className="p-1 hover:opacity-70">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 md:gap-3 mb-5">
          <div
            onClick={() => setFilter('all')}
            className={`bg-white border rounded-xl p-3.5 cursor-pointer transition active:scale-98 ${
              filter === 'all' ? 'border-charcoal ring-2 ring-charcoal/10' : 'border-border'
            }`}
          >
            <div className="text-[10px] font-bold text-text-muted uppercase">Toplam Kalem</div>
            <div className="text-[24px] font-black text-text-primary mt-0.5 tabular-nums">{stats.total}</div>
            <div className="text-[10px] text-text-muted">tanımlı stok ürünü</div>
          </div>

          <div
            onClick={() => setFilter(filter === 'sufficient' ? 'all' : 'sufficient')}
            className={`bg-white border rounded-xl p-3.5 cursor-pointer transition active:scale-98 ${
              filter === 'sufficient' ? 'border-pos-green ring-2 ring-pos-green/20' : 'border-border'
            }`}
          >
            <div className="text-[10px] font-bold text-pos-green uppercase">Yeterli Stok</div>
            <div className="text-[24px] font-black text-pos-green mt-0.5 tabular-nums">{stats.sufficient}</div>
            <div className="text-[10px] text-text-muted">güvenli seviye</div>
          </div>

          <div
            onClick={() => setFilter(filter === 'low' ? 'all' : 'low')}
            className={`bg-white border rounded-xl p-3.5 cursor-pointer transition active:scale-98 ${
              filter === 'low' ? 'border-pos-orange ring-2 ring-pos-orange/20' : 'border-border'
            }`}
          >
            <div className="text-[10px] font-bold text-pos-orange uppercase">Azalan Stok</div>
            <div className="text-[24px] font-black text-pos-orange mt-0.5 tabular-nums">{stats.low}</div>
            <div className="text-[10px] text-text-muted">kritik eşik altında</div>
          </div>

          <div
            onClick={() => setFilter(filter === 'out' ? 'all' : 'out')}
            className={`bg-white border rounded-xl p-3.5 cursor-pointer transition active:scale-98 ${
              filter === 'out' ? 'border-pos-red ring-2 ring-pos-red/20' : 'border-border'
            }`}
          >
            <div className="text-[10px] font-bold text-pos-red uppercase">Tükenen Stok</div>
            <div className="text-[24px] font-black text-pos-red mt-0.5 tabular-nums">{stats.out}</div>
            <div className="text-[10px] text-text-muted">stokta sıfır</div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Stok veya ürün adı ara..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-10 pr-4 text-[13px] border border-border rounded-xl bg-white outline-none focus:ring-2 focus:ring-pos-blue/20 focus:border-pos-blue transition"
            />
          </div>

          {/* Quick status tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              onClick={() => setFilter('all')}
              className={`h-11 px-4 text-[12px] font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
                filter === 'all' ? 'bg-charcoal text-white' : 'bg-white border border-border text-text-secondary hover:bg-gray-50'
              }`}
            >
              Tümü ({stats.total})
            </button>
            <button
              onClick={() => setFilter('low')}
              className={`h-11 px-4 text-[12px] font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
                filter === 'low' ? 'bg-pos-orange text-white' : 'bg-white border border-border text-pos-orange hover:bg-pos-orange/10'
              }`}
            >
              Azalan ({stats.low})
            </button>
            <button
              onClick={() => setFilter('out')}
              className={`h-11 px-4 text-[12px] font-bold rounded-xl transition cursor-pointer whitespace-nowrap ${
                filter === 'out' ? 'bg-pos-red text-white' : 'bg-white border border-border text-pos-red hover:bg-pos-red/10'
              }`}
            >
              Tükenen ({stats.out})
            </button>
          </div>
        </div>

        {/* Items List */}
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-10 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-text-muted mb-3">
              <Archive size={32} />
            </div>
            <h3 className="text-[16px] font-extrabold text-text-primary">
              {items.length === 0 ? 'Henüz Stok Kalemi Eklenmedi' : 'Filtreye Uygun Stok Bulunamadı'}
            </h3>
            <p className="text-[13px] text-text-muted max-w-[420px] mt-1 mb-5">
              {items.length === 0
                ? 'Artık menüdeki tüm ürünler hazır liste olarak kalabalık yapmıyor. Takip etmek istediğiniz ürünleri (örn. Su, Kola, Kahve Çekirdeği) kendiniz ekleyebilirsiniz.'
                : 'Arama kriterinize veya seçili filtreye uygun ürün bulunamadı.'}
            </p>
            {items.length === 0 && (
              <button
                onClick={handleOpenAdd}
                className="h-12 px-6 flex items-center gap-2 bg-pos-green text-white text-[14px] font-bold rounded-xl shadow-md hover:brightness-105 active:scale-95 transition cursor-pointer"
              >
                <Plus size={20} />
                <span>İlk Stok Kalemini Ekle</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredItems.map(item => {
              const qty = item.quantity;
              const threshold = item.lowStockThreshold;
              const isOut = qty <= 0;
              const isLow = qty > 0 && qty <= threshold;

              return (
                <div
                  key={item.id}
                  className={`bg-white border rounded-2xl p-3.5 sm:p-4 transition shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isOut
                      ? 'border-pos-red/40 bg-pos-red-light/10'
                      : isLow
                        ? 'border-pos-orange/40 bg-pos-orange-light/10'
                        : 'border-border'
                  }`}
                >
                  {/* Left: Info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-[18px] font-bold ${
                        isOut
                          ? 'bg-pos-red-light text-pos-red'
                          : isLow
                            ? 'bg-pos-orange-light text-pos-orange'
                            : 'bg-pos-green-light text-pos-green'
                      }`}
                    >
                      <Package size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[15px] font-black text-text-primary whitespace-normal break-words min-w-0">{item.name}</span>
                        {/* Status Badge */}
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-pos-red-light text-pos-red">
                            <AlertTriangle size={11} /> TÜKENDİ
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-pos-orange-light text-pos-orange">
                            <AlertTriangle size={11} /> AZ KALDI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-pos-green-light text-pos-green">
                            <CheckCircle size={11} /> YETERLİ
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-text-muted flex-wrap">
                        {item.productName ? (
                          <span className="inline-flex items-center gap-1 text-pos-blue font-bold">
                            <Link2 size={12} /> Menü: {item.productName}
                          </span>
                        ) : (
                          <span className="text-text-muted">Bağlantısız Malzeme</span>
                        )}
                        <span>•</span>
                        <span>Kritik Eşik: <strong className="text-text-secondary">{threshold} {item.unit}</strong></span>
                        {item.costPrice > 0 && (
                          <>
                            <span>•</span>
                            <span>Alış: {item.costPrice} ₺</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Quantity controls & Actions (Touch Friendly!) */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60">
                    {/* Stepper (+ / -) */}
                    <div className="flex items-center bg-surface-muted p-1 rounded-xl border border-border">
                      <button
                        onClick={() => adjustQuantity(item.id, -1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white shadow-xs text-text-secondary hover:text-pos-red active:scale-90 transition cursor-pointer"
                        title="1 Azalt"
                      >
                        <Minus size={15} />
                      </button>

                      <div className="px-3 text-center min-w-[75px]">
                        <span
                          className={`text-[17px] font-black tabular-nums ${
                            isOut ? 'text-pos-red' : isLow ? 'text-pos-orange' : 'text-text-primary'
                          }`}
                        >
                          {qty}
                        </span>
                        <span className="text-[10px] text-text-muted ml-1 font-semibold">{item.unit}</span>
                      </div>

                      <button
                        onClick={() => adjustQuantity(item.id, 1)}
                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white shadow-xs text-text-secondary hover:text-pos-green active:scale-90 transition cursor-pointer"
                        title="1 Artır"
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    {/* Quick Adjust Button */}
                    <button
                      onClick={() => {
                        setAdjustModalItem(item);
                        setAdjustAmount('');
                        setAdjustMode('add');
                      }}
                      className="h-10 px-3 bg-gray-100 hover:bg-gray-200 text-text-primary text-[12px] font-bold rounded-xl flex items-center gap-1 active:scale-95 transition cursor-pointer"
                    >
                      <ArrowUpDown size={14} />
                      <span>Giriş/Çıkış</span>
                    </button>

                    {/* Edit button - Always visible for touch! */}
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-text-secondary active:scale-95 transition cursor-pointer"
                      title="Düzenle"
                    >
                      <Edit3 size={16} />
                    </button>

                    {/* Delete button - Always visible for touch! */}
                    <button
                      onClick={() => setDeleteConfirmItem(item)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-pos-red-light text-pos-red hover:bg-pos-red hover:text-white active:scale-95 transition cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ─── Modal 1: Add/Edit Item ─────────────────────────── */}
        {isAddEditOpen && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-[500px] w-full p-5 shadow-2xl animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h3 className="text-[17px] font-black text-text-primary">
                  {editingItem ? 'Stok Kalemini Düzenle' : 'Yeni Stok Kalemi Ekle'}
                </h3>
                <button
                  onClick={() => setIsAddEditOpen(false)}
                  className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveItem} className="space-y-3.5 mt-4">
                {/* Linked Menu Product (optional picker) */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Menü Ürününe Bağla (Kasada Satıldıkça Otomatik Düşer)
                  </label>
                  <select
                    value={formProductId}
                    onChange={handleSelectMenuItem}
                    className="w-full h-11 px-3 text-[13px] font-medium border border-border rounded-xl bg-white outline-none focus:border-pos-blue cursor-pointer"
                  >
                    <option value="">-- Menüye Bağlama (Bağımsız Malzeme / Genel Stok) --</option>
                    {menuProductList.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.categoryIcon} {p.name} ({p.price} ₺) - {p.categoryName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Stok / Ürün Adı <span className="text-pos-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Su 0.5L, Kola Kutu, Süt..."
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    className="w-full h-11 px-3 text-[14px] font-bold border border-border rounded-xl bg-white outline-none focus:border-pos-blue"
                  />
                </div>

                {/* Quantity & Unit */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                      Mevcut Stok Miktarı
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={formQuantity}
                      onChange={e => setFormQuantity(e.target.value)}
                      className="w-full h-11 px-3 text-[15px] font-black border border-border rounded-xl bg-white outline-none focus:border-pos-blue tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                      Birim
                    </label>
                    <select
                      value={formUnit}
                      onChange={e => setFormUnit(e.target.value)}
                      className="w-full h-11 px-3 text-[13px] font-bold border border-border rounded-xl bg-white outline-none focus:border-pos-blue cursor-pointer"
                    >
                      {UNIT_OPTIONS.map(u => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Threshold & Cost */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                      Kritik Uyarı Eşiği
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formThreshold}
                      onChange={e => setFormThreshold(e.target.value)}
                      className="w-full h-11 px-3 text-[13px] font-bold border border-border rounded-xl bg-white outline-none focus:border-pos-blue tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                      Birim Alış Maliyeti (₺)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Opsiyonel"
                      value={formCost}
                      onChange={e => setFormCost(e.target.value)}
                      className="w-full h-11 px-3 text-[13px] font-bold border border-border rounded-xl bg-white outline-none focus:border-pos-blue tabular-nums"
                    />
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setIsAddEditOpen(false)}
                    className="h-11 px-4 text-[13px] font-bold bg-gray-100 hover:bg-gray-200 text-text-secondary rounded-xl active:scale-95 transition cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="h-11 px-6 text-[13px] font-bold bg-pos-green text-white rounded-xl hover:brightness-105 active:scale-95 transition shadow-sm cursor-pointer"
                  >
                    {editingItem ? 'Değişiklikleri Kaydet' : 'Stok Kalemini Ekle'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── Modal 2: Quick Adjustment (Giriş / Çıkış) ─────── */}
        {adjustModalItem && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-[420px] w-full p-5 shadow-2xl animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div>
                  <h3 className="text-[16px] font-black text-text-primary">Hızlı Stok Giriş / Çıkış</h3>
                  <p className="text-[12px] text-text-muted font-bold mt-0.5">{adjustModalItem.name}</p>
                </div>
                <button
                  onClick={() => setAdjustModalItem(null)}
                  className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Current Quantity display */}
              <div className="my-4 p-3 bg-surface-muted rounded-xl text-center">
                <span className="text-[11px] text-text-muted uppercase font-bold">Mevcut Stok</span>
                <div className="text-[26px] font-black text-text-primary tabular-nums">
                  {adjustModalItem.quantity} <span className="text-[14px] text-text-muted">{adjustModalItem.unit}</span>
                </div>
              </div>

              {/* Mode toggle (+ vs -) */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setAdjustMode('add')}
                  className={`h-11 rounded-xl font-bold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    adjustMode === 'add'
                      ? 'bg-pos-green text-white shadow-sm'
                      : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                  }`}
                >
                  <Plus size={16} /> Stok Ekle (Giriş)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('subtract')}
                  className={`h-11 rounded-xl font-bold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    adjustMode === 'subtract'
                      ? 'bg-pos-red text-white shadow-sm'
                      : 'bg-gray-100 text-text-secondary hover:bg-gray-200'
                  }`}
                >
                  <Minus size={16} /> Stok Düş (Çıkış)
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[5, 10, 25, 50, 100, 250, 500].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      const delta = adjustMode === 'add' ? val : -val;
                      handleApplyAdjust(delta);
                      setAdjustModalItem(null);
                    }}
                    className="h-10 text-[12px] font-extrabold bg-surface-muted hover:bg-gray-200 text-text-primary rounded-xl border border-border/80 transition active:scale-95 cursor-pointer"
                  >
                    {adjustMode === 'add' ? `+${val}` : `-${val}`}
                  </button>
                ))}
              </div>

              {/* Custom amount form */}
              <form onSubmit={handleCustomAdjust} className="space-y-3 pt-2 border-t border-border">
                <div>
                  <label className="block text-[11px] font-bold text-text-muted uppercase mb-1">
                    Özel Miktar Yazın
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Miktar..."
                    value={adjustAmount}
                    onChange={e => setAdjustAmount(e.target.value)}
                    className="w-full h-11 px-3 text-[15px] font-black border border-border rounded-xl bg-white outline-none focus:border-pos-blue tabular-nums"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustModalItem(null)}
                    className="h-11 px-4 text-[13px] font-bold bg-gray-100 hover:bg-gray-200 text-text-secondary rounded-xl active:scale-95 transition cursor-pointer"
                  >
                    Kapat
                  </button>
                  <button
                    type="submit"
                    disabled={!adjustAmount || Number(adjustAmount) <= 0}
                    className={`h-11 px-5 text-[13px] font-bold text-white rounded-xl active:scale-95 transition cursor-pointer ${
                      adjustMode === 'add' ? 'bg-pos-green' : 'bg-pos-red'
                    }`}
                  >
                    {adjustMode === 'add' ? 'Stoğa Ekle' : 'Stoktan Düş'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── Modal 3: Delete Confirmation ───────────────────── */}
        {deleteConfirmItem && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-[380px] w-full p-5 shadow-2xl animate-fadeIn text-center">
              <div className="w-12 h-12 rounded-2xl bg-pos-red-light text-pos-red flex items-center justify-center mx-auto mb-3">
                <Trash2 size={24} />
              </div>
              <h3 className="text-[16px] font-black text-text-primary">Stok Kalemini Sil</h3>
              <p className="text-[13px] text-text-muted mt-1 mb-5">
                <strong className="text-text-primary">{deleteConfirmItem.name}</strong> stok takibinden kalıcı olarak silinecek. Emin misiniz?
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setDeleteConfirmItem(null)}
                  className="h-11 text-[13px] font-bold bg-gray-100 hover:bg-gray-200 text-text-secondary rounded-xl active:scale-95 transition cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  onClick={() => {
                    removeStockItem(deleteConfirmItem.id);
                    setDeleteConfirmItem(null);
                  }}
                  className="h-11 text-[13px] font-bold bg-pos-red text-white rounded-xl hover:brightness-105 active:scale-95 transition shadow-sm cursor-pointer"
                >
                  Evet, Sil
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

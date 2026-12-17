import { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ArrowUpDown,
  Search,
} from 'lucide-react';
import useMenuStore from '../../stores/menuStore';
import useStockStore from '../../stores/stockStore';
import { formatTL } from '../../utils/formatCurrency';
import { useDragScroll } from '../../hooks/useDragScroll';

export default function MenuEditor() {
  const catScrollRef = useDragScroll({ direction: 'vertical' });
  const prodScrollRef = useDragScroll({ direction: 'vertical' });
  const [catSearch, setCatSearch] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const {
    categories,
    products,
    addCategory,
    removeCategory,
    updateCategory,
    moveCategory,
    moveCategoryByOffset,
    addProduct,
    removeProduct,
    updateProduct,
    moveProduct,
    moveProductByOffset,
    moveProductToCategory,
    resetMenu,
  } = useMenuStore();

  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.id || '');
  const activeCategory = categories.some((c) => c.id === selectedCategory)
    ? selectedCategory
    : (categories[0]?.id || '');
  const setActiveCategory = setSelectedCategory;
  const getStockForProduct = useStockStore(s => s.getStockForProduct);
  const updateStockItem = useStockStore(s => s.updateStockItem);
  const addStockItem = useStockStore(s => s.addStockItem);

  // New category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('📁');
  const [showCatForm, setShowCatForm] = useState(false);

  // New product form
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('100');
  const [showProdForm, setShowProdForm] = useState(false);

  // Editing states
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdStock, setEditProdStock] = useState('');
  const [editProdCategory, setEditProdCategory] = useState('');

  // Drag and Drop states for Categories
  const [draggedCatIndex, setDraggedCatIndex] = useState(null);
  const [dragOverCatIndex, setDragOverCatIndex] = useState(null);

  // Drag and Drop states for Products
  const [draggedProdIndex, setDraggedProdIndex] = useState(null);
  const [dragOverProdIndex, setDragOverProdIndex] = useState(null);

  const categoryProducts = products[activeCategory] || [];

  // --- Category Handlers ---
  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    addCategory(newCatName.trim(), newCatIcon);
    setNewCatName('');
    setNewCatIcon('📁');
    setShowCatForm(false);
  };

  const handleDeleteCategory = (catId) => {
    if (!window.confirm('Bu kategori ve tüm ürünleri silinecek. Emin misiniz?')) return;
    removeCategory(catId);
    if (activeCategory === catId) {
      const remaining = categories.filter(c => c.id !== catId);
      setActiveCategory(remaining[0]?.id || '');
    }
  };

  const startEditCat = (cat) => {
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
  };

  const saveEditCat = (catId) => {
    if (!editCatName.trim()) return;
    updateCategory(catId, { name: editCatName.trim().toUpperCase() });
    setEditingCatId(null);
  };

  // Category Drag & Drop
  const handleCategoryDragStart = (e, index) => {
    setDraggedCatIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `category:${index}`);
  };

  const handleCategoryDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCatIndex !== index) {
      setDragOverCatIndex(index);
    }
  };

  const handleCategoryDragLeave = () => {
    setDragOverCatIndex(null);
  };

  const handleCategoryDrop = (e, targetIndex) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('text/plain');

    if (data.startsWith('product:')) {
      // Product dropped onto category -> move product to this category
      const prodIdx = parseInt(data.replace('product:', ''), 10);
      const prod = categoryProducts[prodIdx];
      const targetCat = categories[targetIndex];
      if (prod && targetCat && targetCat.id !== activeCategory) {
        moveProductToCategory(activeCategory, targetCat.id, prod.id);
      }
    } else if (draggedCatIndex !== null && draggedCatIndex !== targetIndex) {
      moveCategory(draggedCatIndex, targetIndex);
    }

    setDraggedCatIndex(null);
    setDragOverCatIndex(null);
    setDraggedProdIndex(null);
  };

  // --- Product Handlers ---
  const handleAddProduct = () => {
    if (!newProdName.trim() || !newProdPrice) return;
    const trimmedName = newProdName.trim().toUpperCase();
    const price = parseFloat(newProdPrice);
    addProduct(activeCategory, trimmedName, price);

    if (newProdStock !== '') {
      const qty = Math.max(0, parseInt(newProdStock) || 0);
      const genId = trimmedName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      addStockItem({
        name: trimmedName,
        productId: genId,
        productName: trimmedName,
        quantity: qty,
        unit: 'Adet',
      });
    }

    setNewProdName('');
    setNewProdPrice('');
    setNewProdStock('100');
    setShowProdForm(false);
  };

  const startEditProd = (prod) => {
    setEditingProdId(prod.id);
    setEditProdName(prod.name);
    setEditProdPrice(String(prod.price));
    setEditProdCategory(activeCategory);
    const s = getStockForProduct ? getStockForProduct(prod) : null;
    setEditProdStock(s ? String(s.quantity) : '');
  };

  const saveEditProd = (prodId) => {
    if (!editProdName.trim() || !editProdPrice) return;
    const trimmedName = editProdName.trim().toUpperCase();
    const updates = {
      name: trimmedName,
      price: parseFloat(editProdPrice),
    };

    if (editProdCategory && editProdCategory !== activeCategory) {
      moveProductToCategory(activeCategory, editProdCategory, prodId, updates);
    } else {
      updateProduct(activeCategory, prodId, updates);
    }

    // Update or create corresponding stock item if stock was entered
    if (editProdStock !== '') {
      const stockVal = Math.max(0, parseInt(editProdStock) || 0);
      const s = getStockForProduct ? getStockForProduct({ id: prodId, name: trimmedName }) : null;
      if (s && s.stockId) {
        updateStockItem(s.stockId, {
          quantity: stockVal,
          name: trimmedName,
          productId: prodId,
          productName: trimmedName,
        });
      } else {
        addStockItem({
          name: trimmedName,
          productId: prodId,
          productName: trimmedName,
          quantity: stockVal,
          unit: 'Adet',
        });
      }
    }

    setEditingProdId(null);
  };

  // Product Drag & Drop
  const handleProductDragStart = (e, index) => {
    setDraggedProdIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `product:${index}`);
  };

  const handleProductDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverProdIndex !== index) {
      setDragOverProdIndex(index);
    }
  };

  const handleProductDragLeave = () => {
    setDragOverProdIndex(null);
  };

  const handleProductDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedProdIndex !== null && draggedProdIndex !== targetIndex) {
      moveProduct(activeCategory, draggedProdIndex, targetIndex);
    }
    setDraggedProdIndex(null);
    setDragOverProdIndex(null);
  };

  const handleReset = () => {
    if (!window.confirm('Menü varsayılan haline döndürülecek. Emin misiniz?')) return;
    resetMenu();
    setActiveCategory(useMenuStore.getState().categories[0]?.id || '');
  };

  const currentCategoryObj = categories.find(c => c.id === activeCategory);

  return (
    <div className="flex flex-col md:flex-row h-full overflow-hidden">
      {/* Left: Category management */}
      <div className="w-full md:w-[260px] h-[220px] md:h-full shrink-0 flex flex-col bg-surface-muted border-b md:border-b-0 md:border-r border-border overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-white shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">Kategoriler</span>
            <span className="text-[10px] font-semibold text-text-muted bg-gray-100 px-1.5 py-0.5 rounded-full">
              {categories.length}
            </span>
          </div>
          <button
            onClick={() => setShowCatForm(!showCatForm)}
            title="Yeni Kategori Ekle"
            className="w-6 h-6 flex items-center justify-center rounded bg-charcoal text-white hover:bg-charcoal-light transition cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Add category form */}
        {showCatForm && (
          <div className="p-2 border-b border-border bg-white shrink-0 shadow-xs">
            <div className="flex gap-1.5 mb-1.5">
              <input
                type="text"
                placeholder="Emoji"
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value)}
                className="w-10 px-1 h-8 text-[14px] text-center border border-border rounded outline-none focus:border-charcoal-lighter"
              />
              <input
                type="text"
                placeholder="Kategori adı"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                className="flex-1 px-2 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter"
                autoFocus
              />
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={handleAddCategory}
                className="flex-1 h-7 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition cursor-pointer"
              >
                Ekle
              </button>
              <button
                onClick={() => setShowCatForm(false)}
                className="h-7 px-2 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition cursor-pointer"
              >
                İptal
              </button>
            </div>
          </div>
        )}

        {/* Search categories */}
        <div className="px-2 py-1.5 border-b border-border bg-white shrink-0">
          <div className="flex items-center gap-1.5 px-2 h-7 bg-gray-50 border border-border rounded-md">
            <Search size={12} className="text-text-muted shrink-0" />
            <input
              type="text"
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Kategori ara..."
              className="flex-1 text-[11px] bg-transparent outline-none placeholder:text-text-muted"
            />
            {catSearch && (
              <button
                type="button"
                onClick={() => setCatSearch('')}
                className="text-text-muted hover:text-text-primary p-0.5"
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>

        {/* Category list */}
        <div
          ref={catScrollRef}
          style={{
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-y',
          }}
          className="flex-1 overflow-y-auto scrollbar-hide scroll-smooth"
        >
          <div className="flex flex-col gap-1 p-1.5">
            {categories
              .filter((c) => !catSearch.trim() || c.name.toLowerCase().includes(catSearch.toLowerCase()))
              .map((cat, index) => {
              const isActive = activeCategory === cat.id;
              const isEditing = editingCatId === cat.id;
              const count = (products[cat.id] || []).length;
              const isFirst = index === 0;
              const isLast = index === categories.length - 1;

              return (
                <div
                  key={cat.id}
                  draggable={!isEditing}
                  onDragStart={(e) => handleCategoryDragStart(e, index)}
                  onDragOver={(e) => handleCategoryDragOver(e, index)}
                  onDragLeave={handleCategoryDragLeave}
                  onDrop={(e) => handleCategoryDrop(e, index)}
                  className={`group rounded-lg transition-all select-none ${
                    isActive
                      ? 'bg-white border-2 border-charcoal shadow-xs'
                      : 'hover:bg-white/80 border border-transparent bg-white/40'
                  } ${dragOverCatIndex === index ? 'ring-2 ring-pos-blue bg-blue-50/50' : ''} ${
                    draggedCatIndex === index ? 'opacity-40 border-dashed border-gray-400' : ''
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1 px-2 py-2">
                      <input
                        type="text"
                        value={editCatName}
                        onChange={(e) => setEditCatName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEditCat(cat.id)}
                        className="flex-1 px-2 h-7 text-[12px] font-bold border border-border rounded outline-none"
                        autoFocus
                      />
                      <button
                        onClick={() => saveEditCat(cat.id)}
                        className="w-6 h-6 flex items-center justify-center rounded hover:bg-pos-green-light text-pos-green cursor-pointer"
                      >
                        <Check size={13} />
                      </button>
                      <button
                        onClick={() => setEditingCatId(null)}
                        className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-text-muted cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <div
                      className="flex items-center gap-1 px-2 py-2 cursor-pointer"
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {/* Drag handle */}
                      <div
                        className="w-4 flex items-center justify-center text-text-muted/60 hover:text-text-primary cursor-grab active:cursor-grabbing shrink-0"
                        title="Sıralamayı değiştirmek için sürükleyin"
                      >
                        <GripVertical size={13} />
                      </div>

                      <span className="text-[15px] leading-none shrink-0">{cat.icon}</span>

                      <div className="flex-1 min-w-0 pr-1">
                        <div
                          className={`text-[12px] font-bold leading-tight whitespace-normal break-words ${
                            isActive ? 'text-text-primary' : 'text-text-secondary'
                          }`}
                        >
                          {cat.name}
                        </div>
                        <div className="text-[10px] text-text-muted">{count} ürün</div>
                      </div>

                      {/* Reorder Up/Down buttons + Edit/Delete */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveCategoryByOffset(cat.id, -1);
                            }}
                            disabled={isFirst}
                            title={isFirst ? 'Zaten en üstte' : 'Yukarı Taşı'}
                            className="w-5 h-3.5 flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-gray-200 disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            <ChevronUp size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveCategoryByOffset(cat.id, 1);
                            }}
                            disabled={isLast}
                            title={isLast ? 'Zaten en altta' : 'Aşağı Taşı'}
                            className="w-5 h-3.5 flex items-center justify-center rounded text-text-muted hover:text-text-primary hover:bg-gray-200 disabled:opacity-20 disabled:hover:bg-transparent disabled:cursor-not-allowed transition cursor-pointer"
                          >
                            <ChevronDown size={11} />
                          </button>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditCat(cat);
                          }}
                          title="Kategoriyi Düzenle"
                          className="w-6 h-6 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted hover:text-text-primary transition cursor-pointer"
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCategory(cat.id);
                          }}
                          title="Kategoriyi Sil"
                          className="w-6 h-6 flex items-center justify-center rounded-lg bg-pos-red-light hover:bg-pos-red text-pos-red hover:text-white active:scale-90 transition cursor-pointer"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Reset button */}
        <div className="p-2 border-t border-border shrink-0">
          <button
            onClick={handleReset}
            className="flex items-center justify-center gap-1.5 w-full h-8 text-[11px] font-bold text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition cursor-pointer"
          >
            <RotateCcw size={12} />
            Varsayılana sıfırla
          </button>
        </div>
      </div>

      {/* Right: Product management for selected category */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-white shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">
              Ürünler {currentCategoryObj ? `— ${currentCategoryObj.name}` : ''}
            </span>
            {activeCategory && (
              <span className="text-[10px] font-semibold text-text-muted bg-gray-100 px-2 py-0.5 rounded-full">
                {categoryProducts.length} ürün
              </span>
            )}
            <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-text-muted bg-blue-50 text-pos-blue px-2 py-0.5 rounded border border-blue-100">
              <ArrowUpDown size={10} />
              Sıralamak için kartları sürükleyin veya ok butonlarını kullanın
            </span>
          </div>

          {activeCategory && (
            <button
              onClick={() => setShowProdForm(!showProdForm)}
              className="flex items-center gap-1 px-2.5 h-7 rounded bg-charcoal text-white text-[11px] font-bold hover:bg-charcoal-light transition cursor-pointer shadow-xs"
            >
              <Plus size={13} />
              Ürün Ekle
            </button>
          )}
        </div>

        {/* Add product form */}
        {showProdForm && activeCategory && (
          <div className="flex items-center gap-2 p-2 border-b border-border bg-white shrink-0 shadow-xs">
            <input
              type="text"
              placeholder="Ürün adı"
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              className="flex-1 px-2.5 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter"
              autoFocus
            />
            <input
              type="number"
              placeholder="Fiyat (₺)"
              value={newProdPrice}
              onChange={(e) => setNewProdPrice(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddProduct()}
              className="w-[90px] px-2.5 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter"
              step="0.01"
              min="0"
            />
            <input
              type="number"
              placeholder="Stok Adet"
              value={newProdStock}
              onChange={(e) => setNewProdStock(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddProduct()}
              className="w-[85px] px-2 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter font-semibold"
              min="0"
              title="Başlangıç stok miktarı"
            />
            <button
              onClick={handleAddProduct}
              className="h-8 px-3 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition cursor-pointer"
            >
              Ekle
            </button>
            <button
              onClick={() => setShowProdForm(false)}
              className="h-8 px-2 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition cursor-pointer"
            >
              İptal
            </button>
          </div>
        )}

        {/* Search products in active category */}
        {activeCategory && categoryProducts.length > 0 && (
          <div className="px-3 py-1.5 border-b border-border bg-white flex items-center gap-2 shrink-0">
            <div className="flex-1 flex items-center gap-1.5 px-2.5 h-7 bg-gray-50 border border-border rounded-md">
              <Search size={13} className="text-text-muted shrink-0" />
              <input
                type="text"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Bu kategorideki ürünleri ara..."
                className="flex-1 text-[11px] bg-transparent outline-none placeholder:text-text-muted"
              />
              {prodSearch && (
                <button
                  type="button"
                  onClick={() => setProdSearch('')}
                  className="text-text-muted hover:text-text-primary p-0.5"
                >
                  <X size={12} />
                </button>
              )}
            </div>
            <span className="text-[10px] font-bold text-text-muted shrink-0 tabular-nums">
              {categoryProducts.filter((p) => !prodSearch.trim() || p.name.toLowerCase().includes(prodSearch.toLowerCase())).length} ürün
            </span>
          </div>
        )}

        {/* Product list */}
        <div
          ref={prodScrollRef}
          style={{
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-y',
          }}
          className="flex-1 overflow-y-auto p-2.5 bg-surface-muted/50 scroll-smooth"
        >
          {!activeCategory ? (
            <div className="flex items-center justify-center h-full text-[13px] text-text-muted">
              Soldaki listeden bir kategori seçin
            </div>
          ) : categoryProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-[13px] text-text-muted">Bu kategoride ürün yok.</p>
              <button
                onClick={() => setShowProdForm(true)}
                className="mt-2 flex items-center gap-1 text-[12px] font-bold text-pos-blue hover:underline cursor-pointer"
              >
                <Plus size={13} />
                Ürün ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(155px,100%),1fr))] gap-2">
              {categoryProducts
                .filter((p) => !prodSearch.trim() || p.name.toLowerCase().includes(prodSearch.toLowerCase()))
                .map((product, index) => {
                const isEditing = editingProdId === product.id;
                const isFirst = index === 0;
                const isLast = index === categoryProducts.length - 1;

                if (isEditing) {
                  return (
                    <div
                      key={product.id}
                      className="flex flex-col gap-2 p-2.5 bg-white border-2 border-pos-blue rounded-xl shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-pos-blue uppercase tracking-wide">
                          Ürün Düzenle
                        </span>
                        <span className="text-[10px] text-text-muted font-bold">#{index + 1}</span>
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-text-muted block mb-0.5">Ürün Adı</label>
                        <input
                          type="text"
                          value={editProdName}
                          onChange={(e) => setEditProdName(e.target.value)}
                          className="w-full px-2 h-7 text-[12px] font-bold border border-border rounded outline-none focus:border-pos-blue"
                          autoFocus
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <label className="text-[10px] font-semibold text-text-muted block mb-0.5">Fiyat (₺)</label>
                          <input
                            type="number"
                            value={editProdPrice}
                            onChange={(e) => setEditProdPrice(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEditProd(product.id)}
                            className="w-full px-2 h-7 text-[12px] border border-border rounded outline-none focus:border-pos-blue font-bold"
                            step="0.01"
                            min="0"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-text-muted block mb-0.5">Stok Adet</label>
                          <input
                            type="number"
                            value={editProdStock}
                            onChange={(e) => setEditProdStock(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEditProd(product.id)}
                            placeholder="Stok..."
                            className="w-full px-2 h-7 text-[12px] border border-border rounded outline-none focus:border-pos-blue font-bold"
                            min="0"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-text-muted block mb-0.5">Kategori</label>
                          <select
                            value={editProdCategory}
                            onChange={(e) => setEditProdCategory(e.target.value)}
                            className="w-full px-1.5 h-7 text-[11px] font-medium border border-border rounded outline-none focus:border-pos-blue bg-white"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.icon} {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-1.5 pt-1">
                        <button
                          onClick={() => saveEditProd(product.id)}
                          className="flex-1 h-7 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check size={12} /> Kaydet
                        </button>
                        <button
                          onClick={() => setEditingProdId(null)}
                          className="h-7 px-2.5 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <X size={12} /> İptal
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={product.id}
                    draggable
                    onDragStart={(e) => handleProductDragStart(e, index)}
                    onDragOver={(e) => handleProductDragOver(e, index)}
                    onDragLeave={handleProductDragLeave}
                    onDrop={(e) => handleProductDrop(e, index)}
                    className={`relative flex flex-col justify-between p-2.5 min-h-[105px] min-w-0 bg-white border rounded-xl transition-all shadow-2xs select-none ${
                      dragOverProdIndex === index
                        ? 'ring-2 ring-pos-blue border-pos-blue bg-blue-50/40 scale-[1.01]'
                        : 'border-border hover:border-charcoal-lighter hover:shadow-xs'
                    } ${draggedProdIndex === index ? 'opacity-35 border-dashed border-gray-400' : ''}`}
                  >
                    {/* Top Row: Drag Handle + Order Pill & Action Buttons */}
                    <div className="flex items-center justify-between gap-1">
                      <div
                        className="flex items-center gap-1 text-text-muted hover:text-text-primary cursor-grab active:cursor-grabbing px-0.5 py-0.5 rounded"
                        title="Sırasını değiştirmek için sürükleyin"
                      >
                        <GripVertical size={13} />
                        <span className="text-[10px] font-bold text-text-muted bg-gray-100 px-1 py-0.2 rounded">
                          #{index + 1}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditProd(product);
                          }}
                          title="Ürünü Düzenle / Kategori Değiştir"
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted hover:text-text-primary transition cursor-pointer"
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeProduct(activeCategory, product.id);
                          }}
                          title="Sil"
                          className="w-6 h-6 flex items-center justify-center rounded-md bg-pos-red-light hover:bg-pos-red text-pos-red hover:text-white active:scale-90 transition cursor-pointer"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>

                    {/* Middle: Name & Price & Stock Badge */}
                    <div
                      className="flex flex-col items-center justify-center py-1 cursor-pointer w-full min-w-0"
                      onClick={() => startEditProd(product)}
                    >
                      <span className="w-full min-w-0 text-[12px] font-bold text-text-primary leading-tight text-center whitespace-normal break-words px-1">
                        {product.name}
                      </span>
                      <span className="text-[13px] font-black text-pos-green tabular-nums mt-0.5">
                        {formatTL(product.price)}
                      </span>
                      {(() => {
                        const s = getStockForProduct ? getStockForProduct(product) : null;
                        if (!s) return null;
                        const isLow = s.quantity <= s.lowStockThreshold;
                        return (
                          <span
                            className={`text-[9px] font-bold mt-1 px-1.5 py-0.2 rounded ${
                              s.quantity <= 0
                                ? 'bg-pos-red-light text-pos-red'
                                : isLow
                                  ? 'bg-pos-orange-light text-pos-orange'
                                  : 'bg-gray-100 text-text-muted'
                            }`}
                          >
                            Stok: {s.quantity} {s.unit || ''}
                          </span>
                        );
                      })()}
                    </div>

                    {/* Bottom Row: Reorder Buttons (Öne / Arkaya) */}
                    <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveProductByOffset(activeCategory, product.id, -1);
                        }}
                        disabled={isFirst}
                        title={isFirst ? 'Zaten ilk sırada' : 'Bir öne al'}
                        className="flex-1 flex items-center justify-center gap-0.5 h-6 px-1 rounded bg-gray-50 hover:bg-gray-100 text-[10px] font-bold text-text-secondary disabled:opacity-25 disabled:hover:bg-gray-50 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <ChevronLeft size={12} />
                        <span>Öne</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveProductByOffset(activeCategory, product.id, 1);
                        }}
                        disabled={isLast}
                        title={isLast ? 'Zaten son sırada' : 'Bir arkaya al'}
                        className="flex-1 flex items-center justify-center gap-0.5 h-6 px-1 rounded bg-gray-50 hover:bg-gray-100 text-[10px] font-bold text-text-secondary disabled:opacity-25 disabled:hover:bg-gray-50 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <span>Arkaya</span>
                        <ChevronRight size={12} />
                      </button>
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

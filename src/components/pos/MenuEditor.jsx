import { useState } from 'react';
import { Plus, Trash2, Edit2, Check, X, RotateCcw } from 'lucide-react';
import useMenuStore from '../../stores/menuStore';
import { formatTL } from '../../utils/formatCurrency';

export default function MenuEditor() {
  const {
    categories,
    products,
    addCategory,
    removeCategory,
    updateCategory,
    addProduct,
    removeProduct,
    updateProduct,
    resetMenu,
  } = useMenuStore();

  const [activeCategory, setActiveCategory] = useState(categories[0]?.id || '');

  // New category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('📁');
  const [showCatForm, setShowCatForm] = useState(false);

  // New product form
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [showProdForm, setShowProdForm] = useState(false);

  // Editing states
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');

  const categoryProducts = products[activeCategory] || [];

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

  const handleAddProduct = () => {
    if (!newProdName.trim() || !newProdPrice) return;
    addProduct(activeCategory, newProdName.trim(), parseFloat(newProdPrice));
    setNewProdName('');
    setNewProdPrice('');
    setShowProdForm(false);
  };

  const startEditProd = (prod) => {
    setEditingProdId(prod.id);
    setEditProdName(prod.name);
    setEditProdPrice(String(prod.price));
  };

  const saveEditProd = (prodId) => {
    if (!editProdName.trim() || !editProdPrice) return;
    updateProduct(activeCategory, prodId, {
      name: editProdName.trim().toUpperCase(),
      price: parseFloat(editProdPrice),
    });
    setEditingProdId(null);
  };

  const handleReset = () => {
    if (!window.confirm('Menü varsayılan haline döndürülecek. Emin misiniz?')) return;
    resetMenu();
    setActiveCategory(useMenuStore.getState().categories[0]?.id || '');
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: Category management */}
      <div className="w-[240px] shrink-0 h-full flex flex-col bg-surface-muted border-r border-border overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-white shrink-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">Kategoriler</span>
          <button
            onClick={() => setShowCatForm(!showCatForm)}
            className="w-6 h-6 flex items-center justify-center rounded bg-charcoal text-white hover:bg-charcoal-light transition"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Add category form */}
        {showCatForm && (
          <div className="p-2 border-b border-border bg-white shrink-0">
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
                className="flex-1 h-7 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition"
              >
                Ekle
              </button>
              <button
                onClick={() => setShowCatForm(false)}
                className="h-7 px-2 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition"
              >
                İptal
              </button>
            </div>
          </div>
        )}

        {/* Category list */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          <div className="flex flex-col gap-0.5 p-1.5">
            {categories.map(cat => {
              const isActive = activeCategory === cat.id;
              const isEditing = editingCatId === cat.id;
              const count = (products[cat.id] || []).length;

              return (
                <div
                  key={cat.id}
                  className={`group rounded-lg transition-colors ${
                    isActive ? 'bg-white border border-border shadow-sm' : 'hover:bg-white/60 border border-transparent'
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
                      <button onClick={() => saveEditCat(cat.id)} className="w-6 h-6 flex items-center justify-center rounded hover:bg-pos-green-light text-pos-green">
                        <Check size={13} />
                      </button>
                      <button onClick={() => setEditingCatId(null)} className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-text-muted">
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <div
                      className="flex items-center gap-2 px-3 py-2.5 cursor-pointer"
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span className="text-[15px] leading-none shrink-0">{cat.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className={`text-[12px] font-bold leading-tight truncate ${isActive ? 'text-text-primary' : 'text-text-secondary'}`}>
                          {cat.name}
                        </div>
                        <div className="text-[10px] text-text-muted">{count} ürün</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); startEditCat(cat); }}
                          title="Kategoriyi Düzenle"
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted hover:text-text-primary transition"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id); }}
                          title="Kategoriyi Sil"
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-pos-red-light hover:bg-pos-red text-pos-red hover:text-white active:scale-90 transition"
                        >
                          <Trash2 size={13} />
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
            className="flex items-center justify-center gap-1.5 w-full h-8 text-[11px] font-bold text-text-muted bg-gray-100 rounded-lg hover:bg-gray-200 transition"
          >
            <RotateCcw size={12} />
            Varsayılana sıfırla
          </button>
        </div>
      </div>

      {/* Right: Product management for selected category */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-white shrink-0">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wide">
            Ürünler {activeCategory && `— ${categories.find(c => c.id === activeCategory)?.name || ''}`}
          </span>
          {activeCategory && (
            <button
              onClick={() => setShowProdForm(!showProdForm)}
              className="w-6 h-6 flex items-center justify-center rounded bg-charcoal text-white hover:bg-charcoal-light transition"
            >
              <Plus size={14} />
            </button>
          )}
        </div>

        {/* Add product form */}
        {showProdForm && activeCategory && (
          <div className="flex items-center gap-1.5 p-2 border-b border-border bg-white shrink-0">
            <input
              type="text"
              placeholder="Ürün adı"
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              className="flex-1 px-2 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter"
              autoFocus
            />
            <input
              type="number"
              placeholder="Fiyat"
              value={newProdPrice}
              onChange={(e) => setNewProdPrice(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddProduct()}
              className="w-[90px] px-2 h-8 text-[12px] border border-border rounded outline-none focus:border-charcoal-lighter"
              step="0.01"
              min="0"
            />
            <button
              onClick={handleAddProduct}
              className="h-8 px-3 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition"
            >
              Ekle
            </button>
            <button
              onClick={() => setShowProdForm(false)}
              className="h-8 px-2 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition"
            >
              İptal
            </button>
          </div>
        )}

        {/* Product list */}
        <div className="flex-1 overflow-y-auto p-2">
          {!activeCategory ? (
            <div className="flex items-center justify-center h-full text-[13px] text-text-muted">
              Soldaki listeden bir kategori seçin
            </div>
          ) : categoryProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-[13px] text-text-muted">Bu kategoride ürün yok.</p>
              <button
                onClick={() => setShowProdForm(true)}
                className="mt-2 flex items-center gap-1 text-[12px] font-bold text-pos-blue hover:underline"
              >
                <Plus size={13} />
                Ürün ekle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {categoryProducts.map(product => {
                const isEditing = editingProdId === product.id;

                if (isEditing) {
                  return (
                    <div key={product.id} className="flex flex-col gap-1.5 p-2 bg-white border-2 border-pos-blue rounded-lg">
                      <input
                        type="text"
                        value={editProdName}
                        onChange={(e) => setEditProdName(e.target.value)}
                        className="w-full px-2 h-7 text-[12px] font-bold border border-border rounded outline-none"
                        autoFocus
                      />
                      <input
                        type="number"
                        value={editProdPrice}
                        onChange={(e) => setEditProdPrice(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveEditProd(product.id)}
                        className="w-full px-2 h-7 text-[12px] border border-border rounded outline-none"
                        step="0.01"
                        min="0"
                      />
                      <div className="flex gap-1">
                        <button
                          onClick={() => saveEditProd(product.id)}
                          className="flex-1 h-7 text-[11px] font-bold bg-pos-green text-white rounded hover:brightness-110 transition"
                        >
                          Kaydet
                        </button>
                        <button
                          onClick={() => setEditingProdId(null)}
                          className="h-7 px-2 text-[11px] font-bold text-text-muted bg-gray-100 rounded hover:bg-gray-200 transition"
                        >
                          İptal
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={product.id}
                    onClick={() => startEditProd(product)}
                    className="relative flex flex-col items-center justify-center gap-1 p-3 min-h-[90px] bg-white border border-border rounded-xl text-center cursor-pointer hover:border-pos-blue active:scale-98 transition shadow-xs select-none"
                  >
                    <span className="text-[13px] font-bold text-text-primary leading-tight px-1">
                      {product.name}
                    </span>
                    <span className="text-[14px] font-black text-pos-green tabular-nums">
                      {formatTL(product.price)}
                    </span>

                    {/* Touch-friendly actions - permanently visible */}
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditProd(product);
                        }}
                        title="Düzenle"
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted hover:text-text-primary shadow-xs transition"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeProduct(activeCategory, product.id);
                        }}
                        title="Sil"
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-pos-red-light hover:bg-pos-red text-pos-red hover:text-white active:scale-90 shadow-xs transition"
                      >
                        <Trash2 size={12} />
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

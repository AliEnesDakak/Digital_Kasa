import { useState } from 'react';
import { Plus, UserRound, Trash2, Edit2, Check, X } from 'lucide-react';

export default function Waiters() {
  const [waiters, setWaiters] = useState([
    { id: 1, name: 'Ahmet Yılmaz', active: true },
    { id: 2, name: 'Mehmet Kaya', active: true },
    { id: 3, name: 'Ayşe Demir', active: false },
  ]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const addWaiter = () => {
    if (!newName.trim()) return;
    setWaiters([...waiters, { id: Date.now(), name: newName.trim(), active: true }]);
    setNewName('');
  };

  const removeWaiter = (id) => {
    setWaiters(waiters.filter(w => w.id !== id));
  };

  const toggleActive = (id) => {
    setWaiters(waiters.map(w => w.id === id ? { ...w, active: !w.active } : w));
  };

  const startEdit = (waiter) => {
    setEditingId(waiter.id);
    setEditName(waiter.name);
  };

  const saveEdit = (id) => {
    if (!editName.trim()) return;
    setWaiters(waiters.map(w => w.id === id ? { ...w, name: editName.trim() } : w));
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-[600px] mx-auto p-5">
        <h2 className="text-[18px] font-extrabold text-text-primary mb-4">Garsonlar</h2>

        {/* Add waiter */}
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Yeni garson adı..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addWaiter()}
            className="flex-1 px-3 h-10 text-[13px] bg-white border border-border rounded-lg outline-none focus:border-charcoal-lighter placeholder:text-text-muted"
          />
          <button
            onClick={addWaiter}
            className="flex items-center gap-1.5 px-4 h-10 bg-charcoal text-white text-[13px] font-bold rounded-lg hover:bg-charcoal-light transition"
          >
            <Plus size={15} />
            Ekle
          </button>
        </div>

        {/* Waiter list */}
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          {waiters.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-text-muted">Henüz garson eklenmemiş.</p>
            </div>
          ) : (
            waiters.map(waiter => (
              <div key={waiter.id} className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 hover:bg-surface-muted group">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${waiter.active ? 'bg-pos-green-light text-pos-green' : 'bg-gray-100 text-gray-400'}`}>
                  <UserRound size={16} />
                </div>

                {editingId === waiter.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit(waiter.id)}
                      className="flex-1 px-2 h-8 text-[13px] border border-border rounded outline-none"
                      autoFocus
                    />
                    <button onClick={() => saveEdit(waiter.id)} className="w-7 h-7 flex items-center justify-center rounded hover:bg-pos-green-light text-pos-green">
                      <Check size={14} />
                    </button>
                    <button onClick={() => setEditingId(null)} className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-100 text-text-muted">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex-1">
                      <span className="text-[13px] font-semibold text-text-primary">{waiter.name}</span>
                      <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-medium ${waiter.active ? 'bg-pos-green-light text-pos-green' : 'bg-gray-100 text-gray-400'}`}>
                        {waiter.active ? 'Aktif' : 'Pasif'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => toggleActive(waiter.id)} className="h-7 px-2 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted text-[10px] font-bold transition cursor-pointer">
                        {waiter.active ? 'Pasif' : 'Aktif'}
                      </button>
                      <button onClick={() => startEdit(waiter)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 active:scale-90 text-text-muted transition cursor-pointer" title="Düzenle">
                        <Edit2 size={13} />
                      </button>
                      <button onClick={() => removeWaiter(waiter.id)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-pos-red-light hover:bg-pos-red text-pos-red hover:text-white active:scale-90 transition cursor-pointer" title="Sil">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

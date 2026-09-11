import { useState } from 'react';

const tabs = [
  { id: 'ozet', label: 'Özet' },
  { id: 'harcamalar', label: 'Harcamalar' },
  { id: 'adisyonlar', label: 'Adisyonlar' },
  { id: 'odemeler', label: 'Ödemeler' },
  { id: 'urun-raporu', label: 'Ürün Raporu' },
];

export default function SessionTabs({ activeTab, onTabChange, children }) {
  return (
    <div>
      {/* Tab bar */}
      <div className="flex border-b border-border bg-white">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-4 py-2.5 text-[12px] font-bold transition-colors relative ${
              activeTab === tab.id
                ? 'text-text-primary'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-charcoal rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-4">
        {children}
      </div>
    </div>
  );
}

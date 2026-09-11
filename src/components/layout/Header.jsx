import { Menu } from 'lucide-react';

export default function Header({ onToggleSidebar }) {
  return (
    <header className="h-[52px] bg-cream flex items-center px-4 border-b border-cream-border shrink-0">
      <button
        id="sidebar-toggle"
        onClick={onToggleSidebar}
        className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-cream-dark transition-colors"
      >
        <Menu size={20} strokeWidth={2} />
      </button>
      <h1 className="ml-3 text-[21px] tracking-normal text-charcoal select-none" style={{ fontFamily: "'Kalam', cursive", fontWeight: 700 }}>
        Ally Cafe
      </h1>
    </header>
  );
}

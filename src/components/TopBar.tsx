import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { LibraryUser } from '../types.ts';

export type AppView = 'catalog' | 'loans' | 'notifications' | 'admin';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  users: LibraryUser[];
  currentUser: LibraryUser;
  onSwitchUser: (userId: string) => void;
  unreadCount: number;
  overdueCount: number;
}

export function TopBar({
  activeView,
  onNavigate,
  users,
  currentUser,
  onSwitchUser,
  unreadCount,
  overdueCount,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'catalog', label: 'Katalog' },
    {
      id: 'loans',
      label: overdueCount > 0 ? `Rak Pinjaman (${overdueCount} terlambat)` : 'Rak Pinjaman',
    },
    {
      id: 'notifications',
      label: unreadCount > 0 ? `Notifikasi (${unreadCount})` : 'Notifikasi',
    },
    { id: 'admin', label: 'Dasbor Admin' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-serif text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] cursor-pointer"
        >
          Pustaka Aksara
        </button>

        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                  isActive
                    ? 'text-stone-950 font-semibold'
                    : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#1E3A8A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-stone-900 text-stone-50 rounded-lg hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            aria-expanded={menuOpen}
          >
            <span className="truncate max-w-[160px]">
              {currentUser.name} ({currentUser.role === 'admin' ? 'Admin' : 'Anggota'})
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-50">
              <div className="px-4 py-2 border-b border-stone-100">
                <p className="text-xs font-medium text-stone-500">
                  Pilih Akun Simulasi Sesi
                </p>
              </div>
              {users.map((user) => {
                const selected = user.id === currentUser.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      onSwitchUser(user.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-stone-50 transition-colors cursor-pointer ${
                      selected ? 'bg-stone-50' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {user.role === 'admin' ? 'Admin Pustakawan' : 'Anggota'} ·{' '}
                        <span className="font-mono">{user.memberCode}</span>
                      </p>
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#1E3A8A] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile secondary nav row */}
      <div className="md:hidden border-t border-stone-200 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#1E3A8A] font-semibold' : 'text-stone-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}

import {logout} from "../services/googleAuth";
import { Bookmark, Clapperboard, Compass, FolderOpen, SlidersHorizontal } from 'lucide-react';
import type { AppView } from '../director/types';

interface TopNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onResetSession: () => void;
  savedCount: number;
  isWorkspaceConnected: boolean;
  onOpenWorkspace: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  mobileLabel: string;
}> = [
  { id: 'studio', label: 'Director Studio', mobileLabel: 'Studio' },
  { id: 'system', label: 'Settings', mobileLabel: 'Settings' },
];

const SETTINGS_ITEMS = [
  { id: 'system', label: 'System' },
  { id: 'library', label: 'Library' },
  { id: 'guide', label: 'Guide' },
] as const;

function renderNavIcon(id: AppView, isActive: boolean) {
  const cls = `h-5 w-5 ${isActive ? 'text-amber-400' : 'text-[#8A93A2]'}`;
  switch (id) {
    case 'studio':
      return <Clapperboard className={cls} aria-hidden="true" />;
    case 'library':
      return <Bookmark className={cls} aria-hidden="true" />;
    case 'system':
      return <SlidersHorizontal className={cls} aria-hidden="true" />;
    case 'guide':
      return <Compass className={cls} aria-hidden="true" />;
  }
}

export function TopNav({
  activeView,
  onSelectView,
  onResetSession,
  savedCount,
  isWorkspaceConnected,
  onOpenWorkspace,
}: TopNavProps) {
  const primaryView = activeView === 'studio' ? 'studio' : 'system';
  return (
    <>
      <header className="border-b border-white/[0.08] bg-[#0B0D11]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-1 px-2 py-1 sm:gap-3 sm:px-6 sm:py-4">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('studio')}
            className="font-display text-base font-semibold tracking-tight text-[#F3F5F8] sm:text-lg whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded min-h-[40px] flex items-center"
          >
            Gentermann
          </button>

          {/* Zone 2: Desktop navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-3 xl:gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === primaryView;
              const labelText = item.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded ${
                    isActive
                      ? 'text-[#F3F5F8]'
                      : 'text-[#949CA8] hover:text-[#E6E9EF]'
                  }`}
                >
                  {labelText}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Workspace hub + New Session */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#151922] px-1 sm:px-3 py-2 text-xs font-medium text-[#E6E9EF] transition-colors duration-150 hover:border-amber-400/50 hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <FolderOpen className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden sm:inline">Drive &amp; Chat</span>
              <span className="sm:hidden">ไฟล์</span>
              {isWorkspaceConnected && (
                <span
                  aria-label="เชื่อมต่อ Google แล้ว"
                  className="h-2 w-2 rounded-full bg-emerald-400"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onResetSession}
              className="min-h-[40px] rounded-lg border border-white/[0.12] bg-[#151922] px-1 sm:px-3.5 py-2 text-xs font-medium text-[#E6E9EF] transition-colors duration-150 hover:border-white/[0.22] hover:bg-[#1C222E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <span className="sm:hidden">เริ่มใหม่</span><span className="hidden sm:inline">New Session</span>
            </button>
            <button type="button" className="min-h-10 text-xs text-gray-300 hover:text-white" onClick={()=>void logout()}>ออกจากระบบ</button>
          </div>
        </div>
      </header>

      {primaryView === 'system' && (
        <nav aria-label="Settings" className="mx-auto flex max-w-[1440px] justify-center gap-1 px-2 pt-3 md:gap-3">
          {SETTINGS_ITEMS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectView(id)}
              aria-current={activeView === id ? 'page' : undefined}
              className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-2 text-sm focus-visible:ring-2 focus-visible:ring-amber-400 md:px-4 ${
                activeView === id ? 'bg-amber-400/10 text-amber-400' : 'text-gray-300 hover:bg-white/5'
              }`}
            >
              {renderNavIcon(id, activeView === id)}
              {label}
              {id === 'library' && savedCount > 0 && <span className="text-xs">({savedCount})</span>}
            </button>
          ))}
        </nav>
      )}

      {/* Fixed Bottom Tab Bar on Mobile View (< md) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-2 border-t border-white/[0.08] bg-[#0B0D11]/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === primaryView;
          const labelText = item.mobileLabel;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {renderNavIcon(item.id, isActive)}
              <span
                className={`whitespace-nowrap ${
                  isActive ? 'text-amber-400' : 'text-[#8A93A2]'
                }`}
              >
                {labelText}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

'use client';

import Link from 'next/link';
import { ChevronLeft, Settings, type LucideIcon } from 'lucide-react';

export type AdminSidebarMenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type AdminSidebarNavProps = {
  items: AdminSidebarMenuItem[];
  pathname: string | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  toggleAriaLabel?: string;
  onNavigate?: () => void;
};

type MenuGroup = {
  label: string;
  hrefs: string[];
};

const MENU_GROUPS: MenuGroup[] = [
  { label: '개요', hrefs: ['/admin'] },
  {
    label: '콘텐츠',
    hrefs: ['/admin/user-reports', '/admin/manse', '/admin/prompts', '/admin/prompt-preview'],
  },
  { label: '설정', hrefs: ['/admin/reports', '/admin/api-settings'] },
];

function isItemActive(pathname: string | null, href: string) {
  if (!pathname) {
    return false;
  }

  if (href === '/admin') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupMenuItems(items: AdminSidebarMenuItem[]) {
  return MENU_GROUPS.map((group) => ({
    label: group.label,
    items: group.hrefs
      .map((href) => items.find((item) => item.href === href))
      .filter((item): item is AdminSidebarMenuItem => Boolean(item)),
  })).filter((group) => group.items.length > 0);
}

export default function AdminSidebarNav({
  items,
  pathname,
  collapsed,
  onToggleCollapsed,
  toggleAriaLabel,
  onNavigate,
}: AdminSidebarNavProps) {
  const groupedItems = groupMenuItems(items);

  return (
    <div className="flex h-full flex-col bg-gray-900">
      <div className="flex h-16 items-center justify-between border-b border-gray-800 px-4">
        {!collapsed ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-100">
            <Settings size={18} className="text-amber-400" />
            관리자
          </div>
        ) : (
          <Settings size={18} className="mx-auto text-amber-400" />
        )}
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="rounded-md p-2 text-gray-400 transition hover:bg-gray-800 hover:text-gray-100"
          aria-label={toggleAriaLabel ?? (collapsed ? '사이드바 펼치기' : '사이드바 접기')}
        >
          <ChevronLeft size={18} className={collapsed ? 'rotate-180 transform' : ''} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <div className="space-y-5">
          {groupedItems.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(pathname, item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={[
                        'flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition',
                        collapsed ? 'justify-center' : 'gap-3',
                        active
                          ? 'bg-amber-400 text-gray-950 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.8)]'
                          : 'text-gray-300 hover:bg-gray-800 hover:text-white',
                      ].join(' ')}
                    >
                      <Icon size={18} className="shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-gray-800 p-2">
        <Link
          href="/"
          onClick={onNavigate}
          className={[
            'flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-gray-400 transition hover:bg-gray-800 hover:text-gray-100',
            collapsed ? 'justify-center' : 'gap-3',
          ].join(' ')}
          title={collapsed ? '메인으로' : undefined}
        >
          <ChevronLeft size={18} className="rotate-180 transform" />
          {!collapsed && <span>메인으로</span>}
        </Link>
      </div>
    </div>
  );
}

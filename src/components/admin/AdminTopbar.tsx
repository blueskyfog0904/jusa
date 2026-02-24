'use client';

import { Menu, ChevronRight, type LucideIcon } from 'lucide-react';

export type AdminTopbarMenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type AdminTopbarProps = {
  pathname: string | null;
  items: AdminTopbarMenuItem[];
  onMobileMenuToggle: () => void;
};

function resolveCurrentItem(pathname: string | null, items: AdminTopbarMenuItem[]) {
  if (!pathname) {
    return null;
  }

  const sorted = [...items].sort((a, b) => b.href.length - a.href.length);

  return (
    sorted.find((item) => {
      if (item.href === '/admin') {
        return pathname === '/admin';
      }

      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    }) ?? null
  );
}

function resolveBreadcrumb(pathname: string | null, currentLabel: string) {
  if (!pathname) {
    return ['관리자'];
  }

  if (pathname === '/admin') {
    return ['관리자', currentLabel];
  }

  const segments = pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  const firstSegment = segments[0] ?? '';

  if (!firstSegment) {
    return ['관리자', currentLabel];
  }

  if (segments.length === 1) {
    return ['관리자', currentLabel];
  }

  return ['관리자', currentLabel, `상세 ${segments[segments.length - 1]}`];
}

export default function AdminTopbar({ pathname, items, onMobileMenuToggle }: AdminTopbarProps) {
  const currentItem = resolveCurrentItem(pathname, items);
  const currentLabel = currentItem?.label ?? '관리자';
  const breadcrumbItems = resolveBreadcrumb(pathname, currentLabel);

  return (
    <header className="sticky top-0 z-20 border-b border-gray-800 bg-gray-950/95 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-4 md:px-6">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-800 text-gray-300 transition hover:bg-gray-900 hover:text-white md:hidden"
          aria-label="모바일 메뉴 열기"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-1 text-xs text-gray-400">
            {breadcrumbItems.map((item, index) => (
              <div key={`${item}-${index}`} className="flex items-center gap-1">
                {index > 0 && <ChevronRight size={12} className="text-gray-600" />}
                <span className={index === breadcrumbItems.length - 1 ? 'text-gray-300' : ''}>{item}</span>
              </div>
            ))}
          </div>
          <h1 className="truncate text-lg font-semibold text-white md:text-xl">{currentLabel}</h1>
        </div>
      </div>
    </header>
  );
}

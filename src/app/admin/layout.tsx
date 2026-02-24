'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Cpu,
  Database,
  Eye,
  FileText,
  LayoutDashboard,
  MessageSquare,
  type LucideIcon,
  Users,
} from 'lucide-react';

import AdminSidebarNav from '@/components/admin/AdminSidebarNav';
import AdminTopbar from '@/components/admin/AdminTopbar';
import SidebarResizeHandle from '@/components/admin/SidebarResizeHandle';
import {
  DEFAULT_ADMIN_UI_PREFERENCES,
  readAdminUiPreferences,
  writeAdminUiPreferences,
} from '@/lib/admin/uiPreferences';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export type AdminMenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const ADMIN_MENU_ITEMS: AdminMenuItem[] = [
  { href: '/admin', label: '대시보드', icon: LayoutDashboard },
  { href: '/admin/user-reports', label: '사용자 리포트 관리', icon: Users },
  { href: '/admin/manse', label: '만세력 관리', icon: Database },
  { href: '/admin/prompts', label: '프롬프트 관리', icon: MessageSquare },
  { href: '/admin/prompt-preview', label: '프롬프트 미리보기', icon: Eye },
  { href: '/admin/reports', label: '보고서 설정', icon: FileText },
  { href: '/admin/api-settings', label: 'API 설정', icon: Cpu },
];

const SIDEBAR_MIN_WIDTH = 220;
const SIDEBAR_MAX_WIDTH = 420;
const SIDEBAR_COLLAPSED_WIDTH = 72;

export function clampSidebarWidth(width: number, min = SIDEBAR_MIN_WIDTH, max = SIDEBAR_MAX_WIDTH) {
  return Math.min(max, Math.max(min, width));
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_ADMIN_UI_PREFERENCES.sidebarWidth);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(DEFAULT_ADMIN_UI_PREFERENCES.sidebarCollapsed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hydratedPreferences, setHydratedPreferences] = useState(false);

  useEffect(() => {
    const preferences = readAdminUiPreferences();

    const frameId = window.requestAnimationFrame(() => {
      setSidebarWidth(clampSidebarWidth(preferences.sidebarWidth));
      setSidebarCollapsed(preferences.sidebarCollapsed);
      setHydratedPreferences(true);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setMobileMenuOpen(false);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [pathname]);

  useEffect(() => {
    if (!hydratedPreferences) {
      return;
    }

    writeAdminUiPreferences({
      sidebarWidth: clampSidebarWidth(sidebarWidth),
      sidebarCollapsed,
    });
  }, [hydratedPreferences, sidebarCollapsed, sidebarWidth]);

  const onSidebarResize = useCallback((nextWidth: number) => {
    setSidebarCollapsed(false);
    setSidebarWidth(clampSidebarWidth(nextWidth));
  }, []);

  const onSidebarCollapseToggle = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const resolvedSidebarWidth = useMemo(() => {
    return sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : clampSidebarWidth(sidebarWidth);
  }, [sidebarCollapsed, sidebarWidth]);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="모바일 메뉴 닫기"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-40 w-72 border-r border-gray-800 bg-gray-900 shadow-xl transition-transform duration-200 md:hidden',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <AdminSidebarNav
          items={ADMIN_MENU_ITEMS}
          pathname={pathname}
          collapsed={false}
          onToggleCollapsed={() => setMobileMenuOpen(false)}
          toggleAriaLabel="모바일 메뉴 닫기"
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </aside>

      <div className="flex min-h-screen">
        <aside
          className="hidden shrink-0 border-r border-gray-800 bg-gray-900 md:block"
          style={{ width: `${resolvedSidebarWidth}px` }}
        >
          <AdminSidebarNav
            items={ADMIN_MENU_ITEMS}
            pathname={pathname}
            collapsed={sidebarCollapsed}
            onToggleCollapsed={onSidebarCollapseToggle}
          />
        </aside>

        <SidebarResizeHandle
          width={resolvedSidebarWidth}
          min={SIDEBAR_MIN_WIDTH}
          max={SIDEBAR_MAX_WIDTH}
          disabled={sidebarCollapsed}
          onResize={onSidebarResize}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <AdminTopbar
            pathname={pathname}
            items={ADMIN_MENU_ITEMS}
            onMobileMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
          />

          <main className="flex-1 overflow-auto">
            <div className="mx-auto w-full max-w-7xl px-4 py-4 md:px-6 md:py-6">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

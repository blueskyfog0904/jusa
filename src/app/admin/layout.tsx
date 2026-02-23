'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Database, MessageSquare, ChevronLeft, Settings, Cpu, FileText, Eye, Users } from 'lucide-react';

interface AdminLayoutProps {
    children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    const pathname = usePathname();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const menuItems = [
        { href: '/admin', label: '대시보드', icon: LayoutDashboard },
        { href: '/admin/user-reports', label: '사용자 리포트 관리', icon: Users },
        { href: '/admin/manse', label: '만세력 관리', icon: Database },
        { href: '/admin/prompts', label: '프롬프트 관리', icon: MessageSquare },
        { href: '/admin/prompt-preview', label: '프롬프트 미리보기', icon: Eye },
        { href: '/admin/reports', label: '보고서 설정', icon: FileText },
        { href: '/admin/api-settings', label: 'API 설정', icon: Cpu },
    ];

    return (
        <div className="min-h-screen bg-gray-950 flex">
            {/* Sidebar */}
            <aside 
                className={`bg-gray-900 border-r border-gray-800 transition-all duration-300 ${
                    sidebarCollapsed ? 'w-16' : 'w-64'
                }`}
            >
                {/* Logo */}
                <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
                    {!sidebarCollapsed && (
                        <div className="flex items-center gap-2">
                            <Settings className="text-amber-400" size={24} />
                            <span className="text-lg font-bold gold-text">관리자</span>
                        </div>
                    )}
                    <button
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        className="p-2 rounded-lg hover:bg-gray-800 text-gray-400 transition-colors"
                    >
                        <ChevronLeft 
                            size={20} 
                            className={`transform transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`}
                        />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="p-2 space-y-1">
                    {menuItems.map((item) => {
                        const isActive = pathname === item.href || 
                            (item.href !== '/admin' && pathname?.startsWith(item.href));
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                                    isActive 
                                        ? 'bg-amber-500/20 text-amber-400' 
                                        : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                                }`}
                            >
                                <Icon size={20} />
                                {!sidebarCollapsed && (
                                    <span className="font-medium">{item.label}</span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Back to Main */}
                <div className="absolute bottom-0 left-0 right-0 p-2 border-t border-gray-800">
                    <Link
                        href="/"
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 hover:bg-gray-800 hover:text-gray-300 transition-all ${
                            sidebarCollapsed ? 'justify-center' : ''
                        }`}
                    >
                        <ChevronLeft size={20} />
                        {!sidebarCollapsed && <span>메인으로</span>}
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                {/* Header */}
                <header className="h-16 bg-gray-900/50 border-b border-gray-800 flex items-center px-6">
                    <h1 className="text-xl font-bold text-white">
                        {menuItems.find(item => 
                            pathname === item.href || 
                            (item.href !== '/admin' && pathname?.startsWith(item.href))
                        )?.label || '관리자'}
                    </h1>
                </header>

                {/* Content */}
                <div className="p-6">
                    {children}
                </div>
            </main>
        </div>
    );
}

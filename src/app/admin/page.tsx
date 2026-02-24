'use client';

import React, { useState, useEffect } from 'react';
import { Database, MessageSquare, Cpu, FileText } from 'lucide-react';
import Link from 'next/link';
import AdminDashboardHeader from '@/components/admin/AdminDashboardHeader';
import AdminDashboardCardGrid, { type AdminCardItem } from '@/components/admin/AdminDashboardCardGrid';
import AdminGuidePanel from '@/components/admin/AdminGuidePanel';

interface Stats {
    totalUsers: number;
    totalAnalyses: number;
    manseSettings: number;
    promptSettings: number;
    reportSettings: number;
    aiSettings: number;
}

interface AdminSetting {
    category: 'manse' | 'prompt' | 'system' | 'ai' | 'report';
}

export function buildAdminCardItems(stats: Stats, loading: boolean): AdminCardItem[] {
    return [
        {
            href: '/admin/manse',
            label: '만세력 관리',
            description: '천간, 지지, 오행, 지장간 데이터 관리',
            icon: Database,
            count: stats.manseSettings,
            loading,
        },
        {
            href: '/admin/prompts',
            label: '프롬프트 관리',
            description: 'AI 분석에 사용되는 프롬프트 편집',
            icon: MessageSquare,
            count: stats.promptSettings,
            loading,
        },
        {
            href: '/admin/reports',
            label: '보고서 설정',
            description: '표지/TOC/폰트 배율 등 보고서 출력 설정',
            icon: FileText,
            count: stats.reportSettings,
            loading,
        },
        {
            href: '/admin/api-settings',
            label: 'API 설정',
            description: 'AI 모델 및 제공자 설정',
            icon: Cpu,
            count: stats.aiSettings,
            loading,
        },
    ];
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<Stats>({
                totalUsers: 0,
                totalAnalyses: 0,
                manseSettings: 0,
                promptSettings: 0,
                reportSettings: 0,
                aiSettings: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const settingsRes = await fetch('/api/admin/settings');
            const settingsData = await settingsRes.json();
            
            if (settingsData.success) {
                const settings: AdminSetting[] = settingsData.data || [];
                const manseCount = settings.filter((s) => s.category === 'manse').length;
                const promptCount = settings.filter((s) => s.category === 'prompt').length;
                const reportCount = settings.filter((s) => s.category === 'report').length;
                const aiCount = settings.filter((s) => s.category === 'ai').length;
                
                setStats(prev => ({
                    ...prev,
                    manseSettings: manseCount,
                    promptSettings: promptCount,
                    reportSettings: reportCount,
                    aiSettings: aiCount
                }));
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const cardItems = buildAdminCardItems(stats, loading);

    return (
        <div className="space-y-6">
            <AdminDashboardHeader
                title="인생길라잡이 관리자"
                subtitle="만세력 데이터, AI 프롬프트, API 설정을 관리할 수 있습니다."
                action={
                    <Link href="/" className="btn-secondary px-4 py-2 text-sm">
                        목록 보기
                    </Link>
                }
            />
            <AdminDashboardCardGrid items={cardItems} />
            <AdminGuidePanel />
        </div>
    );
}

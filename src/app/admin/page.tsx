'use client';

import React, { useState, useEffect } from 'react';
import { Database, MessageSquare, Users, Cpu, ChevronRight, FileText } from 'lucide-react';
import Link from 'next/link';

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

    const quickLinks = [
        { 
            href: '/admin/manse', 
            label: '만세력 관리', 
            desc: '천간, 지지, 오행, 지장간 데이터 관리', 
            icon: Database,
            count: stats.manseSettings
        },
        { 
            href: '/admin/prompts', 
            label: '프롬프트 관리', 
            desc: 'AI 분석에 사용되는 프롬프트 편집', 
            icon: MessageSquare,
            count: stats.promptSettings 
        },
        { 
            href: '/admin/reports', 
            label: '보고서 설정', 
            desc: '표지/TOC/폰트 배율 등 보고서 출력 설정', 
            icon: FileText,
            count: stats.reportSettings
        },
        { 
            href: '/admin/api-settings', 
            label: 'API 설정', 
            desc: 'AI 모델 및 제공자 설정', 
            icon: Cpu,
            count: stats.aiSettings 
        },
    ];

    return (
        <div className="space-y-6">
            {/* Welcome */}
            <div className="eastern-card p-6">
                <h2 className="text-2xl font-bold gold-text mb-2">인생길라잡이 관리자</h2>
                <p className="text-gray-400">만세력 데이터, AI 프롬프트, API 설정을 관리할 수 있습니다.</p>
            </div>

            {/* Quick Links */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {quickLinks.map((link, index) => {
                    const Icon = link.icon;
                    return (
                        <Link 
                            key={index}
                            href={link.href}
                            className="eastern-card p-5 hover:border-amber-500/50 transition-all group"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-xl bg-amber-500/10">
                                        <Icon size={24} className="text-amber-400" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white group-hover:text-amber-400 transition-colors">
                                            {link.label}
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-0.5">{link.desc}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-2xl font-bold text-amber-400">
                                        {loading ? '...' : link.count}
                                    </span>
                                    <ChevronRight size={20} className="text-gray-600 group-hover:text-amber-400 transition-colors" />
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Registered Users */}
            <div className="eastern-card p-5">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-green-500/10">
                        <Users size={24} className="text-green-400" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-white">등록된 사주</h3>
                        <p className="text-sm text-gray-500">분석 완료된 사주 정보</p>
                    </div>
                    <Link 
                        href="/"
                        className="btn-secondary text-sm px-4 py-2"
                    >
                        목록 보기
                    </Link>
                </div>
            </div>

            {/* Info Box */}
            <div className="bg-gray-900/50 rounded-xl p-5 border border-gray-800/50">
                <h3 className="font-bold text-gray-300 mb-3">📋 사용 안내</h3>
                <ul className="space-y-1.5 text-gray-500 text-sm">
                    <li>• <span className="text-amber-400/80">만세력 관리</span>: 사주 계산의 기초 데이터를 수정합니다.</li>
                    <li>• <span className="text-amber-400/80">프롬프트 관리</span>: AI 분석 시 사용하는 프롬프트를 편집합니다.</li>
                    <li>• <span className="text-amber-400/80">API 설정</span>: AI 제공자와 모델을 선택합니다.</li>
                </ul>
            </div>
        </div>
    );
}

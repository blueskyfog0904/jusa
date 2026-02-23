'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { SajuResult } from '@/lib/manse';

interface ReportViewProps {
    report: string;
    sajuData?: SajuResult;
}

// Five Elements color mapping
const elementColors: Record<string, { bg: string; text: string; glow: string }> = {
    '목': { bg: 'rgba(34, 197, 94, 0.15)', text: '#4ade80', glow: 'rgba(34, 197, 94, 0.3)' },
    '화': { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', glow: 'rgba(239, 68, 68, 0.3)' },
    '토': { bg: 'rgba(234, 179, 8, 0.15)', text: '#facc15', glow: 'rgba(234, 179, 8, 0.3)' },
    '금': { bg: 'rgba(226, 232, 240, 0.15)', text: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.3)' },
    '수': { bg: 'rgba(59, 130, 246, 0.15)', text: '#60a5fa', glow: 'rgba(59, 130, 246, 0.3)' },
};

const getElementFromGan = (gan: string): string => {
    const ganToElement: Record<string, string> = {
        '갑': '목', '을': '목',
        '병': '화', '정': '화',
        '무': '토', '기': '토',
        '경': '금', '신': '금',
        '임': '수', '계': '수',
    };
    return ganToElement[gan] || '토';
};

interface PillarCardProps {
    label: string;
    subLabel: string;
    gan: string;
    ji: string;
    tenGod?: string;
    isCenter?: boolean;
}

function PillarCard({ label, subLabel, gan, ji, tenGod, isCenter }: PillarCardProps) {
    const element = getElementFromGan(gan);
    const colors = elementColors[element] || elementColors['토'];

    return (
        <div className="flex flex-col items-center gap-3">
            {/* Pillar Label */}
            <div className="text-center">
                <span className={`text-sm font-medium ${isCenter ? 'gold-text' : 'text-gray-400'}`}>
                    {label}
                </span>
                <span className="block text-xs text-gray-500">{subLabel}</span>
            </div>

            {/* Pillar Box */}
            <div
                className={`
                    relative w-16 sm:w-20 rounded-xl overflow-hidden
                    ${isCenter ? 'ring-2 ring-amber-500/50' : ''}
                `}
                style={{
                    background: 'rgba(15, 23, 36, 0.95)',
                    border: isCenter ? '1px solid rgba(212, 168, 83, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)',
                    boxShadow: isCenter 
                        ? '0 0 25px rgba(212, 168, 83, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.05)'
                        : 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
                }}
            >
                {/* Gan (Heavenly Stem) */}
                <div
                    className="py-4 sm:py-5 text-center border-b"
                    style={{
                        background: colors.bg,
                        borderColor: 'rgba(255, 255, 255, 0.05)',
                    }}
                >
                    <span
                        className="text-2xl sm:text-3xl font-bold"
                        style={{ color: colors.text, textShadow: `0 0 10px ${colors.glow}` }}
                    >
                        {gan}
                    </span>
                </div>

                {/* Ji (Earthly Branch) */}
                <div
                    className="py-4 sm:py-5 text-center"
                    style={{ background: 'rgba(0, 0, 0, 0.2)' }}
                >
                    <span className="text-2xl sm:text-3xl font-bold text-white">
                        {ji}
                    </span>
                </div>
            </div>

            {/* Ten God Label */}
            <span className={`text-xs font-medium ${isCenter ? 'text-amber-400' : 'text-gray-500'}`}>
                {isCenter ? '본원(나)' : tenGod || ''}
            </span>
        </div>
    );
}

export default function ReportView({ report, sajuData }: ReportViewProps) {
    return (
        <div className="w-full max-w-4xl mx-auto space-y-8 px-4 py-8">
            {/* Header: Saju Chart */}
            {sajuData && (
                <div className="eastern-card p-6 sm:p-8 animate-fade-in-up">
                    {/* Title */}
                    <div className="text-center mb-8">
                        <h2 className="text-2xl sm:text-3xl font-bold gold-text mb-2">
                            사주 원국
                        </h2>
                        <p className="text-sm text-gray-500">四柱命式 · The Four Pillars of Destiny</p>
                    </div>

                    {/* Four Pillars Grid */}
                    <div className="flex justify-center gap-3 sm:gap-6">
                        <PillarCard
                            label="시주"
                            subLabel="Time"
                            gan={sajuData.hour.gan}
                            ji={sajuData.hour.ji}
                            tenGod={sajuData.hour.tenGod}
                        />
                        <PillarCard
                            label="일주"
                            subLabel="Day"
                            gan={sajuData.day.gan}
                            ji={sajuData.day.ji}
                            isCenter={true}
                        />
                        <PillarCard
                            label="월주"
                            subLabel="Month"
                            gan={sajuData.month.gan}
                            ji={sajuData.month.ji}
                            tenGod={sajuData.month.tenGod}
                        />
                        <PillarCard
                            label="년주"
                            subLabel="Year"
                            gan={sajuData.year.gan}
                            ji={sajuData.year.ji}
                            tenGod={sajuData.year.tenGod}
                        />
                    </div>

                    {/* Decorative Divider */}
                    <div className="mt-8 flex items-center justify-center gap-4">
                        <div className="h-px flex-1 bg-amber-500/30" />
                        <span className="text-amber-500/50 text-sm">✦</span>
                        <div className="h-px flex-1 bg-amber-500/30" />
                    </div>

                    {/* Quick Summary */}
                    <div className="mt-6 text-center">
                        <p className="text-sm text-gray-400">
                            일간 <span className="gold-text font-semibold">{sajuData.day.gan}</span>
                            {' · '}
                            오행 <span className="text-white font-medium">{getElementFromGan(sajuData.day.gan)}</span>
                        </p>
                    </div>
                </div>
            )}

            {/* AI Report Content */}
            <div className="eastern-card p-6 sm:p-10 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                {/* Report Header */}
                <div className="text-center mb-8 pb-6 border-b border-white/5">
                    <h2 className="text-xl sm:text-2xl font-bold gold-text mb-2">
                        사주 분석 리포트
                    </h2>
                    <p className="text-sm text-gray-500">AI가 분석한 당신의 사주입니다</p>
                </div>

                {/* Markdown Content */}
                <div className="report-content prose prose-invert prose-amber max-w-none">
                    <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                            h1: ({ children }) => (
                                <h1 className="text-2xl font-bold gold-text mt-8 mb-4 pb-2 border-b border-amber-500/20">
                                    {children}
                                </h1>
                            ),
                            h2: ({ children }) => (
                                <h2 className="text-xl font-bold text-white mt-6 mb-3 flex items-center gap-2">
                                    <span className="text-amber-500">◈</span>
                                    {children}
                                </h2>
                            ),
                            h3: ({ children }) => (
                                <h3 className="text-lg font-semibold text-gray-200 mt-5 mb-2">
                                    {children}
                                </h3>
                            ),
                            p: ({ children }) => (
                                <p className="text-gray-300 leading-relaxed mb-4">
                                    {children}
                                </p>
                            ),
                            ul: ({ children }) => (
                                <ul className="space-y-2 mb-4 pl-1">
                                    {children}
                                </ul>
                            ),
                            li: ({ children }) => (
                                <li className="text-gray-300 flex items-start gap-2">
                                    <span className="text-amber-500/60 mt-1.5">•</span>
                                    <span>{children}</span>
                                </li>
                            ),
                            strong: ({ children }) => (
                                <strong className="text-amber-400 font-semibold">
                                    {children}
                                </strong>
                            ),
                            blockquote: ({ children }) => (
                                <blockquote className="border-l-2 border-amber-500/50 pl-4 my-4 text-gray-400 italic">
                                    {children}
                                </blockquote>
                            ),
                        }}
                    >
                        {report}
                    </ReactMarkdown>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                <button 
                    className="btn-premium flex items-center justify-center gap-2"
                    onClick={() => alert('PDF 저장 기능은 준비중입니다.')}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    결과 저장하기 (PDF)
                </button>
                <button 
                    className="glass-input flex items-center justify-center gap-2 hover:border-amber-500/40 transition-colors cursor-pointer"
                    onClick={() => window.location.reload()}
                >
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="text-gray-300">다시 분석하기</span>
                </button>
            </div>

            {/* Footer */}
            <div className="text-center pt-4">
                <p className="text-xs text-gray-600">
                    이 분석은 AI가 생성한 것으로 참고용으로만 활용해 주세요
                </p>
            </div>
        </div>
    );
}

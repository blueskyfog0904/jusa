'use client';

import React from 'react';
import { DaewoonResult, DaewoonPillar } from '@/lib/manse';

interface DaewoonViewProps {
    daewoon: DaewoonResult;
    currentAge: number;
}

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

function DaewoonPillarCard({ pillar, isCurrent }: { pillar: DaewoonPillar; isCurrent: boolean }) {
    const element = getElementFromGan(pillar.gan);
    const colors = elementColors[element] || elementColors['토'];

    return (
        <div 
            className={`
                flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300
                ${isCurrent 
                    ? 'ring-2 ring-amber-500 bg-amber-500/10 scale-105' 
                    : 'bg-white/5 hover:bg-white/10'
                }
            `}
        >
            {/* Age Range */}
            <span className={`text-xs font-medium ${isCurrent ? 'text-amber-400' : 'text-gray-500'}`}>
                {pillar.startAge}~{pillar.endAge}세
            </span>

            {/* Pillar */}
            <div className="flex flex-col items-center">
                <span 
                    className="text-xl font-bold"
                    style={{ color: colors.text, textShadow: `0 0 8px ${colors.glow}` }}
                >
                    {pillar.gan}
                </span>
                <span className="text-xl font-bold text-white">
                    {pillar.ji}
                </span>
            </div>

            {/* Ten Gods */}
            <div className="text-center">
                <span className={`text-xs ${isCurrent ? 'text-amber-300' : 'text-gray-400'}`}>
                    {pillar.tenGod}
                </span>
            </div>
        </div>
    );
}

export default function DaewoonView({ daewoon, currentAge }: DaewoonViewProps) {
    return (
        <div className="eastern-card p-6 sm:p-8 animate-fade-in-up">
            {/* Header */}
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold gold-text mb-2">대운 (大運)</h2>
                <p className="text-sm text-gray-500">10년 주기 운세 · Ten-Year Luck Cycles</p>
            </div>

            {/* Info Badge */}
            <div className="flex justify-center gap-4 mb-6">
                <span className="px-3 py-1 rounded-full bg-white/5 text-sm text-gray-400">
                    {daewoon.direction === '순행' ? '↗ 순행' : '↙ 역행'}
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-sm text-amber-400">
                    현재 나이: {currentAge}세
                </span>
            </div>

            {/* Daewoon Grid */}
            <div className="grid grid-cols-5 gap-2 sm:gap-3 overflow-x-auto">
                {daewoon.pillars.slice(0, 5).map((pillar, index) => (
                    <DaewoonPillarCard
                        key={index}
                        pillar={pillar}
                        isCurrent={currentAge >= pillar.startAge && currentAge <= pillar.endAge}
                    />
                ))}
            </div>

            {/* Second Row */}
            <div className="grid grid-cols-5 gap-2 sm:gap-3 mt-3">
                {daewoon.pillars.slice(5, 10).map((pillar, index) => (
                    <DaewoonPillarCard
                        key={index + 5}
                        pillar={pillar}
                        isCurrent={currentAge >= pillar.startAge && currentAge <= pillar.endAge}
                    />
                ))}
            </div>

            {/* Decorative Divider */}
            <div className="mt-8 flex items-center justify-center gap-4">
                <div className="h-px flex-1 bg-amber-500/30" />
                <span className="text-amber-500/50 text-sm">✦</span>
                <div className="h-px flex-1 bg-amber-500/30" />
            </div>

            {/* Current Cycle Summary */}
            {daewoon.pillars.find(p => currentAge >= p.startAge && currentAge <= p.endAge) && (
                <div className="mt-6 text-center">
                    <p className="text-sm text-gray-400">
                        현재 대운:{' '}
                        <span className="gold-text font-semibold">
                            {daewoon.pillars.find(p => currentAge >= p.startAge && currentAge <= p.endAge)?.gan}
                            {daewoon.pillars.find(p => currentAge >= p.startAge && currentAge <= p.endAge)?.ji}
                        </span>
                        {' '}({daewoon.pillars.find(p => currentAge >= p.startAge && currentAge <= p.endAge)?.tenGod})
                    </p>
                </div>
            )}
        </div>
    );
}

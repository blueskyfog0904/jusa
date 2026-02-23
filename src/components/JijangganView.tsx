'use client';

import React from 'react';

interface JijangganInfo {
    branch: string;
    bongi: string;
    junggi?: string;
    yeogi?: string;
    all: string[];
    elements: string[];
}

interface JijangganViewProps {
    jijanggan: {
        year: JijangganInfo;
        month: JijangganInfo;
        day: JijangganInfo;
        hour: JijangganInfo;
        hiddenStems: Array<{
            stem: string;
            element: string;
            count: number;
            positions: string[];
        }>;
    };
    strength: {
        supportingStems: number;
        drainingStems: number;
        controllingStems: number;
        isStrong: boolean;
    };
}

// 오행 색상 매핑
const elementColors: Record<string, string> = {
    'Wood': '#4ade80',
    'Fire': '#f87171',
    'Earth': '#facc15',
    'Metal': '#e2e8f0',
    'Water': '#60a5fa',
};

// 한글 오행명
const elementKo: Record<string, string> = {
    'Wood': '목(木)',
    'Fire': '화(火)',
    'Earth': '토(土)',
    'Metal': '금(金)',
    'Water': '수(水)',
};

export default function JijangganView({ jijanggan, strength }: JijangganViewProps) {
    const positions = [
        { label: '시지', data: jijanggan.hour },
        { label: '일지', data: jijanggan.day },
        { label: '월지', data: jijanggan.month },
        { label: '년지', data: jijanggan.year },
    ];

    return (
        <div className="eastern-card p-6 animate-fade-in-up">
            <div className="text-center mb-6">
                <h3 className="text-xl font-bold gold-text mb-1">지장간 분석</h3>
                <p className="text-sm text-gray-500">支藏干 · Hidden Stems Analysis</p>
            </div>

            {/* Jijanggan Grid */}
            <div className="grid grid-cols-4 gap-3 mb-6">
                {positions.map((pos, idx) => (
                    <div key={idx} className="text-center">
                        <div className="text-xs text-gray-400 mb-2">{pos.label} ({pos.data.branch})</div>
                        <div 
                            className="rounded-lg p-3"
                            style={{ 
                                background: 'rgba(15, 23, 36, 0.6)',
                                border: '1px solid rgba(255, 255, 255, 0.08)'
                            }}
                        >
                            {/* 본기 */}
                            <div className="mb-2">
                                <span 
                                    className="text-lg font-bold"
                                    style={{ color: elementColors[pos.data.elements[0]] || '#fff' }}
                                >
                                    {pos.data.bongi}
                                </span>
                                <span className="block text-[10px] text-gray-500">본기</span>
                            </div>
                            
                            {/* 중기 */}
                            {pos.data.junggi && (
                                <div className="mb-1">
                                    <span 
                                        className="text-sm"
                                        style={{ color: elementColors[pos.data.elements[1]] || '#fff' }}
                                    >
                                        {pos.data.junggi}
                                    </span>
                                    <span className="text-[10px] text-gray-500 ml-1">중</span>
                                </div>
                            )}
                            
                            {/* 여기 */}
                            {pos.data.yeogi && (
                                <div>
                                    <span 
                                        className="text-sm opacity-70"
                                        style={{ color: elementColors[pos.data.elements[2]] || '#fff' }}
                                    >
                                        {pos.data.yeogi}
                                    </span>
                                    <span className="text-[10px] text-gray-500 ml-1">여</span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* 지장간 통계 */}
            <div 
                className="rounded-lg p-4 mb-4"
                style={{ 
                    background: 'rgba(212, 168, 83, 0.05)',
                    border: '1px solid rgba(212, 168, 83, 0.2)'
                }}
            >
                <h4 className="text-sm font-semibold text-amber-400 mb-3">숨어있는 천간 분포</h4>
                <div className="flex flex-wrap gap-2">
                    {jijanggan.hiddenStems.map((stem, idx) => (
                        <div 
                            key={idx}
                            className="px-3 py-1.5 rounded-full text-sm"
                            style={{ 
                                background: `rgba(${elementColors[stem.element] === '#4ade80' ? '74, 222, 128' : 
                                    elementColors[stem.element] === '#f87171' ? '248, 113, 113' :
                                    elementColors[stem.element] === '#facc15' ? '250, 204, 21' :
                                    elementColors[stem.element] === '#e2e8f0' ? '226, 232, 240' : '96, 165, 250'}, 0.15)`,
                                color: elementColors[stem.element] || '#fff'
                            }}
                        >
                            <span className="font-bold">{stem.stem}</span>
                            <span className="ml-1 opacity-75">x{stem.count}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* 신강/신약 판단 */}
            <div 
                className="rounded-lg p-4"
                style={{ 
                    background: strength.isStrong 
                        ? 'rgba(34, 197, 94, 0.1)' 
                        : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${strength.isStrong ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                }}
            >
                <div className="flex items-center justify-between">
                    <div>
                        <h4 className="text-sm font-semibold mb-1" style={{ 
                            color: strength.isStrong ? '#4ade80' : '#f87171' 
                        }}>
                            {strength.isStrong ? '신강(身強)' : '신약(身弱)'}
                        </h4>
                        <p className="text-xs text-gray-400">
                            일간의 힘이 {strength.isStrong ? '강합니다' : '약합니다'}
                        </p>
                    </div>
                    <div className="text-right text-xs text-gray-400">
                        <div>생조: {strength.supportingStems}</div>
                        <div>설기: {strength.drainingStems}</div>
                        <div>극제: {strength.controllingStems}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

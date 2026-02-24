import React from 'react';

const GUIDE_ITEMS = [
    {
        label: '만세력 관리',
        description: '사주 계산에 쓰이는 기초 데이터를 수정합니다.',
    },
    {
        label: '프롬프트 관리',
        description: 'AI 분석 결과 품질에 영향을 주는 프롬프트를 편집합니다.',
    },
    {
        label: 'API 설정',
        description: 'AI 제공자와 모델을 선택하고 연결 상태를 점검합니다.',
    },
] as const;

export default function AdminGuidePanel() {
    return (
        <section className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
            <h3 className="text-sm font-bold text-gray-200">사용 안내</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-400">
                {GUIDE_ITEMS.map((item) => (
                    <li key={item.label} className="rounded-lg border border-gray-800/80 bg-gray-950/40 px-3 py-2.5">
                        <span className="font-medium text-amber-300">{item.label}</span>
                        <p className="mt-1 text-gray-400">{item.description}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

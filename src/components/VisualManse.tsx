import React, { useMemo } from 'react';
import { SajuResult, DaewoonResult, STEM_INFO, BRANCH_INFO } from '@/lib/manse';
import { getTwelveLuckStar } from '@/lib/twelveLuckStars';
import { getFortuneShinsalArray } from '@/lib/twelveShinsal';
import { analyzeElements } from '@/lib/elements';

interface VisualManseProps {
    saju: SajuResult;
    daewoon?: DaewoonResult | null;
    currentAge?: number;
}

// User provided colors
const CUSTOM_COLORS: Record<string, string> = {
    'Wood': '#2e8b57',
    'Fire': '#c0392b',
    'Earth': '#b08968',
    'Metal': '#111111',
    'Water': '#2980b9'
};

// 천간 한자 맵
const STEM_HANJA_MAP: Record<string, string> = {
    '갑': '甲', '을': '乙', '병': '丙', '정': '丁', '무': '戊',
    '기': '己', '경': '庚', '신': '辛', '임': '壬', '계': '癸',
};

// 지지 한자 맵
const BRANCH_HANJA_MAP: Record<string, string> = {
    '자': '子', '축': '丑', '인': '寅', '묘': '卯', '진': '辰', '사': '巳',
    '오': '午', '미': '未', '신': '申', '유': '酉', '술': '戌', '해': '亥'
};

const getElementFromChar = (char: string, isStem: boolean) => {
    const info = isStem ? STEM_INFO[char] : BRANCH_INFO[char];
    return info?.element || 'Earth';
};

const getKoreanElement = (char: string, isStem: boolean) => {
    const el = getElementFromChar(char, isStem);
    const map: Record<string, string> = { 'Wood': '木', 'Fire': '火', 'Earth': '土', 'Metal': '金', 'Water': '水' };
    return map[el];
}

export default function VisualManse({ saju, daewoon, currentAge }: VisualManseProps) {
    // Analysis
    const analysis = useMemo(() => {
        return analyzeElements({
            year: saju.year,
            month: saju.month,
            day: saju.day,
            hour: saju.hour
        });
    }, [saju]);

    // Format birth date for profile
    let formattedDate = '';
    
    if (saju.nominalDate) {
        // Use nominal date (User input time) - Robust against Timezone shifts
        const { year, month, day } = saju.nominalDate;
        formattedDate = `${year}년 ${String(month).padStart(2, '0')}월 ${String(day).padStart(2, '0')}일`;
    } else {
        // Fallback for legacy data
        const birthDate = new Date(saju.birthDate);
        formattedDate = `${birthDate.getFullYear()}년 ${String(birthDate.getMonth() + 1).padStart(2, '0')}월 ${String(birthDate.getDate()).padStart(2, '0')}일`;
    }

    // Data Helpers
    const getPillarData = (pillar: any, type: string) => {
        const yearBranch = saju.year.ji;
        const dayBranch = saju.day.ji;

        if (type === 'tenGod') return pillar.tenGod || '-';
        if (type === 'gan') return STEM_HANJA_MAP[pillar.gan] || pillar.gan;
        if (type === 'ji') return BRANCH_HANJA_MAP[pillar.ji] || pillar.ji;
        if (type === 'unseong') return getTwelveLuckStar(saju.day.gan, pillar.ji);
        if (type === 'shinsal') {
            const shinsals = getFortuneShinsalArray(yearBranch, dayBranch, pillar.ji);
            const primaryShinsal = shinsals.length > 0 ? shinsals[0].split('(')[0] : ''; // Simplification for UI
            return primaryShinsal || '-';
        }
        return '';
    };

    const getElementColor = (char: string, isStem: boolean) => {
        const el = getElementFromChar(char, isStem);
        return CUSTOM_COLORS[el];
    };

    // Yongshin Approximation (Simple Logic for Display)
    // Note: True Yongshin finding is complex. This is a simplified display mapping.
    // Weakest -> Yongshin/Heeshin (Support), Strongest -> Gishin (Control).
    const elementList = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
    const sortedElements = [...elementList].sort((a, b) => 
        (analysis.distribution[a.toLowerCase() as keyof typeof analysis.distribution] || 0) 
        - (analysis.distribution[b.toLowerCase() as keyof typeof analysis.distribution] || 0)
    );
    
    // Simplistic mapping for the UI slots
    const yongshinMap = {
        '용신': sortedElements[0], // Most needed (Weakest)
        '희신': sortedElements[1], // Second needed
        '한신': sortedElements[2],
        '구신': sortedElements[3],
        '기신': sortedElements[4]  // Least needed (Strongest)
    };

    const koreanMap: Record<string, string> = { 'Wood': '木', 'Fire': '火', 'Earth': '土', 'Metal': '金', 'Water': '水' };


    return (
        <div className="font-sans text-[#222] bg-white p-5 sm:p-10 max-w-[920px] mx-auto rounded-lg shadow-sm">
            {/* Header */}
            <div className="text-center mb-10">
                <h1 className="text-[28px] font-normal m-0 tracking-tight text-gray-900">사주원국표</h1>
                <div className="mt-1.5 text-[13px] text-[#9e9e9e] tracking-wider uppercase">The Destiny Chart</div>
                
                <div className="mt-6 text-[15px] leading-relaxed text-gray-700">
                    {/* Placeholder Name if not available */}
                    사용자 ({saju.gender === 'male' ? '남' : '여'})<br />
                    양력 {formattedDate}<br />
                    {saju.timeUnknown ? (
                        <span className="text-amber-600 font-medium">시간 미상 - 삼주 분석</span>
                    ) : (
                        <>출생시 {String(saju.nominalDate?.hour ?? 12).padStart(2, '0')}:{String(saju.nominalDate?.minute ?? 0).padStart(2, '0')}</>
                    )}
                </div>
            </div>

            {/* Table Wrap */}
            <div className="border-t-2 border-b-2 border-[#e0e0e0] mt-8 overflow-x-auto">
                <table className="w-full border-collapse table-fixed min-w-[600px]">
                    <thead>
                        <tr>
                            <th className="py-3.5 px-2 text-center text-sm font-semibold text-[#333] border-b border-[#e0e0e0] w-20 bg-gray-50">구분</th>
                            <th className="py-3.5 px-2 text-center text-sm font-semibold text-[#333] border-b border-[#e0e0e0]">시주</th>
                            <th className="py-3.5 px-2 text-center text-sm font-semibold text-[#333] border-b border-[#e0e0e0]">일주</th>
                            <th className="py-3.5 px-2 text-center text-sm font-semibold text-[#333] border-b border-[#e0e0e0]">월주</th>
                            <th className="py-3.5 px-2 text-center text-sm font-semibold text-[#333] border-b border-[#e0e0e0]">년주</th>
                        </tr>
                    </thead>
                    <tbody>
                        {/* 십성 */}
                        <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-[#666] font-medium bg-[#fafafa]">십성</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">
                                {saju.timeUnknown ? <span className="text-gray-400">?</span> : getPillarData(saju.hour, 'tenGod')}
                            </td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-gray-400">일간(나)</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">{getPillarData(saju.month, 'tenGod')}</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">{getPillarData(saju.year, 'tenGod')}</td>
                        </tr>
                        {/* 천간 */}
                        <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-[#666] font-medium bg-[#fafafa]">천간</td>
                            {saju.timeUnknown ? (
                                <td className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span className="text-[26px] font-bold leading-none inline-block text-gray-300">?</span>
                                </td>
                            ) : (
                                <td className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span 
                                        className="text-[26px] font-bold leading-none inline-block"
                                        style={{ color: getElementColor(saju.hour.gan, true) }}
                                    >
                                        {getPillarData(saju.hour, 'gan')}
                                    </span>
                                </td>
                            )}
                            {[saju.day, saju.month, saju.year].map((p, i) => (
                                <td key={i} className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span 
                                        className="text-[26px] font-bold leading-none inline-block"
                                        style={{ color: getElementColor(p.gan, true) }}
                                    >
                                        {getPillarData(p, 'gan')}
                                    </span>
                                </td>
                            ))}
                        </tr>
                        {/* 지지 */}
                        <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-[#666] font-medium bg-[#fafafa]">지지</td>
                            {saju.timeUnknown ? (
                                <td className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span className="text-[26px] font-bold leading-none inline-block text-gray-300">?</span>
                                </td>
                            ) : (
                                <td className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span 
                                        className="text-[26px] font-bold leading-none inline-block"
                                        style={{ color: getElementColor(saju.hour.ji, false) }}
                                    >
                                        {getPillarData(saju.hour, 'ji')}
                                    </span>
                                </td>
                            )}
                            {[saju.day, saju.month, saju.year].map((p, i) => (
                                <td key={i} className="py-3.5 px-2 text-center border-b border-[#f5f5f5]">
                                    <span 
                                        className="text-[26px] font-bold leading-none inline-block"
                                        style={{ color: getElementColor(p.ji, false) }}
                                    >
                                        {getPillarData(p, 'ji')}
                                    </span>
                                </td>
                            ))}
                        </tr>
                         {/* 지지 십성 (Added for completeness, design didn't explicitly show but typically needed) */}
                         <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-[#666] font-medium bg-[#fafafa]">지장간/십성</td>
                            <td className="py-3.5 px-2 text-center text-xs text-gray-500 border-b border-[#f5f5f5]">
                                {saju.timeUnknown ? <span className="text-gray-300">?</span> : getPillarData(saju.hour, 'jiTenGod')}
                            </td>
                            <td className="py-3.5 px-2 text-center text-xs text-gray-500 border-b border-[#f5f5f5]">{getPillarData(saju.day, 'jiTenGod')}</td>
                            <td className="py-3.5 px-2 text-center text-xs text-gray-500 border-b border-[#f5f5f5]">{getPillarData(saju.month, 'jiTenGod')}</td>
                            <td className="py-3.5 px-2 text-center text-xs text-gray-500 border-b border-[#f5f5f5]">{getPillarData(saju.year, 'jiTenGod')}</td>
                        </tr>
                        {/* 운성 */}
                        <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5] text-[#666] font-medium bg-[#fafafa]">운성</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">
                                {saju.timeUnknown ? <span className="text-gray-300">?</span> : getPillarData(saju.hour, 'unseong')}
                            </td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">{getPillarData(saju.day, 'unseong')}</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">{getPillarData(saju.month, 'unseong')}</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-[#f5f5f5]">{getPillarData(saju.year, 'unseong')}</td>
                        </tr>
                        {/* 신살 */}
                         <tr>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-transparent text-[#666] font-medium bg-[#fafafa]">신살</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-transparent text-gray-600">
                                {saju.timeUnknown ? <span className="text-gray-300">?</span> : getPillarData(saju.hour, 'shinsal')}
                            </td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-transparent text-gray-600">{getPillarData(saju.day, 'shinsal')}</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-transparent text-gray-600">{getPillarData(saju.month, 'shinsal')}</td>
                            <td className="py-3.5 px-2 text-center text-sm border-b border-transparent text-gray-600">{getPillarData(saju.year, 'shinsal')}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Yongshin Section */}
            <div className="mt-12">
                <h2 className="text-[18px] mb-4 tracking-tight font-bold text-[#222]">용신분석</h2>
                <div className="grid grid-cols-5 gap-3.5 mt-5">
                    {/* 용신 */}
                    <div className="rounded-2xl p-4 bg-[#f7f7f7] text-center">
                        <div className="text-[13px] text-[#666] mb-2">용신</div>
                        <div className="text-[22px] font-bold" style={{ color: CUSTOM_COLORS[yongshinMap['용신']] }}>
                            {koreanMap[yongshinMap['용신']]}
                        </div>
                    </div>
                    {/* 희신 */}
                    <div className="rounded-2xl p-4 bg-[#f7f7f7] text-center">
                        <div className="text-[13px] text-[#666] mb-2">희신</div>
                        <div className="text-[22px] font-bold" style={{ color: CUSTOM_COLORS[yongshinMap['희신']] }}>
                           {koreanMap[yongshinMap['희신']]}
                        </div>
                    </div>
                     {/* 한신 */}
                     <div className="rounded-2xl p-4 bg-[#f7f7f7] text-center">
                        <div className="text-[13px] text-[#666] mb-2">한신</div>
                        <div className="text-[22px] font-bold" style={{ color: CUSTOM_COLORS[yongshinMap['한신']] }}>
                            {koreanMap[yongshinMap['한신']]}
                        </div>
                    </div>
                     {/* 구신 */}
                     <div className="rounded-2xl p-4 bg-[#f7f7f7] text-center">
                        <div className="text-[13px] text-[#666] mb-2">구신</div>
                         <div className="text-[22px] font-bold" style={{ color: CUSTOM_COLORS[yongshinMap['구신']] }}>
                            {koreanMap[yongshinMap['구신']]}
                        </div>
                    </div>
                    {/* 기신 */}
                    <div className="rounded-2xl p-4 bg-[#f7f7f7] text-center">
                        <div className="text-[13px] text-[#666] mb-2">기신</div>
                         <div className="text-[22px] font-bold" style={{ color: CUSTOM_COLORS[yongshinMap['기신']] }}>
                            {koreanMap[yongshinMap['기신']]}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

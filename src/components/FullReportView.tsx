'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { SajuResult } from '@/lib/manse';
import ReportGenerator from './ReportGenerator';

// 새 보고서 컴포넌트들
import SajuReport from './SajuReport';
import EnergyBalance from './EnergyBalance';
import TenGodsDistribution from './TenGodsDistribution';
import ReportCover from './ReportCover';
import ReportIntro from './ReportIntro';
import ReportToc from './ReportToc';
import ChapterCover from './ChapterCover';
import ChapterContentPage from './ChapterContentPage';
import { normalizeChapterPayload } from '@/lib/chapterPayloadParser';
import { 
    toSajuReportProps, 
    toEnergyBalanceProps, 
    toTenGodsDistributionProps 
} from '@/lib/reportDataTransform';

// Extended SajuResult with jijanggan analysis
interface ExtendedSajuResult extends SajuResult {
    jijanggan?: unknown;
    strength?: unknown;
}

interface TocItem {
    id: string;
    title: string;
    promptId?: string;
    subtitle?: string;
    order?: number;
    enabled?: boolean;
}

interface FullReportViewProps {
    sajuData: ExtendedSajuResult;
    initialReport: string;
    birthData: {
        name: string;
        birthDate: string;
        birthTime: string;
        gender: 'male' | 'female';
    };
    birthChartId?: string;
    chapters?: Record<string, string>;
    apiTocItems?: TocItem[];
}

type ApiConfigItem = {
    key: string;
    value: unknown;
};

const REPORT_FONT_SCALE_FALLBACK = 1.5;

const parseReportFontScale = (rawValue: unknown): number => {
    if (typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0) {
        return rawValue;
    }

    if (typeof rawValue === 'string') {
        const cleaned = rawValue.startsWith('"') && rawValue.endsWith('"')
            ? rawValue.slice(1, -1)
            : rawValue;
        const parsed = Number.parseFloat(cleaned);
        if (Number.isFinite(parsed) && parsed > 0) {
            return parsed;
        }
    }

    return REPORT_FONT_SCALE_FALLBACK;
};

const normalizeReportSettingValue = (raw: unknown): string => {
    if (typeof raw !== 'string') {
        return '';
    }

    return (raw.startsWith('"') && raw.endsWith('"')) ? raw.slice(1, -1) : raw;
};

export default function FullReportView({ sajuData, initialReport, birthData, birthChartId, chapters = {}, apiTocItems }: FullReportViewProps) {
    const [, setFullReportComplete] = useState(false);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    
    // 목차 항목 (챕터 커버용) - API에서 받은 것이 있으면 사용
    const [tocItems, setTocItems] = useState<TocItem[]>(apiTocItems || []);
    const [reportFontScale, setReportFontScale] = useState<number>(REPORT_FONT_SCALE_FALLBACK);
    
    // 종합 분석 상태
    const [showFullReportGenerator, setShowFullReportGenerator] = useState(false);

    const updateTocFromConfig = (settingItems: ApiConfigItem[]) => {
        const reportConfig = settingItems.filter((setting) => setting.key === 'report_toc_config');
        reportConfig.forEach((setting) => {
            const val = normalizeReportSettingValue(setting.value);
            try {
                const parsed = typeof val === 'string' ? JSON.parse(val) : val;
                const enabledItems = Array.isArray(parsed)
                    ? parsed.filter((item): item is TocItem =>
                        typeof item === 'object'
                        && item !== null
                        && typeof (item as { id?: unknown }).id === 'string'
                        && typeof (item as { title?: unknown }).title === 'string'
                    )
                        .filter((item) => item.enabled !== false)
                    : [];
                setTocItems(enabledItems);
            } catch (error) {
                console.error('Failed to parse TOC config:', error);
            }
        });
    };

    // 목차 데이터/폰트 스케일: API에서 받은 값 사용, 없으면 기본값 사용
    useEffect(() => {
        if (apiTocItems && apiTocItems.length > 0) {
            setTocItems(apiTocItems);
        }

        const fetchReportConfig = async () => {
            try {
                const res = await fetch('/api/admin/settings?category=report');
                const data = await res.json();

                if (data.success && Array.isArray(data.data)) {
                    const configItems = data.data as ApiConfigItem[];

                    if (apiTocItems == null || apiTocItems.length === 0) {
                        updateTocFromConfig(configItems);
                    }

                    const fontScaleSetting = configItems.find((item) => item.key === 'report_font_scale');
                    if (fontScaleSetting) {
                        setReportFontScale(parseReportFontScale(fontScaleSetting.value));
                    }
                }
            } catch (error) {
                console.error('Failed to fetch report config:', error);
            }
        };

        fetchReportConfig();
    }, [apiTocItems]);

    const handleDownloadPdf = async () => {
        setIsGeneratingPdf(true);
        try {
            const { generatePdfFromElement } = await import('@/lib/pdfGenerator');
            await generatePdfFromElement('saju-report-content', {
                fileName: '사주분석_리포트',
                title: '사주 분석 리포트',
                includeDate: true
            });
        } catch (error) {
            console.error('PDF 생성 오류:', error);
            alert('PDF 생성 중 오류가 발생했습니다.');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handleSaveToCloud = async () => {
        setIsSaving(true);
        try {
            const response = await fetch('/api/report/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: '사용자', // Could be passed from birthData if available
                    birthDate: birthData.birthDate,
                    birthTime: birthData.birthTime,
                    gender: birthData.gender,
                    sajuData: sajuData,
                    analysisResult: { initialReport },
                    reportType: 'premium'
                })
            });
            
            const result = await response.json();
            if (result.success) {
                setIsSaved(true);
                alert('분석 결과가 저장되었습니다!');
            } else {
                throw new Error(result.error || '저장 실패');
            }
        } catch (error) {
            console.error('저장 오류:', error);
            alert('저장 중 오류가 발생했습니다.');
        } finally {
            setIsSaving(false);
        }
    };
    const orderedTocItems = useMemo(
        () => [...tocItems].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
        [tocItems]
    );

    return (
        <div className="w-full max-w-[210mm] mx-auto px-0 py-4">
            <div
                id="saju-report-content"
                className="w-full space-y-0 mx-auto"
                style={{ '--report-font-scale': String(reportFontScale) } as React.CSSProperties}
            >
                {/* ===== 1. 표지 ===== */}
                <div className="report-page-shell">
                    <ReportCover
                        userName={birthData.name || '사용자'}
                        birthDate={birthData.birthDate}
                        gender={birthData.gender}
                    />
                </div>

                {/* ===== 2. 소개글 ===== */}
                <div className="report-page-shell">
                    <ReportIntro userName={birthData.name || '사용자'} />
                </div>

                {/* ===== 3. 목차 ===== */}
                <div className="report-page-shell">
                    <ReportToc />
                </div>

                {/* ===== 4. 사주원국표 ===== */}
                <div className="report-page-shell">
                    <SajuReport {...toSajuReportProps(sajuData, birthData.name)} />
                </div>

                {/* ===== 5. 음양오행 ===== */}
                <div className="report-page-shell">
                    <EnergyBalance {...toEnergyBalanceProps(sajuData)} />
                </div>

                {/* ===== 6. 십신분포 ===== */}
                <div className="report-page-shell">
                    <TenGodsDistribution {...toTenGodsDistributionProps(sajuData)} />
                </div>

                {/* ===== 7+. 목차별 챕터 커버 + 컨텐츠 페이지 ===== */}
                {orderedTocItems.map((item, index) => {
                    const chapterNumber = index + 1;
                    const parsedChapter = normalizeChapterPayload(chapters[item.id], {
                        sectionTitle: item.title,
                        chapterNumber,
                        subChapterTitle: item.title,
                    });

                    const chapterData = {
                        section_title: item.title,
                        subsections: parsedChapter.subsections.map((subsection, subsectionIndex) => ({
                            ...subsection,
                            chapter_number: subsection.chapter_number || `${chapterNumber}-${subsectionIndex + 1}`,
                            section_title: subsection.section_title || item.title,
                            sub_chapter_title: subsection.sub_chapter_title || item.title,
                        })),
                    };

                    return (
                        <React.Fragment key={item.id}>
                            <div className="report-page-shell">
                                <ChapterCover
                                    chapterNumber={chapterNumber}
                                    title={item.title}
                                />
                            </div>
                            <ChapterContentPage
                                data={chapterData}
                                chapterNumber={chapterNumber}
                            />
                        </React.Fragment>
                    );
                })}

                {/* ===== 프리미엄 보고서 섹션 끝 ===== */}

            </div>
            
            {/* Actions - Moved outside of capture area */}
            <div className="flex flex-col sm:flex-row justify-center gap-4 animate-fade-in-up pt-4 pb-8">
                <button 
                    className="btn-premium flex items-center justify-center gap-2"
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                >
                    {isGeneratingPdf ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            PDF 생성 중...
                        </>
                    ) : (
                        <>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            PDF 다운로드
                        </>
                    )}
                </button>
                <button 
                    className={`glass-input flex items-center justify-center gap-2 transition-colors cursor-pointer ${isSaved ? 'border-green-500/50 text-green-400' : 'hover:border-amber-500/40'}`}
                    onClick={handleSaveToCloud}
                    disabled={isSaving || isSaved}
                >
                    {isSaving ? (
                        <>
                            <div className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
                            <span className="text-gray-300">저장 중...</span>
                        </>
                    ) : isSaved ? (
                        <>
                            <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <span>저장 완료</span>
                        </>
                    ) : (
                        <>
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <span className="text-gray-300">클라우드 저장</span>
                        </>
                    )}
                </button>
                <button 
                    className="glass-input flex items-center justify-center gap-2 hover:border-amber-500/40 transition-colors cursor-pointer"
                    onClick={() => window.location.reload()}
                >
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="text-gray-300">다시 분석</span>
                </button>
            </div>

            {/* Footer */}
            <div className="text-center pt-4">
                <p className="text-xs text-gray-600">
                    이 분석은 AI가 생성한 것으로 참고용으로만 활용해 주세요
                </p>
            </div>

            {/* 종합 분석 모달 */}
            {showFullReportGenerator && birthChartId && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
                    <div className="bg-[#1a1a2e] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-4 border-b border-white/10 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">🔮 프리미엄 종합 분석</h3>
                            <button
                                onClick={() => setShowFullReportGenerator(false)}
                                className="text-gray-400 hover:text-white text-2xl"
                            >
                                ×
                            </button>
                        </div>
                        <ReportGenerator
                            birthChartId={birthChartId}
                            onComplete={() => {
                                setFullReportComplete(true);
                                setShowFullReportGenerator(false);
                            }}
                            onError={(err) => console.error('Report generation error:', err)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

'use client';

import { useState, useCallback } from 'react';
import styles from './ReportGenerator.module.css';

interface ReportProgress {
    current: number;
    total: number;
    section: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    content?: string;
    error?: string;
}

interface Props {
    birthChartId: string;
    onComplete?: () => void;
    onError?: (error: string) => void;
}

const SECTION_NAMES = [
    '나의 사주팔자 상세분석',
    '내 인생의 황금기',
    '연애운과 배우자운',
    '나의 재물운 분석',
    '직업과 성공의 운명',
    '건강과 체질',
    '운명의 귀인',
    '개운법',
    ...Array.from({ length: 12 }, (_, i) => `${new Date().getFullYear()}년 ${i + 1}월 운세`),
    ...Array.from({ length: 10 }, (_, i) => `${new Date().getFullYear() + i}년 운세`),
];

export default function ReportGenerator({ birthChartId, onComplete, onError }: Props) {
    const [isGenerating, setIsGenerating] = useState(false);
    const [progress, setProgress] = useState(0);
    const [total, setTotal] = useState(30);
    const [currentSection, setCurrentSection] = useState('');
    const [completedSections, setCompletedSections] = useState<Set<number>>(new Set());
    const [error, setError] = useState<string | null>(null);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    const [isDownloadingWord, setIsDownloadingWord] = useState(false);

    const startGeneration = useCallback(async () => {
        setIsGenerating(true);
        setError(null);
        setProgress(0);
        setCompletedSections(new Set());

        try {
            const response = await fetch('/api/report/generate-all', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ birthChartId }),
            });

            if (!response.ok) {
                throw new Error('Failed to start generation');
            }

            const reader = response.body?.getReader();
            if (!reader) throw new Error('No response stream');

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data: ReportProgress = JSON.parse(line.slice(6));
                            setProgress(data.current);
                            setTotal(data.total);
                            setCurrentSection(data.section);

                            if (data.status === 'completed' && data.current > 0) {
                                setCompletedSections(prev => new Set([...prev, data.current]));
                            }

                            if (data.status === 'failed' && data.error) {
                                setError(data.error);
                                onError?.(data.error);
                            }
                        } catch (e) {
                            console.error('Parse error:', e);
                        }
                    }
                }
            }

            setIsGenerating(false);
            onComplete?.();

        } catch (err) {
            setError(String(err));
            setIsGenerating(false);
            onError?.(String(err));
        }
    }, [birthChartId, onComplete, onError]);

    const handleDownloadPdf = useCallback(async () => {
        setIsDownloadingPdf(true);
        try {
            // Fetch full report data
            const response = await fetch(`/api/report/full/${birthChartId}`);
            if (!response.ok) throw new Error('Failed to fetch report');
            
            const { data } = await response.json();
            
            // Import and call PDF generator
            const { generateFullReportPdf } = await import('@/lib/pdfGenerator');
            await generateFullReportPdf({
                sections: data.sections,
                monthly: data.sections.monthly,
                yearly: data.sections.yearly,
            });
        } catch (err) {
            console.error('PDF download error:', err);
            alert('PDF 다운로드 중 오류가 발생했습니다.');
        } finally {
            setIsDownloadingPdf(false);
        }
    }, [birthChartId]);

    const handleDownloadWord = useCallback(async () => {
        setIsDownloadingWord(true);
        try {
            // Fetch full report data
            const response = await fetch(`/api/report/full/${birthChartId}`);
            if (!response.ok) throw new Error('Failed to fetch report');
            
            const { data } = await response.json();
            
            // Import and call Word generator
            const { generateWordReport } = await import('@/lib/docxGenerator');
            await generateWordReport({
                sections: data.sections,
                monthly: data.sections.monthly,
                yearly: data.sections.yearly,
            }, data.userName, (state) => {
                if (state) console.log(state);
            });
        } catch (err) {
            console.error('Word download error:', err);
            alert('Word 다운로드 중 오류가 발생했습니다.');
        } finally {
            setIsDownloadingWord(false);
        }
    }, [birthChartId]);

    const progressPercent = total > 0 ? Math.round((progress / total) * 100) : 0;

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>🔮 프리미엄 사주 분석서</h2>
                <p className={styles.subtitle}>
                    {isGenerating 
                        ? '분석 보고서를 생성하고 있습니다...'
                        : progress === total && progress > 0
                            ? '분석이 완료되었습니다!'
                            : '버튼을 클릭하면 종합 분석이 시작됩니다.'
                    }
                </p>
            </div>

            {!isGenerating && progress === 0 && (
                <button 
                    className={styles.startButton}
                    onClick={startGeneration}
                >
                    📊 종합 분석 시작하기
                </button>
            )}

            {(isGenerating || progress > 0) && (
                <div className={styles.progressContainer}>
                    <div className={styles.progressHeader}>
                        <span className={styles.progressLabel}>진행률</span>
                        <span className={styles.progressValue}>{progressPercent}%</span>
                    </div>
                    <div className={styles.progressBar}>
                        <div 
                            className={styles.progressFill}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                    {currentSection && (
                        <p className={styles.currentSection}>
                            {isGenerating ? '🔄' : '✅'} {currentSection}
                        </p>
                    )}
                </div>
            )}

            {(isGenerating || progress > 0) && (
                <div className={styles.sectionList}>
                    <h3 className={styles.sectionListTitle}>생성 현황</h3>
                    <div className={styles.sectionGrid}>
                        {SECTION_NAMES.map((name, idx) => {
                            const sectionNum = idx + 1;
                            const isCompleted = completedSections.has(sectionNum);
                            const isCurrent = progress === sectionNum && isGenerating;
                            
                            return (
                                <div 
                                    key={idx}
                                    className={`${styles.sectionItem} ${
                                        isCompleted ? styles.completed : 
                                        isCurrent ? styles.current : 
                                        styles.pending
                                    }`}
                                >
                                    <span className={styles.sectionIcon}>
                                        {isCompleted ? '✅' : isCurrent ? '🔄' : '⏳'}
                                    </span>
                                    <span className={styles.sectionName}>
                                        {idx < 8 ? `Part ${idx + 1}` : idx < 20 ? `${idx - 7}월` : `+${idx - 19}년`}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {error && (
                <div className={styles.errorBox}>
                    <p>❌ 오류 발생: {error}</p>
                    <button 
                        className={styles.retryButton}
                        onClick={startGeneration}
                    >
                        다시 시도
                    </button>
                </div>
            )}

            {progress === total && progress > 0 && !isGenerating && (
                <div className={styles.completeBox}>
                    <p>🎉 분석이 완료되었습니다!</p>
                    <div style={{ display: 'flex', gap: '12px', marginTop: '12px', justifyContent: 'center' }}>
                        <button 
                            className={styles.viewButton}
                            onClick={onComplete}
                        >
                            보고서 보기
                        </button>
                        <button 
                            className={styles.pdfButton}
                            onClick={handleDownloadPdf}
                            disabled={isDownloadingPdf}
                        >
                            {isDownloadingPdf ? '📄 PDF 생성 중...' : '📄 PDF 다운로드'}
                        </button>
                        <button 
                            className={styles.pdfButton} // Reuse style for consistent look
                            onClick={handleDownloadWord}
                            disabled={isDownloadingWord}
                            style={{ backgroundColor: '#2b579a' }} // Word blue
                        >
                            {isDownloadingWord ? '📝 Word 생성 중...' : '📝 Word 다운로드'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

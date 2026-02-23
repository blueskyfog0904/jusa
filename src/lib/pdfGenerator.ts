'use client';

import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import {
    REPORT_PAGE_HEIGHT_PX as SHELL_PAGE_HEIGHT_PX,
    REPORT_PAGE_WIDTH_PX as SHELL_PAGE_WIDTH_PX,
} from '@/lib/reportShellStyles';

const REPORT_PAGE_WIDTH_MM = 210;
const REPORT_PAGE_HEIGHT_MM = 297;
const REPORT_DPI_SCALE = 2;
const REPORT_PDF_SLICE_TAIL_TOLERANCE_PX = 4;
const REPORT_PDF_PREFER_CANVAS = true;

const REPORT_PAGE_WIDTH_PX = SHELL_PAGE_WIDTH_PX;
const REPORT_PAGE_HEIGHT_PX = SHELL_PAGE_HEIGHT_PX;

type PdfPageSizeMm = { width: number; height: number };

const getPdfPageSizeMm = (pdf: jsPDF): PdfPageSizeMm => {
    const pageSize = (pdf.internal.pageSize as unknown as {
        width: number;
        height: number;
        getWidth?: () => number;
        getHeight?: () => number;
    });

    const width = typeof pageSize.getWidth === 'function'
        ? pageSize.getWidth()
        : pageSize.width;

    const height = typeof pageSize.getHeight === 'function'
        ? pageSize.getHeight()
        : pageSize.height;

    return {
        width: width || REPORT_PAGE_WIDTH_MM,
        height: height || REPORT_PAGE_HEIGHT_MM,
    };
};

const createA4Pdf = (): jsPDF => new jsPDF({
    orientation: 'p',
    unit: 'mm',
    format: 'a4',
    compress: true,
});

const REPORT_PDF_FONTS = {
    sansAlias: 'ReportSans',
    serifAlias: 'ReportSerif',
    monoAlias: 'ReportMono',
    sansFontUrl: '/fonts/apple-gothic.ttf',
    serifFontUrl: '/fonts/apple-myungjo.ttf',
} as const;

interface ReportPdfFontCache {
    sans: string;
    serif: string;
    mono: string;
}

type ReportFontPdf = jsPDF & {
    __sajuPdfFontsReady?: boolean;
};

let reportPdfFontCache: ReportPdfFontCache | null = null;
let reportPdfFontLoadPromise: Promise<ReportPdfFontCache> | null = null;

interface PdfGeneratorOptions {
    fileName?: string;
    title?: string;
    includeDate?: boolean;
}

const removeLoadingToast = (): void => {
    const loadingToast = document.getElementById('pdf-loading');
    if (loadingToast?.parentElement) {
        loadingToast.parentElement.removeChild(loadingToast);
    }
};

const normalizePdfFont = (fontFamily?: string): string => {
    const family = (fontFamily || '').toLowerCase();
    if (!family) {
        return 'sans-serif';
    }

    if (family.includes('mono')) {
        return 'monospace';
    }

    if (family.includes('serif')) {
        return 'serif';
    }

    if (family.includes('sans')) {
        return 'sans-serif';
    }

    return 'sans-serif';
};

const resolveElementCaptureSizePx = (element: HTMLElement): { width: number; height: number } => {
    const rect = element.getBoundingClientRect();
    const computedWidth = Number.parseFloat(getComputedStyle(element).width);
    const computedHeight = Number.parseFloat(getComputedStyle(element).height);

    const widthFromLayout = Number.isFinite(computedWidth) && computedWidth > 0
        ? Math.round(computedWidth)
        : Math.round(rect.width || element.scrollWidth || element.clientWidth || 0);
    const heightFromLayout = Number.isFinite(computedHeight) && computedHeight > 0
        ? Math.round(computedHeight)
        : Math.round(rect.height || element.clientHeight || 0);
    const scrollHeight = Math.max(
        1,
        Math.round(element.scrollHeight || rect.height || element.clientHeight || 0)
    );
    const resolvedHeight = Math.max(heightFromLayout, scrollHeight);

    return {
        width: Math.max(1, Math.min(widthFromLayout, REPORT_PAGE_WIDTH_PX)),
        height: Math.max(1, resolvedHeight),
    };
};

const resolveCanvasSliceHeightPx = (pageHeightMm: number, pxPerMm: number): number => Math.max(
    1,
    Math.floor(pageHeightMm * pxPerMm)
);

const binaryFromArrayBuffer = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
        binary += String.fromCharCode(bytes[i]);
    }
    return binary;
};

const loadReportFontsForPdf = async (): Promise<ReportPdfFontCache> => {
    if (reportPdfFontCache) {
        return reportPdfFontCache;
    }

    if (!reportPdfFontLoadPromise) {
        reportPdfFontLoadPromise = (async () => {
            const loadFont = async (url: string): Promise<string> => {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`Font load failed: ${url} (${response.status})`);
                }
                const arrayBuffer = await response.arrayBuffer();
                return binaryFromArrayBuffer(arrayBuffer);
            };

            const [sans, serif] = await Promise.all([
                loadFont(REPORT_PDF_FONTS.sansFontUrl),
                loadFont(REPORT_PDF_FONTS.serifFontUrl),
            ]);

            const cache: ReportPdfFontCache = {
                sans,
                serif,
                mono: sans,
            };

            reportPdfFontCache = cache;
            return cache;
        })();
    }

    return reportPdfFontLoadPromise;
};

const ensurePdfFontsReady = async (pdf: jsPDF): Promise<void> => {
    const targetPdf = pdf as ReportFontPdf;
    if (targetPdf.__sajuPdfFontsReady) {
        return;
    }

    try {
        const fonts = await loadReportFontsForPdf();
        targetPdf.addFileToVFS(`${REPORT_PDF_FONTS.sansAlias}.ttf`, fonts.sans);
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.sansAlias}.ttf`,
            'sans-serif',
            'normal',
            400,
            'Identity-H'
        );
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.sansAlias}.ttf`,
            'sans-serif',
            'bold',
            700,
            'Identity-H'
        );

        targetPdf.addFileToVFS(`${REPORT_PDF_FONTS.serifAlias}.ttf`, fonts.serif);
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.serifAlias}.ttf`,
            'serif',
            'normal',
            400,
            'Identity-H'
        );
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.serifAlias}.ttf`,
            'serif',
            'bold',
            700,
            'Identity-H'
        );

        targetPdf.addFileToVFS(`${REPORT_PDF_FONTS.monoAlias}.ttf`, fonts.mono);
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.monoAlias}.ttf`,
            'monospace',
            'normal',
            400,
            'Identity-H'
        );
        targetPdf.addFont(
            `${REPORT_PDF_FONTS.monoAlias}.ttf`,
            'monospace',
            'bold',
            700,
            'Identity-H'
        );
    } catch (error) {
        console.warn('PDF 커스텀 폰트 등록 실패. 브라우저 기본 폰트로 진행합니다.', error);
    } finally {
        targetPdf.__sajuPdfFontsReady = true;
    }
};

type PdfCaptureSanitizeMode = 'canvas' | 'text';

const sanitizeForPdfCapture = (
    root: HTMLElement | null,
    options: { mode?: PdfCaptureSanitizeMode } = {}
) => {
    if (!root) {
        return;
    }
    const { mode = 'text' } = options;

    const all = [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))];
    all.forEach((el) => {
        el.style.setProperty('animation', 'none', 'important');
        el.style.setProperty('transition', 'none', 'important');
        el.style.setProperty('transition-property', 'none', 'important');
        el.style.setProperty('transition-duration', '0s', 'important');
        el.style.setProperty('transform', 'none', 'important');
        el.style.setProperty('willChange', 'auto', 'important');
        if (mode === 'text') {
            const computedFont = getComputedStyle(el).fontFamily;
            const declaredFont = (el.style.fontFamily || computedFont || '').trim();
            const normalizedFont = normalizePdfFont(declaredFont);
            if (declaredFont && declaredFont !== 'inherit' && declaredFont !== 'initial') {
                el.style.setProperty('font-family', normalizedFont, 'important');
            }

            const rawFontSize = parseFloat(getComputedStyle(el).fontSize);
            const resolvedFontSize = Number.isFinite(rawFontSize) && rawFontSize > 0
                ? rawFontSize
                : 13.8;
            el.style.setProperty('font-size', `${resolvedFontSize}px`, 'important');

            const computedWeight = getComputedStyle(el).fontWeight;
            if (computedWeight) {
                el.style.setProperty('font-weight', computedWeight, 'important');
            }

            const computedFontStyle = getComputedStyle(el).fontStyle;
            if (computedFontStyle && computedFontStyle !== 'normal') {
                el.style.setProperty('font-style', computedFontStyle, 'important');
            }
        }

        const computedDisplay = getComputedStyle(el).display;
        if (computedDisplay === 'contents') {
            el.style.setProperty('display', 'block', 'important');
        }

        if (
            mode === 'text'
            && (el.style.backgroundImage || getComputedStyle(el).backgroundImage).includes('gradient')
        ) {
            el.style.setProperty('backgroundImage', 'none', 'important');
            el.style.setProperty('background', '#ffffff', 'important');
        }

        if (el.tagName === 'IMG') {
            (el as HTMLImageElement).decoding = 'async';
        }
    });
};

async function waitForFonts(): Promise<void> {
    if (typeof document === 'undefined' || !(document as Document).fonts) {
        return;
    }

    try {
        await (document as Document).fonts.ready;
    } catch {
        // ignore font-readiness failures
    }
}

function getReportPages(container: HTMLElement): HTMLElement[] {
    const shellPages = Array.from(container.querySelectorAll<HTMLElement>('.report-page-shell'));
    if (shellPages.length > 0) {
        return shellPages;
    }

    return Array.from(container.children).filter(
        (node): node is HTMLElement => node instanceof HTMLElement
    );
}

async function waitForImagesToLoad(root: ParentNode): Promise<void> {
    const images = Array.from(root.querySelectorAll<HTMLImageElement>('img'));
    await Promise.all(images.map((img) => new Promise<void>((resolve) => {
        if (!img.complete || img.naturalWidth === 0) {
            const timeout = window.setTimeout(() => resolve(), 4000);
            img.addEventListener('load', () => {
                window.clearTimeout(timeout);
                resolve();
            }, { once: true });
            img.addEventListener('error', () => {
                window.clearTimeout(timeout);
                resolve();
            }, { once: true });
            return;
        }

        resolve();
    })));
}

function elementToCanvas(
    element: HTMLElement,
    scale = REPORT_DPI_SCALE,
    sanitizeMode: PdfCaptureSanitizeMode = 'text'
) {
    const { width: captureWidth, height: naturalHeight } = resolveElementCaptureSizePx(element);
    const captureHeight = Math.max(naturalHeight, REPORT_PAGE_HEIGHT_PX);

    return html2canvas(element, {
        scale,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        width: captureWidth,
        height: captureHeight,
        windowWidth: Math.max(captureWidth, 200),
        windowHeight: Math.max(captureHeight, 200),
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
        onclone: (doc) => {
            const reportRoot = doc.body;
            if (reportRoot) {
                reportRoot.style.background = '#ffffff';
            }
            sanitizeForPdfCapture(doc.body, { mode: sanitizeMode });
        },
    });
}

function addCanvasPagesToPdf(
    pdf: jsPDF,
    canvas: HTMLCanvasElement,
    options: { marginTop?: number; marginLeft?: number; addPage?: boolean } = {}
): number {
    const marginTop = options.marginTop ?? 0;
    const marginLeft = options.marginLeft ?? 0;
    const addPageFirst = options.addPage ?? false;

    const { width: pageWidthMm, height: pageHeightMm } = getPdfPageSizeMm(pdf);
    const pxPerMm = pageWidthMm > 0 ? canvas.width / pageWidthMm : canvas.width / REPORT_PAGE_WIDTH_MM;
    const pageHeightPx = Math.max(
        1,
        resolveCanvasSliceHeightPx(
            pageHeightMm - marginTop * 2,
            pxPerMm
        )
    );
    const imgFormat = 'PNG';

    let offsetY = 0;
    let pagePrinted = 0;
    while (offsetY < canvas.height) {
        const sliceHeight = Math.min(pageHeightPx, canvas.height - offsetY);
        if (sliceHeight <= 0 || sliceHeight <= REPORT_PDF_SLICE_TAIL_TOLERANCE_PX) {
            break;
        }

        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;
        const ctx = pageCanvas.getContext('2d');
        if (!ctx) return pagePrinted;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(canvas, 0, -offsetY);

        const imageData = pageCanvas.toDataURL('image/png');
        if (pagePrinted > 0 || addPageFirst) {
            pdf.addPage();
        }

        pdf.addImage(
            imageData,
            imgFormat,
            marginLeft,
            marginTop,
            pageWidthMm - marginLeft * 2,
            sliceHeight / pxPerMm - (marginTop * 2),
            undefined,
            'FAST'
        );

        offsetY += sliceHeight;
        pagePrinted += 1;
    }

    return pagePrinted;
}

/**
 * HTML 요소를 PDF로 변환하여 다운로드합니다.
 * @param elementId 캡처할 HTML 요소의 ID
 * @param options PDF 생성 옵션
 */
export async function generatePdfFromElement(
    elementId: string,
    options: PdfGeneratorOptions = {}
): Promise<void> {
    const element = document.getElementById(elementId);
    if (!element) {
        throw new Error(`Element with id "${elementId}" not found`);
    }

    const {
        fileName = 'saju_report',
        title = '사주 분석 리포트',
        includeDate = true
    } = options;

    try {
        // Show loading state
        const loadingToast = document.createElement('div');
        loadingToast.id = 'pdf-loading';
        loadingToast.innerHTML = `
            <div style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                padding: 24px 48px;
                border-radius: 12px;
                z-index: 9999;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 12px;
            ">
                <div style="
                    width: 40px;
                    height: 40px;
                    border: 3px solid rgba(212, 168, 83, 0.3);
                    border-top-color: #d4a853;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                "></div>
                <p style="color: white; margin: 0; font-size: 14px;">PDF 생성 중...</p>
            </div>
            <style>
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            </style>
        `;
        document.body.appendChild(loadingToast);
        const updateProgress = (text: string) => {
            const textElement = loadingToast.querySelector('p');
            if (textElement) {
                textElement.textContent = text;
            }
        };

        // Capture the element
        await waitForFonts();
        await waitForImagesToLoad(element);
        const dateForFile = new Date().toISOString().split('T')[0];

        // Create PDF
        let pdf = createA4Pdf();
        await ensurePdfFontsReady(pdf);

        let renderedWithCanvas = false;
        let capturedPages = 0;
        const pages = getReportPages(element);

        if (REPORT_PDF_PREFER_CANVAS) {
            updateProgress('PDF 페이지 캡처 렌더링 시도 중...');
            try {
                for (let i = 0; i < pages.length; i += 1) {
                    const canvas = await elementToCanvas(pages[i], REPORT_DPI_SCALE, 'canvas');
                    if (canvas.width === 0 || canvas.height === 0) {
                        continue;
                    }

                    const addedPages = addCanvasPagesToPdf(pdf, canvas, {
                        addPage: capturedPages > 0,
                    });
                    if (addedPages === 0) {
                        continue;
                    }
                    capturedPages += addedPages;
                    renderedWithCanvas = true;
                    updateProgress(`PDF 페이지 ${i + 1} 캡처 완료`);
                }
            } catch (error) {
                renderedWithCanvas = false;
                console.error('캡처 렌더링 중 예외 발생:', error);
                updateProgress('캡처 변환 실패, 캔버스 재시도로 다시 시도합니다...');
            }
        }

        if (!renderedWithCanvas) {
            pdf = createA4Pdf();
            await ensurePdfFontsReady(pdf);

            let renderedPages = 0;
            // For each top-level page node, capture one by one and add to PDF
            for (const pageEl of pages) {
                const canvas = await elementToCanvas(pageEl, REPORT_DPI_SCALE, 'canvas');

                if (canvas.width === 0 || canvas.height === 0) {
                    continue;
                }

                const addedPages = addCanvasPagesToPdf(pdf, canvas, {
                    addPage: renderedPages > 0,
                });
                if (addedPages > 0) {
                    renderedPages += addedPages;
                }
            }

            // If nothing could be rendered from direct children, fallback to whole container
            if (renderedPages === 0) {
                const fallbackCanvas = await elementToCanvas(element, REPORT_DPI_SCALE, 'canvas');
                if (fallbackCanvas.width === 0 || fallbackCanvas.height === 0) {
                    throw new Error('Canvas has 0 dimensions. PDF generation failed.');
                }
                renderedPages = addCanvasPagesToPdf(pdf, fallbackCanvas);
            }
        }

        // Generate filename with date
        const fullFileName = includeDate ? `${fileName}_${dateForFile}.pdf` : `${fileName}.pdf`;
        pdf.setProperties({
            title,
        });

        // Save the PDF
        pdf.save(fullFileName);

        // Remove loading toast
        removeLoadingToast();

    } catch (error) {
        console.error('PDF 생성 중 오류:', error);
        
        removeLoadingToast();
        
        throw error;
    }
}

/**
 * 사주 분석 결과를 PDF로 다운로드합니다.
 * @param name 사용자 이름 (선택적)
 */
export async function downloadSajuReportPdf(name?: string): Promise<void> {
    const fileName = name ? `사주분석_${name}` : '사주분석_리포트';
    
    await generatePdfFromElement('saju-report-content', {
        fileName,
        title: name ? `${name}님의 사주 분석 리포트` : '사주 분석 리포트',
        includeDate: true
    });
}

/**
 * 종합 보고서 PDF 생성 (섹션별 청크 렌더링)
 * @param reportData 보고서 데이터
 * @param userName 사용자 이름
 */
export async function generateFullReportPdf(
    reportData: {
        sections: Record<string, { title: string; content: string | null }>;
        monthly?: Record<string, string | null>;
        yearly?: Record<string, string | null>;
    },
    userName?: string
): Promise<void> {
    // Show loading
    const loadingToast = document.createElement('div');
    loadingToast.id = 'pdf-loading';
    loadingToast.innerHTML = `
        <div style="
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.9);
            padding: 32px 48px;
            border-radius: 16px;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
        ">
            <div style="
                width: 48px;
                height: 48px;
                border: 4px solid rgba(212, 168, 83, 0.3);
                border-top-color: #d4a853;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            "></div>
            <p id="pdf-progress-text" style="color: white; margin: 0; font-size: 16px;">PDF 생성 중...</p>
        </div>
        <style>
            @keyframes spin {
                to { transform: rotate(360deg); }
            }
        </style>
    `;
    document.body.appendChild(loadingToast);

    const updateProgress = (text: string) => {
        const el = document.getElementById('pdf-progress-text');
        if (el) el.textContent = text;
    };

    try {
        const pdf = createA4Pdf();
        const pageWidth = 210;
        const pageHeight = 297;
        const margin = 15;
        const contentWidth = pageWidth - margin * 2;
        
        // 폰트 설정
        pdf.setFont('helvetica');
        
        // === 표지 페이지 ===
        updateProgress('표지 생성 중...');
        pdf.setFillColor(10, 15, 26);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
        
        pdf.setTextColor(212, 168, 83);
        pdf.setFontSize(28);
        pdf.text('프리미엄 사주 분석서', pageWidth / 2, 100, { align: 'center' });
        
        pdf.setFontSize(16);
        pdf.setTextColor(160, 160, 160);
        pdf.text(userName ? `${userName}님을 위한 종합 운명 분석` : '종합 운명 분석', pageWidth / 2, 120, { align: 'center' });
        
        pdf.setFontSize(12);
        pdf.setTextColor(100, 100, 100);
        pdf.text(new Date().toLocaleDateString('ko-KR'), pageWidth / 2, 140, { align: 'center' });

        // === 각 섹션을 개별 렌더링 ===
        const sections: Array<{ title: string; content: string }> = [];
        
        // Part 1-8
        const partOrder = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7', 'part8'];
        for (const key of partOrder) {
            const section = reportData.sections[key];
            if (section?.content) {
                sections.push({ title: section.title, content: section.content });
            }
        }
        
        // Monthly
        if (reportData.monthly) {
            for (const [month, content] of Object.entries(reportData.monthly)) {
                if (content) {
                    sections.push({ title: `${month}월 운세`, content });
                }
            }
        }
        
        // Yearly
        if (reportData.yearly) {
            for (const [year, content] of Object.entries(reportData.yearly)) {
                if (content) {
                    sections.push({ title: `${year}년 운세`, content });
                }
            }
        }

        // 각 섹션을 페이지에 추가
        for (let i = 0; i < sections.length; i++) {
            const section = sections[i];
            updateProgress(`섹션 ${i + 1}/${sections.length} 생성 중...`);
            
            // 새 페이지 추가
            pdf.addPage();
            pdf.setFillColor(10, 15, 26);
            pdf.rect(0, 0, pageWidth, pageHeight, 'F');
            
            // 섹션 제목
            pdf.setTextColor(212, 168, 83);
            pdf.setFontSize(18);
            pdf.text(section.title, margin, 25);
            
            // 구분선
            pdf.setDrawColor(212, 168, 83);
            pdf.setLineWidth(0.5);
            pdf.line(margin, 30, pageWidth - margin, 30);
            
            // 본문 내용 (줄바꿈 처리)
            pdf.setTextColor(220, 220, 220);
            pdf.setFontSize(10);
            
            const cleanContent = section.content
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .replace(/^#+\s*/gm, '')
                .replace(/^-\s*/gm, '• ');
            
            const lines = pdf.splitTextToSize(cleanContent, contentWidth);
            
            let yPosition = 40;
            const lineHeight = 5;
            
            for (const line of lines) {
                if (yPosition > pageHeight - margin) {
                    // 새 페이지
                    pdf.addPage();
                    pdf.setFillColor(10, 15, 26);
                    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
                    yPosition = margin + 10;
                    
                    // 페이지 상단에 작은 제목
                    pdf.setTextColor(100, 100, 100);
                    pdf.setFontSize(8);
                    pdf.text(`${section.title} (계속)`, margin, margin);
                    pdf.setTextColor(220, 220, 220);
                    pdf.setFontSize(10);
                }
                
                pdf.text(line, margin, yPosition);
                yPosition += lineHeight;
            }
        }

        // 파일 저장
        updateProgress('PDF 저장 중...');
        const dateForFile = new Date().toISOString().split('T')[0];
        const fileName = userName ? `종합사주분석_${userName}_${dateForFile}.pdf` : `종합사주분석_${dateForFile}.pdf`;
        pdf.save(fileName);

    } catch (error) {
        console.error('PDF 생성 오류:', error);
        throw error;
    } finally {
        document.body.removeChild(loadingToast);
    }
}

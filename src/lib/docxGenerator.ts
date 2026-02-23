import { 
    Document, Packer, Paragraph, TextRun, ImageRun, SectionType, HeadingLevel, 
    HorizontalPositionAlign, VerticalPositionAlign, TextWrappingType, TableOfContents,
    Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, AlignmentType,
    HeightRule
} from 'docx';
import { saveAs } from 'file-saver';
import { getAdminSetting } from './adminSettings';
import { SajuResult, DaewoonResult, STEM_INFO, BRANCH_INFO } from './manse'; 
// Note: manse.ts is in same dir if docxGenerator is in lib? 
// Checked path: web/src/lib/docxGenerator.ts and web/src/lib/manse.ts. Yes.

interface ReportSection {
    title: string;
    content: string | null;
}

interface ReportData {
    sections: Record<string, ReportSection>;
    monthly?: Record<string, string | null>;
    yearly?: Record<string, string | null>;
    saju?: SajuResult;
    daewoon?: DaewoonResult;
}

// ... unchanged helper functions ...
// (I will keep helpers as they are. I'll just replace the main function)

// 헬퍼 함수: 이미지 로드
const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
    });
};

const generateCoverImage = async (imageUrl: string, titleTemplate: string, nameTemplate: string, name: string): Promise<string> => {
    const canvas = document.createElement('canvas');
    // A4 300dpi: 2480 x 3508
    const width = 1240; 
    const height = 1754;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (!ctx) throw new Error('Canvas context not available');

    // 1. 배경 이미지 그리기
    try {
        const img = await loadImage(imageUrl);
        const imgRatio = img.width / img.height;
        const canvasRatio = width / height;
        
        let drawWidth, drawHeight, offsetX, offsetY;

        if (imgRatio > canvasRatio) {
            drawHeight = height;
            drawWidth = img.width * (height / img.height);
            offsetX = (width - drawWidth) / 2;
            offsetY = 0;
        } else {
            drawWidth = width;
            drawHeight = img.height * (width / img.width);
            offsetX = 0;
            offsetY = (height - drawHeight) / 2;
        }

        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    } catch (e) {
        console.warn('Failed to load cover image, using default background', e);
        ctx.fillStyle = '#0a0f1a';
        ctx.fillRect(0, 0, width, height);
    }

    // 2. 오버레이 박스 및 텍스트 그리기
    const title = titleTemplate.replace(/"/g, '');
    const nameText = nameTemplate.replace('{name}', name).replace(/"/g, '');

    const boxWidth = width * 0.8;
    const boxHeight = height * 0.2;
    const boxX = (width - boxWidth) / 2;
    const boxY = height - boxHeight - (height * 0.1);

    const gradient = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxHeight);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 20);
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.5)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    ctx.font = 'bold 48px "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#d4a853';
    ctx.fillText(title, width / 2, boxY + boxHeight * 0.35);

    ctx.font = 'bold 80px "Malgun Gothic", sans-serif'; 
    ctx.fillStyle = '#ffffff';
    ctx.fillText(nameText, width / 2, boxY + boxHeight * 0.65);

    return canvas.toDataURL('image/png');
};

const processHtmlElementToDocx = (element: HTMLElement, defaultFontSize: number, defaultLineHeight: number): Paragraph => {
    const children: TextRun[] = [];
    
    let align = "left";
    if (element.style.textAlign) {
        if (element.style.textAlign === 'center') align = "center";
        else if (element.style.textAlign === 'right') align = "right";
        else if (element.style.textAlign === 'justify') align = "both";
    } else if (element.className.includes('ql-align-center')) {
        align = "center";
    } else if (element.className.includes('ql-align-right')) {
        align = "right";
    } else if (element.className.includes('ql-align-justify')) {
        align = "both";
    }

    const processNode = (node: Node, styles: { bold?: boolean, italic?: boolean, underline?: boolean, size?: number } = {}) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            if (text) {
                children.push(new TextRun({
                    text: text,
                    bold: styles.bold,
                    italics: styles.italic,
                    underline: styles.underline ? {} : undefined,
                    size: (styles.size || defaultFontSize) * 2,
                }));
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as HTMLElement;
            const newStyles = { ...styles };
            
            if (el.tagName === 'STRONG' || el.tagName === 'B') newStyles.bold = true;
            if (el.tagName === 'EM' || el.tagName === 'I') newStyles.italic = true;
            if (el.tagName === 'U') newStyles.underline = true;
            
            if (el.style.fontWeight === 'bold') newStyles.bold = true;
            if (el.style.fontStyle === 'italic') newStyles.italic = true;
            if (el.style.textDecoration === 'underline') newStyles.underline = true;
            
            if (el.classList.contains('ql-size-small')) newStyles.size = defaultFontSize * 0.75;
            if (el.classList.contains('ql-size-large')) newStyles.size = defaultFontSize * 1.5;
            if (el.classList.contains('ql-size-huge')) newStyles.size = defaultFontSize * 2.5;

            el.childNodes.forEach(child => processNode(child, newStyles));
        }
    };

    element.childNodes.forEach(child => processNode(child));

    return new Paragraph({
        children: children.length > 0 ? children : [new TextRun("")],
        alignment: align as any,
        spacing: {
            line: Math.round(defaultLineHeight * 240),
        }
    });
};

const getElementColorDocx = (char: string, isStem: boolean) => {
    const info = isStem ? STEM_INFO[char] : BRANCH_INFO[char];
    if (!info) return { fill: 'fafafa', color: '000000' };
    
    const colors: Record<string, { fill: string, color: string }> = {
        'Wood': { fill: 'e8f5e9', color: '1b5e20' },
        'Fire': { fill: 'ffebee', color: 'b71c1c' },
        'Earth': { fill: 'fffde7', color: 'f57f17' },
        'Metal': { fill: 'f5f5f5', color: '424242' },
        'Water': { fill: 'e3f2fd', color: '0d47a1' }
    };
    return colors[info.element] || { fill: 'fafafa', color: '000000' };
};

const isStem = (char: string) => !!STEM_INFO[char];
const isBranch = (char: string) => !!BRANCH_INFO[char];

const generateVisualManseSection = (saju: SajuResult, daewoon: DaewoonResult): (Paragraph | Table)[] => {
    const children: (Paragraph | Table)[] = [];

    // Title
    children.push(new Paragraph({
        text: "만세력 명식표 (Visual Manse)",
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        spacing: { before: 400, after: 400 },
        pageBreakBefore: true,
    }));

    // 1. Saju Pillars Table
    const pillars = [
        { label: '시주', data: saju.hour },
        { label: '일주', data: saju.day },
        { label: '월주', data: saju.month },
        { label: '년주', data: saju.year }
    ];

    const sajuRows = [
        // Label Row
        new TableRow({
            children: pillars.map(p => new TableCell({
                children: [new Paragraph({ text: p.label, alignment: AlignmentType.CENTER, style: 'normal' })],
                shading: { fill: 'f0f0f0', type: ShadingType.CLEAR, color: 'auto' },
                verticalAlign: VerticalPositionAlign.CENTER,
            }))
        }),
        // Gan Row
        new TableRow({
            children: pillars.map(p => {
                const style = getElementColorDocx(p.data.gan, true);
                return new TableCell({
                    children: [new Paragraph({
                        children: [new TextRun({ text: p.data.gan, bold: true, size: 48, color: style.color })],
                        alignment: AlignmentType.CENTER
                    })],
                    shading: { fill: style.fill, type: ShadingType.CLEAR, color: 'auto' },
                    verticalAlign: VerticalPositionAlign.CENTER,
                });
            }),
            height: { value: 1200, rule: HeightRule.ATLEAST }
        }),
        // Ji Row
        new TableRow({
            children: pillars.map(p => {
                const style = getElementColorDocx(p.data.ji, false);
                return new TableCell({
                    children: [new Paragraph({
                        children: [new TextRun({ text: p.data.ji, bold: true, size: 48, color: style.color })],
                        alignment: AlignmentType.CENTER
                    })],
                    shading: { fill: style.fill, type: ShadingType.CLEAR, color: 'auto' },
                    verticalAlign: VerticalPositionAlign.CENTER,
                });
            }),
            height: { value: 1200, rule: HeightRule.ATLEAST }
        }),
        // TenGod Row
        new TableRow({
            children: pillars.map(p => new TableCell({
                children: [
                    new Paragraph({ text: p.data.tenGod || '', alignment: AlignmentType.CENTER, style: 'caption' }),
                    new Paragraph({ text: p.data.jiTenGod || '', alignment: AlignmentType.CENTER, style: 'caption' })
                ],
                verticalAlign: VerticalPositionAlign.CENTER,
            }))
        })
    ];

    children.push(new Table({
        rows: sajuRows,
        width: { size: 100, type: WidthType.PERCENTAGE },
        alignment: AlignmentType.CENTER
    }));

    children.push(new Paragraph({ text: "", spacing: { after: 400 } }));

    // 2. Element Summary (Simple Text)
    const counts: Record<string, number> = { 'Wood': 0, 'Fire': 0, 'Earth': 0, 'Metal': 0, 'Water': 0 };
    const getEl = (c: string) => (STEM_INFO[c] || BRANCH_INFO[c])?.element;
    
    [saju.year, saju.month, saju.day, saju.hour].forEach(p => {
        const e1 = getEl(p.gan); if(e1 && counts[e1] !== undefined) counts[e1]++;
        const e2 = getEl(p.ji); if(e2 && counts[e2] !== undefined) counts[e2]++;
    });

    const summaryRow = new TableRow({
        children: Object.entries(counts).map(([el, count]) => {
            const tr: any = { 'Wood': '목', 'Fire': '화', 'Earth': '토', 'Metal': '금', 'Water': '수' };
            const style = {
                'Wood': { fill: 'e8f5e9' }, 'Fire': { fill: 'ffebee' }, 'Earth': { fill: 'fffde7' },
                'Metal': { fill: 'f5f5f5' }, 'Water': { fill: 'e3f2fd' }
            }[el] || { fill: 'ffffff' };
            
            return new TableCell({
                children: [
                    new Paragraph({ 
                        children: [new TextRun({ text: `${tr[el]} (${el})`, bold: true })], // Fixed bold
                        alignment: AlignmentType.CENTER 
                    }),
                    new Paragraph({ 
                        children: [new TextRun({ text: `${count}`, size: 32 })], // Fixed size
                        alignment: AlignmentType.CENTER 
                    })
                ],
                shading: { fill: style.fill, type: ShadingType.CLEAR, color: 'auto' },
            });
        })
    });

    children.push(new Paragraph({ text: "오행 분포", heading: HeadingLevel.HEADING_2, spacing: { after: 200 } }));
    children.push(new Table({
        rows: [summaryRow],
        width: { size: 100, type: WidthType.PERCENTAGE },
    }));

    children.push(new Paragraph({ text: "", spacing: { after: 400 } }));

    // 3. Daewoon Table
    if (daewoon) {
        children.push(new Paragraph({ 
            text: `대운 (${daewoon.startAge}대운 ${daewoon.direction})`, 
            heading: HeadingLevel.HEADING_2, 
            spacing: { after: 200 } 
        }));

        const headerCells = daewoon.pillars.map(p => new TableCell({
            children: [new Paragraph({ 
                children: [new TextRun({ text: String(p.startAge), size: 20 })], // Fixed size
                alignment: AlignmentType.CENTER 
            })],
            shading: { fill: 'f0f0f0', type: ShadingType.CLEAR, color: 'auto' }
        }));
        
        const bodyCells = daewoon.pillars.map(p => {
             const style = getElementColorDocx(p.gan, true);
             return new TableCell({
                 children: [
                     new Paragraph({ 
                         children: [
                             new TextRun({ text: p.gan, bold: true, color: style.color }),
                             new TextRun({ text: " " }),
                             new TextRun({ text: p.ji, bold: true })
                         ],
                         alignment: AlignmentType.CENTER 
                     })
                 ],
                 verticalAlign: VerticalPositionAlign.CENTER
             });
        });

        children.push(new Table({
            rows: [
                new TableRow({ children: headerCells }),
                new TableRow({ children: bodyCells })
            ],
            width: { size: 100, type: WidthType.PERCENTAGE },
        }));
    }

    return children;
};

export async function generateWordReport(
    reportData: ReportData,
    userName: string = '고객',
    onStateChange?: (state: string | null) => void
) {
    onStateChange?.('설정 불러오는 중...');
    
    // 1. 설정 불러오기
    const coverImageUrl = await getAdminSetting('report_cover_image', null);
    const titleTemplate = await getAdminSetting('report_title_template', '사주 분석 보고서');
    const nameTemplate = await getAdminSetting('report_name_template', '{name} 님');
    const tocConfigStr = await getAdminSetting('report_toc_config', '[]');
    let tocConfig = [];
    try {
        tocConfig = JSON.parse(tocConfigStr);
        if (!Array.isArray(tocConfig) || tocConfig.length === 0) throw new Error('Empty config');
    } catch {
        // Fallback default
        tocConfig = [
            {"id": "part1", "title": "나의 사주팔자 상세분석"},
            {"id": "part2", "title": "내 인생의 황금기"},
            {"id": "part3", "title": "연애운과 배우자운"},
            {"id": "part4", "title": "나의 재물운 분석"},
            {"id": "part5", "title": "직업과 성공의 운명"},
            {"id": "part6", "title": "건강과 체질"},
            {"id": "part7", "title": "운명의 귀인"},
            {"id": "part8", "title": "개운법"}
        ];
    }

    // 2. 표지 이미지 생성
    onStateChange?.('표지 생성 중...');
    let coverImageBase64: string | null = null;

    const introContent = await getAdminSetting('report_intro_content', '');
    const introFontSize = parseFloat(await getAdminSetting('report_intro_font_size', '15'));
    const introLineHeight = parseFloat(await getAdminSetting('report_intro_line_height', '1.5'));
    
    if (coverImageUrl && coverImageUrl !== 'null') {
        try {
            coverImageBase64 = await generateCoverImage(coverImageUrl, titleTemplate, nameTemplate, userName);
        } catch (e) {
            console.error('Cover generation failed:', e);
        }
    }

    onStateChange?.('문서 구성 중...');

    // 3. 문서 섹션 구성
    const docSections = [];

    // --- 표지 섹션 ---
    const coverChildren: any[] = [];
    if (coverImageBase64) {
        const imageBuffer = Uint8Array.from(atob(coverImageBase64.split(',')[1]), c => c.charCodeAt(0));
        coverChildren.push(
            new Paragraph({
                children: [
                    new ImageRun({
                        data: imageBuffer,
                        transformation: {
                            width: 794,
                            height: 1123,
                        },
                        floating: {
                            horizontalPosition: { align: HorizontalPositionAlign.CENTER },
                            verticalPosition: { align: VerticalPositionAlign.CENTER },
                            wrap: { type: TextWrappingType.SQUARE }
                        }
                    } as any),
                ],
            })
        );
    } else {
        coverChildren.push(
            new Paragraph({
                text: titleTemplate.replace(/"/g, ''),
                heading: HeadingLevel.TITLE,
                alignment: "center",
                spacing: { before: 4000 },
            }),
            new Paragraph({
                text: nameTemplate.replace('{name}', userName).replace(/"/g, ''),
                heading: HeadingLevel.HEADING_1,
                alignment: "center",
                spacing: { before: 800 },
            }),
            new Paragraph({
                text: new Date().toLocaleDateString('ko-KR'),
                alignment: "center",
                spacing: { before: 800 },
            })
        );
    }

    docSections.push({
        properties: {
            type: SectionType.NEXT_PAGE,
            page: { margin: { top: 0, right: 0, bottom: 0, left: 0 } },
        },
        children: coverChildren,
    });

    // --- 소개글 섹션 ---
    if (introContent && introContent.length > 0) {
        const introHtml = introContent.replace(/"/g, '').replace(/{name}/g, userName);
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(introHtml, 'text/html');
        const bodyChildren = Array.from(xmlDoc.body.children);
        
        const introDocChildren: Paragraph[] = [];
        if (bodyChildren.length === 0) {
             const nodes = Array.from(xmlDoc.body.childNodes);
             nodes.forEach(node => {
                 if (node.nodeType === Node.TEXT_NODE) {
                     introDocChildren.push(new Paragraph({
                         children: [new TextRun({ text: node.textContent || '', size: introFontSize * 2 })],
                         spacing: { line: Math.round(introLineHeight * 240) }
                     }));
                 } else if (node.nodeName === 'P' || node.nodeName === 'DIV' || node.nodeName === 'H1' || node.nodeName === 'H2') {
                     introDocChildren.push(processHtmlElementToDocx(node as HTMLElement, introFontSize, introLineHeight));
                 }
             });
        } else {
             bodyChildren.forEach(node => {
                introDocChildren.push(processHtmlElementToDocx(node as HTMLElement, introFontSize, introLineHeight));
             });
        }

        docSections.push({
            properties: {
                type: SectionType.NEXT_PAGE,
                page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
            },
            children: introDocChildren,
        });
    }

    // --- 목차 섹션 (CONTENTS) ---
    // 사용자 요구: CONTENTS 와 목차 글자는 이미지와 똑같이 폰트와 크기...
    // 이미지 스타일을 모르므로 일반적인 고급 스타일 적용.
    // "CONTENTS" -> Center? Left? Usually TOC is formal.
    // I'll make a dedicated page for TOC.
    docSections.push({
        properties: {
            type: SectionType.NEXT_PAGE,
            page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        children: [
            new Paragraph({
                text: "CONTENTS",
                heading: HeadingLevel.HEADING_1,
                alignment: "center",
                spacing: { after: 800 },
            }),
        ],
    });

    // --- 만세력 시각화 (Visual Manse) ---
    if (reportData.saju && reportData.daewoon) {
        const manseSection = generateVisualManseSection(reportData.saju, reportData.daewoon);
        docSections.push({
            properties: {
                type: SectionType.NEXT_PAGE,
                page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
            },
            children: manseSection,
        });
    }


    // --- 본문 내용 ---
    const mainContentChildren: any[] = [];
    
    // Configured Parts
    for (const item of tocConfig) {
        // Find content by ID or title match?
        // Using item.id matching reportData.sections key
        // Note: reportData.sections keys might be 'part1' or 'part1_personality'.
        // If reportGenerator stores keys as 'part1', 'part2' (ids), we are good.
        // If it stores legacy keys, we need to map.
        // My reportGenerator update stores: `sections: { [section.id]: content }`.
        // So `reportData.sections[item.id]` should work nicely if I used that.
        // However, `sections` maps full object.
        
        let content = reportData.sections[item.id]?.content;

        // Fallback for legacy keys if not found
        if (!content && item.id.startsWith('part')) {
            // Try to find matching key in sections object (e.g. part1_personality)
            const legacyKey = Object.keys(reportData.sections).find(k => k.startsWith(item.id + '_'));
            if (legacyKey) {
                content = reportData.sections[legacyKey]?.content;
            }
        }
        
        // If still not found, content is missing or not generated.
        if (content) {
            mainContentChildren.push(
                new Paragraph({
                    text: item.title,
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 400, after: 200 },
                    pageBreakBefore: true,
                })
            );

            // 마크다운 처리
            const lines = content.split('\n');
            for (const line of lines) {
                if (line.trim() === '') {
                    mainContentChildren.push(new Paragraph({ text: "" }));
                    continue;
                }
                
                let cleanLine = line.replace(/^\#+\s/, '')
                                   .replace(/\*\*/g, '')
                                   .replace(/\*/g, '');
                                   
                const isBullet = line.trim().startsWith('-');
                if (isBullet) cleanLine = cleanLine.replace(/^-\s/, '');

                mainContentChildren.push(
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: cleanLine,
                                size: 24, // 12pt
                            })
                        ],
                        bullet: isBullet ? { level: 0 } : undefined,
                        spacing: { line: 360 },
                    })
                );
            }
        }
    }

    // Monthly & Yearly (Appendices)
    // Should they be in TOC? If they have Heading Level 1 or 2, they will appear in TOC automatically.
    // I will give them Level 2 to show hierarchically or Level 1.
    // Usually Monthly/Yearly are "Chapter 9", "Chapter 10".
    
    if (reportData.monthly) {
        mainContentChildren.push(new Paragraph({
            text: "월별 운세",
            heading: HeadingLevel.HEADING_1,
            pageBreakBefore: true,
        }));
        
        for (const [month, content] of Object.entries(reportData.monthly)) {
            if (content) {
                mainContentChildren.push(
                    new Paragraph({
                        text: `${month}월 운세`,
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 },
                    })
                );
                // Content...
                const lines = content.split('\n');
                for (const line of lines) {
                    if (!line.trim()) continue;
                    mainContentChildren.push(new Paragraph({ 
                        children: [new TextRun({ text: line.replace(/\*\*/g, ''), size: 24 })],
                        spacing: { line: 360 } 
                    }));
                }
            }
        }
    }

    if (reportData.yearly) {
         mainContentChildren.push(new Paragraph({
            text: "연도별 운세",
            heading: HeadingLevel.HEADING_1,
            pageBreakBefore: true,
        }));

        for (const [year, content] of Object.entries(reportData.yearly)) {
            if (content) {
                mainContentChildren.push(
                    new Paragraph({
                        text: `${year}년 운세`,
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 },
                    })
                );
                // Content...
                const lines = content.split('\n');
                for (const line of lines) {
                     if (!line.trim()) continue;
                    mainContentChildren.push(new Paragraph({ 
                        children: [new TextRun({ text: line.replace(/\*\*/g, ''), size: 24 })],
                        spacing: { line: 360 } 
                    }));
                }
            }
        }
    }

    docSections.push({
        properties: {
             page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        children: mainContentChildren
    });

    onStateChange?.('파일 생성 중...');

    const doc = new Document({
        sections: docSections
    });

    const blob = await Packer.toBlob(doc);
    const dateStr = new Date().toISOString().split('T')[0];
    saveAs(blob, `사주분석보고서_${userName}_${dateStr}.docx`);
    
    onStateChange?.(null);
}

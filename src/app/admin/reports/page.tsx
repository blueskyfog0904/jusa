'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Save, AlertCircle, Upload, Image as ImageIcon, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import RichEditor from '@/components/RichEditor';
import TocEditor, { TocItem, PromptOption } from '@/components/TocEditor';

const IMAGE_URL_PATTERN = /(?:https?:\/\/[^\s"']+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"']*)?|\/(?:[^\s"'<>]+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"'<>]*)?))/gi;
const IMAGE_PATH_ONLY = /^(?:https?:\/\/[^\s"']+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"']*)?|\/(?:[^\s"'<>]+\.(?:jpe?g|png|gif|webp|bmp|svg|avif|heic)(?:\?[^\s"'<>]*)?)$/i;
const HTML_TAG_PATTERN = /<[^>]+>/;

const escapeHtmlText = (text: string): string =>
    text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const toPreviewHtml = (value: string, nameToken = '홍길동'): string => {
    const replaced = value.replace(/{name}/g, nameToken).trim();
    if (!replaced) return '<p style="color:#ccc; font-style:italic;">내용을 입력해주세요...</p>';

    if (HTML_TAG_PATTERN.test(replaced)) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(replaced, 'text/html');
        const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        let changed = false;

        while (walker.nextNode()) {
            const node = walker.currentNode;
            const text = node.textContent?.trim();
            if (!text || !IMAGE_PATH_ONLY.test(text)) continue;

            const img = doc.createElement('img');
            img.src = text;
            img.alt = '소개 이미지';
            img.className = 'max-w-full h-auto rounded-md my-5';

            node.parentNode?.replaceChild(img, node);
            changed = true;
        }

        if (changed) {
            return doc.body.innerHTML || '<p style="color:#ccc; font-style:italic;">내용을 입력해주세요...</p>';
        }
        return replaced;
    }

    const escaped = escapeHtmlText(replaced).replace(IMAGE_URL_PATTERN, (url) => `<img src="${url}" alt="소개 이미지" class="max-w-full h-auto rounded-md my-5" />`);
    const withParagraphs = escaped
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<p>${line}</p>`)
        .join('');
    return withParagraphs || '<p style="color:#ccc; font-style:italic;">내용을 입력해주세요...</p>';
};

const REPORT_FONT_SCALE_FALLBACK = 1.5;

const normalizeSettingValue = (value: unknown): string => {
    if (typeof value !== 'string') {
        return '';
    }

    return (value.startsWith('"') && value.endsWith('"')) ? value.slice(1, -1) : value;
};

const normalizeNumberSetting = (value: unknown, fallback: number): number => {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        return value;
    }

    const normalized = normalizeSettingValue(value);
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

type AdminSettingData = {
    key: string;
    value: unknown;
};

type AdminPromptData = {
    key: string;
    description?: string;
};

// Collapsible Section Component
const CollapsibleSection = ({ title, children, defaultOpen = false }: { title: string, children: React.ReactNode, defaultOpen?: boolean }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="bg-gray-900 section-card rounded-xl border border-gray-800 overflow-hidden">
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-6 hover:bg-gray-800/50 transition-colors"
            >
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                    {title}
                </h2>
                {isOpen ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
            </button>
            
            {isOpen && (
                <div className="p-6 border-t border-gray-800">
                    {children}
                </div>
            )}
        </div>
    );
};

export default function ReportSettingsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Settings state
    const [coverImage, setCoverImage] = useState<string | null>(null);
    const [titleTemplate, setTitleTemplate] = useState('사주 분석 보고서');
    const [nameTemplate, setNameTemplate] = useState('{name} 님');
    
    // Intro Settings state (Richtext content)
    const [introContent, setIntroContent] = useState('');
    // These legacy style states might be less relevant with Rich Text, but we keep them as "defaults" or container styles if needed.
    // However, user requested "apply to selected element", which RichEditor handles.
    // We will keep these but maybe use them as defaults for the preview container or initial values.
    const [introFontSize, setIntroFontSize] = useState(15);
    const [introLineHeight, setIntroLineHeight] = useState(1.5);
    const [reportFontScale, setReportFontScale] = useState(REPORT_FONT_SCALE_FALLBACK);

    // TOC Settings
    const [tocItems, setTocItems] = useState<TocItem[]>([]);
    const [availablePrompts, setAvailablePrompts] = useState<PromptOption[]>([]);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/settings?category=report');
            const data = await res.json();

            if (data.success && Array.isArray(data.data)) {
                const settings = data.data as AdminSettingData[];
                settings.forEach((setting) => {
                    const val = setting.value;
                    const cleanVal = normalizeSettingValue(val);

                    switch (setting.key) {
                        case 'report_cover_image':
                            setCoverImage(cleanVal === 'null' ? null : cleanVal);
                            break;
                        case 'report_title_template':
                            setTitleTemplate(cleanVal);
                            break;
                        case 'report_name_template':
                            setNameTemplate(cleanVal);
                            break;
                        case 'report_intro_content':
                            // Handle potential escaped quotes for HTML content
                            setIntroContent(cleanVal.replace(/\\"/g, '"'));
                            break;
                        case 'report_intro_font_size':
                            setIntroFontSize(Number(cleanVal));
                            break;
                        case 'report_intro_line_height':
                            setIntroLineHeight(Number(cleanVal));
                            break;
                        case 'report_toc_config':
                            try {
                                const parsed = typeof cleanVal === 'string' ? JSON.parse(cleanVal) : cleanVal;
                                setTocItems(parsed);
                            } catch (e) {
                                console.error('Failed to parse TOC config:', e);
                            }
                            break;
                        case 'report_font_scale':
                            setReportFontScale(normalizeNumberSetting(val, REPORT_FONT_SCALE_FALLBACK));
                            break;
                    }
                });
            }
        } catch (error) {
            console.error('Failed to fetch settings:', error);
            setMessage({ type: 'error', text: '설정을 불러오는데 실패했습니다.' });
        } finally {
            setLoading(false);
        }
    };

    const fetchPrompts = async () => {
        try {
            const res = await fetch('/api/admin/settings?category=prompt');
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
                const settings = data.data as AdminPromptData[];
                setAvailablePrompts(settings.map((p) => ({
                    key: p.key,
                    description: p.description
                })));
            }
        } catch (error) {
            console.error('Failed to fetch prompts:', error);
        }
    };

    useEffect(() => {
        fetchPrompts();
    }, []);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setMessage(null);

        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `cover_${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('report-assets')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('report-assets')
                .getPublicUrl(filePath);

            setCoverImage(publicUrl);
            setMessage({ type: 'success', text: '이미지가 업로드되었습니다. 반드시 저장 버튼을 눌러 확정해주세요.' });
        } catch (error: unknown) {
            console.error('Upload failed:', error);
            const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
            setMessage({ type: 'error', text: `업로드 실패: ${message}` });
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);

        try {
            const settings = [
                { key: 'report_cover_image', value: coverImage || 'null', category: 'report' },
                { key: 'report_title_template', value: `"${titleTemplate}"`, category: 'report' },
                { key: 'report_name_template', value: `"${nameTemplate}"`, category: 'report' },
                { key: 'report_intro_content', value: `"${introContent.replace(/"/g, '\\"')}"`, category: 'report' }, // Escape double quotes for JSON storage
                { key: 'report_intro_font_size', value: `"${introFontSize}"`, category: 'report' },
                { key: 'report_intro_line_height', value: `"${introLineHeight}"`, category: 'report' },
                { key: 'report_toc_config', value: JSON.stringify(tocItems), category: 'report' },
                { key: 'report_font_scale', value: Number(reportFontScale.toFixed(2)), category: 'report' }
            ];

            for (const setting of settings) {
                await fetch('/api/admin/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(setting)
                });
            }

            setMessage({ type: 'success', text: '보고서 설정이 저장되었습니다!' });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : '저장 중 오류가 발생했습니다.';
            setMessage({ type: 'error', text: message });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-4xl pb-20">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-white">보고서 관리</h1>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-3 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition-all shadow-lg hover:shadow-amber-500/20 disabled:opacity-50"
                >
                    {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                    {saving ? '저장 중...' : '설정 저장하기'}
                </button>
            </div>

            {message && (
                <div className={`p-4 rounded-lg flex items-center gap-3 ${
                    message.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                }`}>
                    <AlertCircle size={20} />
                    {message.text}
                </div>
            )}

            {/* Cover Image Section */}
            <CollapsibleSection title="표지 디자인 (Cover)" defaultOpen={true}>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <p className="text-gray-400 text-sm">
                            보고서의 첫 페이지로 사용될 배경 이미지입니다.
                            <br />
                            A4 비율(210x297mm)의 이미지를 권장합니다.
                        </p>
                        
                        <div className="flex gap-4">
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageUpload}
                                accept="image/*"
                                className="hidden"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white hover:bg-gray-750 hover:border-amber-500 transition-all disabled:opacity-50"
                            >
                                {uploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
                                {uploading ? '업로드 중...' : '이미지 업로드'}
                            </button>
                            
                            {coverImage && (
                                <button
                                    onClick={() => setCoverImage(null)}
                                    className="px-4 py-2 text-red-400 hover:text-red-300 transition-colors"
                                >
                                    삭제
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="aspect-[210/297] bg-gray-950 rounded-lg border-2 border-dashed border-gray-800 flex items-center justify-center overflow-hidden relative">
                        {coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img 
                                src={coverImage} 
                                alt="Report Cover" 
                                className="w-full h-full object-cover" 
                            />
                        ) : (
                            <div className="text-center text-gray-600">
                                <ImageIcon size={48} className="mx-auto mb-2 opacity-50" />
                                <p>이미지 없음</p>
                            </div>
                        )}
                        
                        {/* Overlay Preview */}
                        {coverImage && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none p-8">
                                <div className="mt-auto mb-20 bg-black/30 backdrop-blur-sm p-4 rounded-lg border border-white/10 text-center w-full max-w-xs">
                                    <p className="text-gray-200 text-sm mb-1">{titleTemplate}</p>
                                    <p className="text-white text-xl font-bold">
                                        {nameTemplate.replace('{name}', '홍길동')}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </CollapsibleSection>

            {/* Intro Page Settings */}
            <CollapsibleSection title="소개글 설정 (Introduction Page)" defaultOpen={true}>
                 <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm text-gray-400 mb-2">소개글 본문 (Rich Text)</label>
                            
                            {/* Rich Text Editor */}
                            <div className="mb-8">
                                <RichEditor 
                                    value={introContent} 
                                    onChange={setIntroContent}
                                    placeholder="보고서 두 번째 페이지에 들어갈 소개글을 입력하세요."
                                    style={{ height: '300px' }}
                                />
                            </div>

                            <p className="text-xs text-gray-500 mt-2">
                                <span className="text-amber-500">{`{name}`}</span>을 입력하면 고객 이름으로 자동 변경됩니다.
                                <br />원하는 텍스트를 드래그하여 굵게, 크기, 정렬 등을 설정하세요.
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">기본 글자 크기 (pt)</label>
                                <input 
                                    type="number" 
                                    value={introFontSize}
                                    onChange={(e) => setIntroFontSize(Number(e.target.value))}
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">기본 줄 간격</label>
                                <input 
                                    type="number" 
                                    step="0.1"
                                    value={introLineHeight}
                                    onChange={(e) => setIntroLineHeight(Number(e.target.value))}
                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Preview - moved below to not overlay */}
                    <div className="mt-4">
                        <h4 className="text-gray-400 mb-2 text-sm">미리보기 (스타일 적용 예시)</h4>
                        <div className="bg-white rounded-lg p-8 min-h-[400px] shadow-inner text-black relative ql-editor">
                             <div className="absolute top-2 right-2 px-2 py-1 bg-gray-200 text-xs text-gray-600 rounded opacity-50 pointer-events-none">
                                 A4 문서 예시
                             </div>
                            <div 
                                 style={{
                                     fontSize: `${introFontSize}pt`,
                                     lineHeight: introLineHeight,
                                     fontFamily: '"Malgun Gothic", serif'
                                 }}
                                 // Render the HTML content safely
                                 dangerouslySetInnerHTML={{ 
                                     __html: introContent ? toPreviewHtml(introContent, '홍길동') : '<p style="color:#ccc; font-style:italic;">내용을 입력해주세요...</p>' 
                                 }}
                             />
                        </div>
                    </div>
                 </div>
            </CollapsibleSection>

            {/* TOC Settings */}
            <CollapsibleSection title="목차 설정 (Contents)" defaultOpen={true}>
                 <div className="space-y-4">
                    <p className="text-gray-400 text-sm">
                        보고서의 목차를 구성합니다. 순서를 변경하거나 각 항목에 연결될 AI 프롬프트를 선택할 수 있습니다.
                    </p>
                    <TocEditor 
                        items={tocItems}
                        onChange={setTocItems}
                        prompts={availablePrompts}
                    />
                 </div>
            </CollapsibleSection>

            {/* Template Settings */}
            <CollapsibleSection title="기본 텍스트 설정">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">제목 템플릿</label>
                        <input 
                            type="text" 
                            value={titleTemplate}
                            onChange={(e) => setTitleTemplate(e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            placeholder="예: 사주 분석 보고서"
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">고객명 표시 템플릿</label>
                        <input 
                            type="text" 
                            value={nameTemplate}
                            onChange={(e) => setNameTemplate(e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                            placeholder="예: {name} 님"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            &apos;{`{name}`}&apos; 부분이 고객 이름으로 대체됩니다.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm text-gray-400 mb-2">보고서 폰트 배율</label>
                        <input
                            type="number"
                            min="0.8"
                            max="3"
                            step="0.05"
                            value={reportFontScale}
                            onChange={(e) => setReportFontScale(Number.parseFloat(e.target.value) || REPORT_FONT_SCALE_FALLBACK)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            기본 폰트 크기를 기준으로 곱해지는 배율입니다. (예: 1.5 = 150%)
                        </p>
                    </div>
                 </div>
            </CollapsibleSection>
        </div>
    );
}

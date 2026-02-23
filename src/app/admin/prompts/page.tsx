'use client';

import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, AlertCircle, Copy, Check, History, RotateCcw, Trash2, Plus } from 'lucide-react';

interface Setting {
    id: string;
    key: string;
    value: any;
    description: string;
    category: string;
}

interface TocItem {
    id: string;
    title: string;
    promptId: string;
}

interface PromptVersion {
    id: string;
    name: string;
    description: string;
    created_at: string;
}

// 시스템 프롬프트는 항상 맨 위에 고정
const SYSTEM_PROMPT_KEY = 'prompt_system';
const SYSTEM_PROMPT_LABEL = { 
    name: '시스템 프롬프트', 
    description: '모든 AI 분석에 공통으로 적용되는 기본 프롬프트' 
};

// 출력 형식 프롬프트는 맨 아래에 고정
const OUTPUT_FORMAT_PROMPT_KEY = 'prompt_output_format';
const OUTPUT_FORMAT_PROMPT_LABEL = {
    name: '출력형식 (프롬프트 맨뒤)',
    description: 'AI 응답의 JSON 형식을 지정하는 프롬프트 (각 챕터 프롬프트 뒤에 추가됨)'
};

export default function PromptsManagement() {
    // Basic Data State
    const [settings, setSettings] = useState<Setting[]>([]);
    const [tocItems, setTocItems] = useState<TocItem[]>([]);
    const [loading, setLoading] = useState(true);
    
    // UI State
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    const [editedValue, setEditedValue] = useState('');
    const [selectedTocIndex, setSelectedTocIndex] = useState<number | null>(null);
    
    // Status State
    const [saving, setSaving] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [copied, setCopied] = useState(false);
    
    // Config State
    const [requestMode, setRequestMode] = useState<'single' | 'multiple'>('multiple');
    const [savingMode, setSavingMode] = useState(false);

    // Version Control State
    const [versions, setVersions] = useState<PromptVersion[]>([]);
    const [loadingVersions, setLoadingVersions] = useState(false);
    const [showVersionModal, setShowVersionModal] = useState(false);
    const [newVersionName, setNewVersionName] = useState('');
    const [newVersionDesc, setNewVersionDesc] = useState('');
    const [restoringVersion, setRestoringVersion] = useState<string | null>(null);

    useEffect(() => {
        fetchData();
        fetchVersions();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const timestamp = Date.now();
            // 프롬프트 설정 가져오기
            const promptRes = await fetch(`/api/admin/settings?category=prompt&_t=${timestamp}`);
            const promptData = await promptRes.json();
            
            // 보고서 설정(TOC 포함) 가져오기
            const reportRes = await fetch(`/api/admin/settings?key=report_toc_config&_t=${timestamp}`);
            const reportData = await reportRes.json();
            
            // 프롬프트 요청 모드 가져오기
            const modeRes = await fetch(`/api/admin/settings?key=prompt_request_mode&_t=${timestamp}`);
            const modeData = await modeRes.json();
            if (modeData.success && modeData.data) {
                const modeValue = modeData.data.value;
                if (modeValue === 'single' || modeValue === 'multiple') {
                    setRequestMode(modeValue);
                }
            }
            
            if (promptData.success) {
                setSettings(promptData.data);
            }
            
            if (reportData.success && reportData.data) {
                try {
                    const tocValue = reportData.data.value;
                    const parsed = typeof tocValue === 'string' ? JSON.parse(tocValue) : tocValue;
                    setTocItems(Array.isArray(parsed) ? parsed : []);
                } catch (e) {
                    console.error('Failed to parse TOC config:', e);
                    setTocItems([]);
                }
            }

            // 시스템 프롬프트를 기본 선택 (최초 로드 시점)
            if (promptData.success && promptData.data.length > 0 && !selectedKey) {
                const systemPrompt = promptData.data.find((s: Setting) => s.key === SYSTEM_PROMPT_KEY);
                if (systemPrompt) {
                    setSelectedKey(SYSTEM_PROMPT_KEY);
                    setEditedValue(typeof systemPrompt.value === 'string' 
                        ? systemPrompt.value 
                        : JSON.stringify(systemPrompt.value, null, 2));
                }
            }
        } catch (error) {
            console.error('Failed to fetch settings:', error);
            setMessage({ type: 'error', text: '설정을 불러오는데 실패했습니다.' });
        } finally {
            setLoading(false);
        }
    };

    const fetchVersions = async () => {
        setLoadingVersions(true);
        try {
            const res = await fetch(`/api/admin/versions?_t=${Date.now()}`);
            const data = await res.json();
            if (data.success) {
                setVersions(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch versions:', error);
        } finally {
            setLoadingVersions(false);
        }
    };

    const handleCreateVersion = async () => {
        if (!newVersionName.trim()) {
            alert('버전 이름을 입력해주세요.');
            return;
        }

        try {
            const res = await fetch('/api/admin/versions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: newVersionName,
                    description: newVersionDesc
                })
            });
            const result = await res.json();
            
            if (result.success) {
                setMessage({ type: 'success', text: '새 버전이 저장되었습니다.' });
                setNewVersionName('');
                setNewVersionDesc('');
                setShowVersionModal(false);
                fetchVersions(); // 목록 갱신
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            alert(`버전 생성 실패: ${error.message}`);
        }
    };

    const handleRestoreVersion = async (versionId: string) => {
        if (!confirm('현재 설정이 선택한 버전으로 덮어씌워집니다. 계속하시겠습니까?')) return;
        
        setRestoringVersion(versionId);
        try {
            const res = await fetch(`/api/admin/versions/${versionId}`, {
                method: 'POST' // POST to restore
            });
            const result = await res.json();

            if (result.success) {
                setMessage({ type: 'success', text: '버전이 복원되었습니다.' });
                await fetchData(); // 설정 새로고침
                // 편집 중인 내용도 현재(복원된) 값으로 갱신해야 함
                // fetchData에서 selectedKey가 있으면 유지하되, 값을 갱신하려면 로직이 복잡해지므로
                // 간단히 페이지 리로드 또는 상태 초기화가 나을 수도 있으나 UX상 fetchData 후 값 재설정 시도
                const updatedSettings = result.data || []; 
                // Wait, result usually doesn't return full data. We rely on fetchData.
                // fetchData updates `settings` state.
                // Note: fetchData is async. We might see stale state if we try to setEditedValue immediately.
                // We will rely on React rendering, but `editedValue` is controlled state.
                // We should update `editedValue` based on the newly fetched settings.
                // Since fetchData uses `setSettings`, we can add a dependency or force update manually.
                // Let's just reset selection or rely on user to re-select to see changes? 
                // Better: find the new value for selectedKey from the server.
                if (selectedKey) {
                    // Re-fetch logic for current key specifically? 
                    // Actually fetchData gets all prompts.
                    // We need to wait for fetchData to complete, then update editedValue.
                    // We can chain it.
                    // But fetchData sets state, which is async.
                    // Let's just re-select the key manually.
                    // Or simpler: reload page? No, that's bad SPA UX.
                    // Let's traverse the newly fetched data in next render? No.
                    // We will just clear selectedKey to force re-selection? Or keep it and user sees old value until they click again?
                    // Best: Update editedValue explicitly.
                    // Re-fetch specific key
                    const singleRes = await fetch(`/api/admin/settings?key=${selectedKey}&category=prompt&_t=${Date.now()}`);
                    const singleData = await singleRes.json();
                    if (singleData.success && singleData.data && singleData.data.length > 0) {
                         const newVal = singleData.data[0].value;
                         setEditedValue(typeof newVal === 'string' ? newVal : JSON.stringify(newVal, null, 2));
                    }
                }
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
            alert(`복원 실패: ${error.message}`);
        } finally {
            setRestoringVersion(null);
        }
    };

    const handleDeleteVersion = async (versionId: string, e: React.MouseEvent) => {
        e.stopPropagation(); // 드롭다운 닫힘 방지 등
        if (!confirm('정말 이 버전을 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(`/api/admin/versions/${versionId}`, {
                method: 'DELETE'
            });
            const result = await res.json();
            if (result.success) {
                fetchVersions();
                setMessage({ type: 'success', text: '버전이 삭제되었습니다.' });
            } else {
                throw new Error(result.error);
            }
        } catch (error: any) {
             alert(`삭제 실패: ${error.message}`);
        }
    };
    
    // ... (Existing helper functions: getPromptListFromToc, handleSelect, handleSave, etc.)
    // TOC 아이템에서 사용된 프롬프트 키들을 추출 (시스템 프롬프트 제외)
    const getPromptListFromToc = (): { key: string; name: string; description: string }[] => {
        const promptKeys = tocItems
            .map(item => item.promptId)
            .filter(id => id && id !== SYSTEM_PROMPT_KEY);
        
        return promptKeys.map(key => {
            const setting = settings.find(s => s.key === key);
            const tocItem = tocItems.find(t => t.promptId === key);
            return {
                key,
                name: tocItem?.title || key.replace('prompt_', ''),
                description: setting?.description || ''
            };
        });
    };

    const DEFAULT_OUTPUT_FORMAT_PROMPT = `[출력 형식 - 매우 중요!]
반드시 아래의 **JSON 배열([]) 형식만** 출력하세요. 마크다운, 코드블록, 부가 설명은 절대 포함하지 마세요.
하나의 큰 주제를 2~3개의 소주제로 나누어 깊이 있게 분석해주세요.

[
  {
    "chapter_number": "{{CHAPTER_NUM}}-1",
    "sub_chapter_title": "첫 번째 소주제 제목",
    "section_title": "{{CHAPTER_TITLE}}",
    "content": "분석 내용..."
  },
  {
    "chapter_number": "{{CHAPTER_NUM}}-2",
    "sub_chapter_title": "두 번째 소주제 제목",
    "section_title": "{{CHAPTER_TITLE}}",
    "content": "분석 내용..."
  }
]

주의사항:
- 반드시 배열([])로 감싸야 합니다.
- 2개 이상의 소주제로 나누어 작성하세요.
- 줄바꿈은 \\n을 사용하세요.`;

    const handleSelect = (key: string, tocIndex: number | null = null) => {
        const setting = settings.find(s => s.key === key);
        
        if (key === OUTPUT_FORMAT_PROMPT_KEY && !setting) {
            setSelectedKey(key);
            setSelectedTocIndex(null);
            setEditedValue(DEFAULT_OUTPUT_FORMAT_PROMPT);
            setMessage(null);
            return;
        }
        
        if (setting) {
            setSelectedKey(key);
            setSelectedTocIndex(tocIndex);
            setEditedValue(typeof setting.value === 'string' 
                ? setting.value 
                : JSON.stringify(setting.value, null, 2));
            setMessage(null);
        }
    };

    const handleSavePrompt = async () => {
        if (!selectedKey) return;
        setSaving(selectedKey);
        setMessage(null);
        
        try {
            let valueToSave: any = editedValue;
            try { valueToSave = JSON.parse(editedValue); } catch {}

            if (selectedKey === SYSTEM_PROMPT_KEY || selectedKey === OUTPUT_FORMAT_PROMPT_KEY) {
                await updatePrompt(selectedKey, valueToSave);
                return;
            }

            if (selectedTocIndex !== null) {
                const usageCount = tocItems.filter(item => item.promptId === selectedKey).length;
                if (usageCount > 1) {
                    await forkAndSave(valueToSave);
                } else {
                    await updatePrompt(selectedKey, valueToSave);
                }
            } else {
                await updatePrompt(selectedKey, valueToSave);
            }
        } catch (error: any) {
            console.error(error);
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(null);
        }
    };

    const updatePrompt = async (key: string, value: any) => {
        const res = await fetch('/api/admin/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, value })
        });
        const data = await res.json();
        if (data.success) {
            setMessage({ type: 'success', text: '프롬프트가 저장되었습니다!' });
            setSettings(prev => prev.map(s => s.key === key ? { ...s, value } : s));
        } else {
            throw new Error(data.error);
        }
    };

    const forkAndSave = async (value: any) => {
        if (selectedTocIndex === null) return;
        const currentSetting = settings.find(s => s.key === selectedKey);
        const newKey = `prompt_section_${Date.now()}`;
        
        const createRes = await fetch('/api/admin/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                key: newKey, 
                value, 
                description: currentSetting?.description || '사용자 정의 섹션 프롬프트',
                category: 'prompt' 
            })
        });
        const createData = await createRes.json();
        if (!createData.success) throw new Error(createData.error);

        const newTocItems = [...tocItems];
        newTocItems[selectedTocIndex] = { ...newTocItems[selectedTocIndex], promptId: newKey };

        const tocRes = await fetch('/api/admin/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: 'report_toc_config', value: JSON.stringify(newTocItems) })
        });
        const tocData = await tocRes.json();
        if (!tocData.success) throw new Error(tocData.error);

        setMessage({ type: 'success', text: '분리 저장 완료!' });
        await fetchData();
        setSelectedKey(newKey);
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(editedValue);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleModeChange = async (newMode: 'single' | 'multiple') => {
        setSavingMode(true);
        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: 'prompt_request_mode', value: newMode })
            });
            const data = await res.json();
            if (data.success) {
                setRequestMode(newMode);
                setMessage({ type: 'success', text: `모드 변경 완료` });
            } else {
                throw new Error(data.error);
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSavingMode(false);
        }
    };

    const selectedSetting = settings.find(s => s.key === selectedKey);
    const effectiveSelectedSetting = selectedSetting || 
        (selectedKey === OUTPUT_FORMAT_PROMPT_KEY ? { key: OUTPUT_FORMAT_PROMPT_KEY, value: DEFAULT_OUTPUT_FORMAT_PROMPT } : null);
    
    const isModified = effectiveSelectedSetting && 
        editedValue !== (typeof effectiveSelectedSetting.value === 'string' 
            ? effectiveSelectedSetting.value 
            : JSON.stringify(effectiveSelectedSetting.value, null, 2));

    const systemPromptSetting = settings.find(s => s.key === SYSTEM_PROMPT_KEY);
    const tocPromptList = getPromptListFromToc();

    const getSelectedPromptLabel = () => {
        if (selectedKey === SYSTEM_PROMPT_KEY) return SYSTEM_PROMPT_LABEL;
        if (selectedKey === OUTPUT_FORMAT_PROMPT_KEY) return OUTPUT_FORMAT_PROMPT_LABEL;
        const tocPrompt = tocPromptList.find(p => p.key === selectedKey);
        if (tocPrompt) return { name: tocPrompt.name, description: tocPrompt.description };
        return { name: selectedKey || '', description: '' };
    };

    return (
        <div className="flex flex-col h-[calc(100vh-6rem)] gap-4 pb-4">
            {/* Version Control Header */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-gray-700 font-bold">
                        <History size={20} className="text-amber-500" />
                        <span>프롬프트 버전 관리</span>
                    </div>
                    
                    <div className="h-6 w-px bg-gray-200" />

                    <div className="relative group">
                        <button className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm text-gray-700 transition-colors">
                            <span>버전 선택 / 복원</span>
                            <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">{versions.length}</span>
                        </button>
                        
                        {/* Dropdown */}
                        <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50 hidden group-hover:block animate-in fade-in slide-in-from-top-2">
                            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 text-xs font-semibold text-gray-500">
                                저장된 버전 목록 (최신순)
                            </div>
                            <div className="max-h-64 overflow-y-auto">
                                {versions.map(v => (
                                    <div key={v.id} className="p-3 border-b border-gray-100 hover:bg-gray-50 flex items-start justify-between group/item">
                                        <div className="flex-1 min-w-0 mr-3">
                                            <div className="font-semibold text-gray-800 text-sm truncate">{v.name}</div>
                                            <div className="text-xs text-gray-500 truncate">{v.description || '설명 없음'}</div>
                                            <div className="text-[10px] text-gray-400 mt-1">{new Date(v.created_at).toLocaleString()}</div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-100 lg:opacity-0 group-hover/item:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => handleRestoreVersion(v.id)}
                                                className="p-1.5 text-blue-600 hover:bg-blue-100 rounded"
                                                title="이 버전으로 복원"
                                            >
                                                <RotateCcw size={14} />
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteVersion(v.id, e)}
                                                className="p-1.5 text-red-600 hover:bg-red-100 rounded"
                                                title="버전 삭제"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {versions.length === 0 && (
                                    <div className="p-4 text-center text-sm text-gray-400">저장된 버전이 없습니다.</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    onClick={() => setShowVersionModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 shadow-sm transition-all"
                >
                    <Save size={16} />
                    현재 설정 새 버전으로 저장
                </button>
            </div>

            {/* Save Version Modal */}
            {showVersionModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] backdrop-blur-sm">
                    <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl p-6 transform transition-all scale-100">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">현재 프롬프트 구성 저장</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">버전 이름</label>
                                <input 
                                    type="text" 
                                    value={newVersionName}
                                    onChange={e => setNewVersionName(e.target.value)}
                                    placeholder="예: v1.0, 테스트 버전 A"
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                                    autoFocus
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">설명 (선택)</label>
                                <textarea 
                                    value={newVersionDesc}
                                    onChange={e => setNewVersionDesc(e.target.value)}
                                    placeholder="변경 사항이나 특징을 메모하세요."
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg h-24 resize-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none"
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button 
                                onClick={() => setShowVersionModal(false)}
                                className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                취소
                            </button>
                            <button 
                                onClick={handleCreateVersion}
                                className="flex-1 py-2.5 bg-amber-500 text-white font-bold rounded-xl hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/30"
                            >
                                저장하기
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content (Split View) */}
            <div className="flex-1 flex gap-6 min-h-0">
                {/* Left: Prompt List */}
                <div 
                    className="w-64 flex-shrink-0 bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm flex flex-col"
                >
                    <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                        <h3 className="font-bold text-gray-900">프롬프트 목록</h3>
                        <button onClick={fetchData} className="p-2 rounded-lg text-gray-500 hover:bg-gray-200 transition-all">
                            <RefreshCw size={16} />
                        </button>
                    </div>
                    
                    {/* Request Mode */}
                    <div className="p-3 border-b border-gray-200 bg-amber-50">
                        <label className="block text-xs font-medium text-amber-800 mb-2">API 요청 모드</label>
                        <div className="flex gap-1">
                            <button
                                onClick={() => handleModeChange('single')}
                                disabled={savingMode}
                                className={`flex-1 px-3 py-2 text-xs rounded-lg transition-all font-medium ${requestMode === 'single' ? 'bg-amber-500 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'} ${savingMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                단일 (1회)
                            </button>
                            <button
                                onClick={() => handleModeChange('multiple')}
                                disabled={savingMode}
                                className={`flex-1 px-3 py-2 text-xs rounded-lg transition-all font-medium ${requestMode === 'multiple' ? 'bg-amber-500 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'} ${savingMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                복수 (목차별)
                            </button>
                        </div>
                    </div>

                    <div className="p-2 space-y-1 overflow-y-auto flex-1">
                        {loading ? (
                            <div className="flex items-center justify-center p-8">
                                <div className="animate-spin rounded-full h-6 w-6 border-2 border-amber-500 border-t-transparent" />
                            </div>
                        ) : (
                            <>
                                {systemPromptSetting && (
                                    <>
                                        <button
                                            onClick={() => handleSelect(SYSTEM_PROMPT_KEY)}
                                            className={`w-full text-left px-3 py-2.5 rounded-lg transition-all ${selectedKey === SYSTEM_PROMPT_KEY ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'text-gray-600 hover:bg-gray-100'}`}
                                        >
                                            <div className="font-medium flex items-center gap-2">
                                                <span className="text-amber-500">★</span>
                                                {SYSTEM_PROMPT_LABEL.name}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-0.5 truncate">{SYSTEM_PROMPT_LABEL.description}</div>
                                        </button>
                                        <div className="my-2 border-t border-gray-200 mx-2"></div>
                                        <div className="px-2 py-1 text-xs text-gray-500 font-medium bg-gray-50 rounded mb-1">목차별 프롬프트</div>
                                    </>
                                )}
                                
                                {tocPromptList.map((prompt, index) => (
                                    <button
                                        key={`${index}-${prompt.key}`}
                                        onClick={() => handleSelect(prompt.key, index)}
                                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-all ${selectedKey === prompt.key ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'text-gray-600 hover:bg-gray-100'}`}
                                    >
                                        <div className="font-medium flex items-center gap-2">
                                            <span className="text-gray-400 text-xs w-5 font-mono">{(index + 1).toString().padStart(2, '0')}</span>
                                            {prompt.name}
                                        </div>
                                        <div className="text-xs text-gray-500 mt-0.5 truncate pl-7">{prompt.description}</div>
                                    </button>
                                ))}

                                <div className="my-2 border-t border-gray-200 mx-2"></div>
                                <div className="px-2 py-1 text-xs text-gray-500 font-medium bg-blue-50 rounded mb-1">공통 출력 형식</div>
                                <button
                                    onClick={() => handleSelect(OUTPUT_FORMAT_PROMPT_KEY)}
                                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-all ${selectedKey === OUTPUT_FORMAT_PROMPT_KEY ? 'bg-blue-50 text-blue-900 border border-blue-200' : 'text-gray-600 hover:bg-gray-100'}`}
                                >
                                    <div className="font-medium flex items-center gap-2">
                                        <span className="text-blue-500">⚙</span>
                                        {OUTPUT_FORMAT_PROMPT_LABEL.name}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-0.5 truncate">{OUTPUT_FORMAT_PROMPT_LABEL.description}</div>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Right: Editor */}
                <div className="flex-1 flex flex-col bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm min-w-0">
                    {effectiveSelectedSetting ? (
                        <>
                            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                                <div>
                                    <h3 className="font-bold text-gray-900 flex items-center gap-2">
                                        {selectedKey === SYSTEM_PROMPT_KEY && <span className="text-amber-500">★</span>}
                                        {getSelectedPromptLabel().name}
                                    </h3>
                                    <p className="text-sm text-gray-500">{getSelectedPromptLabel().description}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all shadow-sm">
                                        {copied ? <Check size={16} /> : <Copy size={16} />}
                                        {copied ? '복사됨' : '복사'}
                                    </button>
                                    <button
                                        onClick={handleSavePrompt}
                                        disabled={saving !== null || !isModified}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all shadow-sm ${isModified ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                                    >
                                        <Save size={16} />
                                        {saving ? '저장 중...' : '저장'}
                                    </button>
                                </div>
                            </div>

                            {message && (
                                <div className={`mx-4 mt-4 p-3 rounded-lg flex items-center gap-3 text-sm ${message.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                                    <AlertCircle size={16} />
                                    {message.text}
                                </div>
                            )}

                            <div className="flex-1 p-4 bg-gray-50/50">
                                <textarea
                                    value={editedValue}
                                    onChange={(e) => setEditedValue(e.target.value)}
                                    className="w-full h-full bg-white border border-gray-200 rounded-lg p-4 text-gray-900 font-mono text-sm resize-none focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 shadow-sm transition-all"
                                    spellCheck={false}
                                    placeholder="프롬프트 내용을 입력하세요..."
                                />
                            </div>

                            <div className="px-4 pb-4 bg-gray-50/50">
                                <div className="bg-white border border-gray-200 rounded-lg p-3 text-xs text-gray-500 shadow-sm">
                                    <strong className="text-gray-700">사용 가능한 변수:</strong>{' '}
                                    <code className="text-amber-600 bg-amber-50 px-1 rounded">{'${name}'}</code>, 
                                    <code className="text-amber-600 bg-amber-50 px-1 rounded ml-2">{'${pillars}'}</code>, 
                                    <code className="text-amber-600 bg-amber-50 px-1 rounded ml-2">{'${ten_gods}'}</code>, 
                                    <code className="text-amber-600 bg-amber-50 px-1 rounded ml-2">{'${gender}'}</code>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-gray-400 bg-gray-50">
                            좌측에서 프롬프트를 선택하세요
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

'use client';

import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, AlertCircle, Check, FileJson } from 'lucide-react';

interface Setting {
    id: string;
    key: string;
    value: any;
    description: string;
    category: string;
}

// 예시 JSON 데이터
const EXAMPLE_JSON_FULL = {
    core_engine: {
        gyeok: { key: "식신", type: "식신격", meaning: "타고난 재능과 연구심을 바탕으로 한 전문가형", traits: ["창의력", "연구"] },
        yong_shin: { logic_type: "억부용신", primary: "목", secondary: "화", worst: "수", explanation: "일간이 약하여 목 기운이 필요합니다." },
        jo_hu: { season: "신월(가을)", temperature: "평이함", advice: "특별한 조후 문제가 없습니다." }
    },
    pillars: {
        year: { gan_ji: "을축", age_range: "초년 (0~19세)", meaning: "조상, 뿌리, 초년의 환경", twelve_luck: "양", jijanggan: { bongi: "기", junggi: "신", yeogi: "계" } }
    }
};

const EXAMPLE_JSON_DATA_ONLY = {
    core_engine: {
        gyeok: { key: "식신", type: "식신격", meaning: "", traits: [] },
        yong_shin: { logic_type: "억부용신", primary: "목", secondary: "화", worst: "수", explanation: "" },
        jo_hu: { season: "신월(가을)", temperature: "평이함", advice: "" }
    },
    pillars: {
        year: { gan_ji: "을축", twelve_luck: "양", jijanggan: { bongi: "기", junggi: "신", yeogi: "계" } }
    }
};

export default function ManseManagement() {
    const [settings, setSettings] = useState<Setting[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('output');
    const [editedValues, setEditedValues] = useState<Record<string, any>>({});
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [outputMode, setOutputMode] = useState<'full' | 'data_only'>('full');

    const tabs = [
        { id: 'output', label: '출력 모드', keys: [] },
        { id: 'stems', label: '천간/지지', keys: ['heavenly_stems', 'earthly_branches'] },
        { id: 'info', label: '오행 정보', keys: ['stem_info', 'branch_info'] },
        { id: 'jijanggan', label: '지장간', keys: ['jijanggan_table'] },
        { id: 'jeol', label: '절입일 (미사용)', keys: ['jeol_days'], deprecated: true },
    ];

    useEffect(() => {
        fetchSettings();
        fetchOutputMode();
    }, []);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/settings?category=manse');
            const data = await res.json();
            if (data.success) {
                setSettings(data.data);
                const initial: Record<string, any> = {};
                data.data.forEach((s: Setting) => {
                    initial[s.key] = s.value;
                });
                setEditedValues(initial);
            }
        } catch (error) {
            console.error('Failed to fetch settings:', error);
            setMessage({ type: 'error', text: '설정을 불러오는데 실패했습니다.' });
        } finally {
            setLoading(false);
        }
    };

    const fetchOutputMode = async () => {
        try {
            const res = await fetch('/api/admin/settings?key=manse_output_mode');
            const data = await res.json();
            if (data.success && data.data) {
                setOutputMode(data.data.value || 'full');
            }
        } catch (error) {
            console.error('Failed to fetch output mode:', error);
        }
    };

    const handleSaveOutputMode = async (mode: 'full' | 'data_only') => {
        setSaving(true);
        setMessage(null);
        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    key: 'manse_output_mode', 
                    value: mode,
                    category: 'manse',
                    description: '만세력 출력 모드 (full: 해석 포함, data_only: 순수 데이터)'
                })
            });
            const data = await res.json();
            if (data.success) {
                setOutputMode(mode);
                setMessage({ type: 'success', text: `출력 모드가 "${mode === 'full' ? 'Full (해석 포함)' : 'Data-only (순수 데이터)'}"로 변경되었습니다.` });
            } else {
                setMessage({ type: 'error', text: data.error });
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async (key: string) => {
        setSaving(true);
        setMessage(null);
        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key, value: editedValues[key] })
            });
            const data = await res.json();
            if (data.success) {
                setMessage({ type: 'success', text: `"${key}" 저장 완료!` });
                setSettings(prev => prev.map(s => 
                    s.key === key ? { ...s, value: editedValues[key] } : s
                ));
            } else {
                setMessage({ type: 'error', text: data.error });
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    const renderOutputModeTab = () => (
        <div className="space-y-6">
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <FileJson size={20} className="text-amber-400" />
                    만세력 출력 모드 선택
                </h3>
                <p className="text-gray-400 text-sm mb-6">
                    만세력 데이터를 API로 전달할 때 해석 필드 포함 여부를 선택합니다.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {/* Full Mode */}
                    <button
                        onClick={() => handleSaveOutputMode('full')}
                        disabled={saving}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                            outputMode === 'full'
                                ? 'border-amber-500 bg-amber-500/10'
                                : 'border-gray-700 hover:border-gray-600'
                        }`}
                    >
                        <div className="flex items-center gap-2 mb-2">
                            {outputMode === 'full' && <Check size={18} className="text-amber-400" />}
                            <h4 className="font-bold text-white">Full 모드</h4>
                        </div>
                        <p className="text-sm text-gray-400">
                            해석 포함 (meaning, traits, explanation, advice, recommendations)
                        </p>
                    </button>

                    {/* Data-only Mode */}
                    <button
                        onClick={() => handleSaveOutputMode('data_only')}
                        disabled={saving}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                            outputMode === 'data_only'
                                ? 'border-amber-500 bg-amber-500/10'
                                : 'border-gray-700 hover:border-gray-600'
                        }`}
                    >
                        <div className="flex items-center gap-2 mb-2">
                            {outputMode === 'data_only' && <Check size={18} className="text-amber-400" />}
                            <h4 className="font-bold text-white">Data-only 모드</h4>
                        </div>
                        <p className="text-sm text-gray-400">
                            순수 데이터만 (해석 필드 제거)
                        </p>
                    </button>
                </div>

                {/* JSON Preview */}
                <div className="mt-6">
                    <h4 className="text-sm font-bold text-gray-400 mb-2">예시 JSON 출력</h4>
                    <pre className="bg-gray-950 border border-gray-800 rounded-lg p-4 overflow-x-auto text-xs text-gray-300">
                        {JSON.stringify(outputMode === 'full' ? EXAMPLE_JSON_FULL : EXAMPLE_JSON_DATA_ONLY, null, 2)}
                    </pre>
                </div>
            </div>
        </div>
    );

    const renderEditor = (setting: Setting) => {
        const value = editedValues[setting.key];
        const isModified = JSON.stringify(value) !== JSON.stringify(setting.value);

        if (Array.isArray(value)) {
            return (
                <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        {value.map((item: string, idx: number) => (
                            <div key={idx} className="flex items-center gap-1">
                                <input
                                    type="text"
                                    value={item}
                                    onChange={(e) => {
                                        const newArr = [...value];
                                        newArr[idx] = e.target.value;
                                        setEditedValues({ ...editedValues, [setting.key]: newArr });
                                    }}
                                    className="w-12 px-2 py-1 text-center bg-gray-800 border border-gray-700 rounded text-white"
                                />
                                <span className="text-gray-500 text-sm">{idx + 1}</span>
                            </div>
                        ))}
                    </div>
                    <button
                        onClick={() => handleSave(setting.key)}
                        disabled={saving || !isModified}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                            isModified 
                                ? 'bg-amber-500 text-black hover:bg-amber-400' 
                                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                        }`}
                    >
                        <Save size={16} />
                        저장
                    </button>
                </div>
            );
        }

        if (typeof value === 'object' && value !== null) {
            return (
                <div className="space-y-3">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-700">
                                    <th className="text-left py-2 px-3 text-gray-400">키</th>
                                    {Object.keys(Object.values(value)[0] || {}).map(prop => (
                                        <th key={prop} className="text-left py-2 px-3 text-gray-400">{prop}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(value).map(([key, props]: [string, any]) => (
                                    <tr key={key} className="border-b border-gray-800">
                                        <td className="py-2 px-3 font-bold text-amber-400">{key}</td>
                                        {Object.entries(props).map(([prop, val]: [string, any]) => (
                                            <td key={prop} className="py-2 px-3">
                                                <input
                                                    type="text"
                                                    value={val || ''}
                                                    onChange={(e) => {
                                                        const newValue = { ...value };
                                                        newValue[key] = { ...newValue[key], [prop]: e.target.value || null };
                                                        setEditedValues({ ...editedValues, [setting.key]: newValue });
                                                    }}
                                                    className="w-full px-2 py-1 bg-gray-800 border border-gray-700 rounded text-white"
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <button
                        onClick={() => handleSave(setting.key)}
                        disabled={saving || !isModified}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                            isModified 
                                ? 'bg-amber-500 text-black hover:bg-amber-400' 
                                : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                        }`}
                    >
                        <Save size={16} />
                        저장
                    </button>
                </div>
            );
        }

        return <p className="text-gray-500">지원하지 않는 형식</p>;
    };

    const currentTab = tabs.find(t => t.id === activeTab);
    const currentSettings = settings.filter(s => currentTab?.keys.includes(s.key));

    return (
        <div className="space-y-6">
            {/* Message */}
            {message && (
                <div className={`p-4 rounded-lg flex items-center gap-3 ${
                    message.type === 'success' 
                        ? 'bg-green-500/20 border border-green-500/50 text-green-400' 
                        : 'bg-red-500/20 border border-red-500/50 text-red-400'
                }`}>
                    <AlertCircle size={20} />
                    {message.text}
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-800 pb-2">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                            activeTab === tab.id
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'text-gray-400 hover:bg-gray-800'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
                <button
                    onClick={fetchSettings}
                    className="ml-auto px-3 py-2 rounded-lg text-gray-400 hover:bg-gray-800 transition-all"
                >
                    <RefreshCw size={18} />
                </button>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex items-center justify-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent" />
                </div>
            ) : activeTab === 'output' ? (
                renderOutputModeTab()
            ) : (
                <div className="space-y-6">
                    {/* Deprecation Notice for jeol_days */}
                    {activeTab === 'jeol' && (
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
                            <AlertCircle className="text-yellow-400 flex-shrink-0 mt-0.5" size={20} />
                            <div>
                                <h4 className="font-bold text-yellow-400">이 데이터는 더 이상 사용되지 않습니다</h4>
                                <p className="text-sm text-yellow-400/80 mt-1">
                                    절입일 계산이 <code className="bg-yellow-900/30 px-1 rounded">solarTermsAstro.ts</code> 모듈로 
                                    대체되었습니다.
                                </p>
                            </div>
                        </div>
                    )}
                    {currentSettings.map(setting => (
                        <div key={setting.key} className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-white">{setting.key}</h3>
                                <p className="text-sm text-gray-500">{setting.description}</p>
                            </div>
                            {renderEditor(setting)}
                        </div>
                    ))}
                    {currentSettings.length === 0 && (
                        <p className="text-center text-gray-500 py-10">
                            이 카테고리에 설정이 없습니다. DB 마이그레이션을 실행해주세요.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}


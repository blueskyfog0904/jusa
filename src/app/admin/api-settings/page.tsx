'use client';

import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, AlertCircle, Zap, Star, DollarSign, TestTube } from 'lucide-react';

interface ModelConfig {
    id: string;
    name: string;
    speed: 'fastest' | 'fast' | 'medium' | 'slow';
    quality: 'medium' | 'high' | 'highest';
    costTier: 'lowest' | 'low' | 'medium' | 'high' | 'highest';
}

interface ProviderConfig {
    name: string;
    envKey: string;
    models: ModelConfig[];
}

interface ModelsConfig {
    gemini?: ProviderConfig;
    openai?: ProviderConfig;
    anthropic?: ProviderConfig;
}

export default function APISettingsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    
    const [provider, setProvider] = useState<string>('gemini');
    const [model, setModel] = useState<string>('gemini-2.0-flash');
    const [temperature, setTemperature] = useState<number>(0.7);
    const [maxTokens, setMaxTokens] = useState<number>(4096);
    const [modelsConfig, setModelsConfig] = useState<ModelsConfig>({});

    const [editingModelId, setEditingModelId] = useState<string | null>(null);
    const [tempModelData, setTempModelData] = useState<Partial<ModelConfig>>({});

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            // Fetch all AI settings
            const res = await fetch('/api/admin/settings?category=ai');
            const data = await res.json();
            
            if (data.success && data.data) {
                data.data.forEach((setting: any) => {
                    switch (setting.key) {
                        case 'ai_provider':
                            setProvider(typeof setting.value === 'string' ? setting.value : 'gemini');
                            break;
                        case 'ai_model':
                            setModel(typeof setting.value === 'string' ? setting.value : 'gemini-2.0-flash');
                            break;
                        case 'ai_temperature':
                            setTemperature(Number(setting.value) || 0.7);
                            break;
                        case 'ai_max_tokens':
                            setMaxTokens(Number(setting.value) || 4096);
                            break;
                        case 'ai_models_config':
                            setModelsConfig(setting.value || {});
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

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        
        try {
            // Save all settings
            const settings = [
                { key: 'ai_provider', value: provider },
                { key: 'ai_model', value: model },
                { key: 'ai_temperature', value: temperature },
                { key: 'ai_max_tokens', value: maxTokens },
                { key: 'ai_models_config', value: modelsConfig }
            ];
            
            for (const setting of settings) {
                await fetch('/api/admin/settings', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(setting)
                });
            }
            
            setMessage({ type: 'success', text: 'AI 설정이 저장되었습니다!' });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setSaving(false);
        }
    };

    // Model Management Handlers
    const handleAddModel = () => {
        setEditingModelId('new');
        setTempModelData({
            id: '',
            name: '',
            speed: 'fast',
            quality: 'medium',
            costTier: 'low'
        });
    };

    const handleEditModel = (model: ModelConfig) => {
        setEditingModelId(model.id);
        setTempModelData({ ...model });
    };

    const handleDeleteModel = (modelId: string) => {
        if (!confirm('정말 이 모델을 삭제하시겠습니까?')) return;

        const updatedConfig = { ...modelsConfig };
        const providerConfig = updatedConfig[provider as keyof ModelsConfig];
        
        if (providerConfig && providerConfig.models) {
            providerConfig.models = providerConfig.models.filter(m => m.id !== modelId);
            setModelsConfig(updatedConfig);
        }
    };

    const handleSaveModel = () => {
        if (!tempModelData.id || !tempModelData.name) {
            alert('모델 ID와 이름은 필수입니다.');
            return;
        }

        const updatedConfig = { ...modelsConfig };
        let providerConfig = updatedConfig[provider as keyof ModelsConfig];

        // Create provider config if not exists
        if (!providerConfig) {
            providerConfig = {
                name: provider === 'gemini' ? 'Google Gemini' : 
                      provider === 'openai' ? 'OpenAI' : 
                      provider === 'anthropic' ? 'Anthropic' : provider,
                envKey: '',
                models: []
            };
            updatedConfig[provider as keyof ModelsConfig] = providerConfig;
        }

        if (editingModelId === 'new') {
            // Add new model
            providerConfig.models.push(tempModelData as ModelConfig);
        } else {
            // Update existing model
            const index = providerConfig.models.findIndex(m => m.id === editingModelId);
            if (index !== -1) {
                providerConfig.models[index] = tempModelData as ModelConfig;
            }
        }

        setModelsConfig(updatedConfig);
        setEditingModelId(null);
        setTempModelData({});
    };

    const handleTest = async () => {
        setTesting(true);
        setMessage(null);
        
        try {
            const res = await fetch('/api/admin/ai-test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider, model })
            });
            
            const data = await res.json();
            if (data.success) {
                setMessage({ type: 'success', text: `연결 테스트 성공! 응답: "${data.response?.substring(0, 50)}..."` });
            } else {
                setMessage({ type: 'error', text: `테스트 실패: ${data.error}` });
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: `테스트 실패: ${error.message}` });
        } finally {
            setTesting(false);
        }
    };

    const currentProviderConfig = modelsConfig[provider as keyof ModelsConfig];
    const availableModels = currentProviderConfig?.models || [];
    const currentModel = availableModels.find(m => m.id === model);

    const getSpeedStars = (speed: string) => {
        const map: Record<string, number> = { fastest: 4, fast: 3, medium: 2, slow: 1 };
        return map[speed] || 0;
    };

    const getQualityStars = (quality: string) => {
        const map: Record<string, number> = { highest: 4, high: 3, medium: 2 };
        return map[quality] || 0;
    };

    const getCostLevel = (cost: string) => {
        const map: Record<string, number> = { lowest: 1, low: 2, medium: 3, high: 4, highest: 5 };
        return map[cost] || 0;
    };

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

            {loading ? (
                <div className="flex items-center justify-center h-40">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent" />
                </div>
            ) : (
                <>
                    {/* Provider Selection */}
                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                        <h3 className="text-lg font-bold text-white mb-4">AI 제공자 선택</h3>
                        <div className="grid grid-cols-3 gap-4">
                            {Object.entries(modelsConfig).map(([key, config]) => (
                                <button
                                    key={key}
                                    onClick={() => {
                                        setProvider(key);
                                        // Set first model of new provider
                                        if (config?.models?.[0]) {
                                            setModel(config.models[0].id);
                                        }
                                    }}
                                    className={`p-4 rounded-xl border-2 transition-all ${
                                        provider === key
                                            ? 'border-amber-500 bg-amber-500/10'
                                            : 'border-gray-700 hover:border-gray-600'
                                    }`}
                                >
                                    <div className={`text-lg font-bold ${provider === key ? 'text-amber-400' : 'text-white'}`}>
                                        {config?.name || key}
                                    </div>
                                    <div className="text-sm text-gray-500 mt-1">
                                        {config?.models?.length || 0}개 모델
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Model Selection */}
                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                        <h3 className="text-lg font-bold text-white mb-4">모델 선택</h3>
                        <select
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                        >
                            {availableModels.map((m) => (
                                <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
                            ))}
                        </select>

                        {/* Model Info */}
                        {currentModel && (
                            <div className="mt-4 grid grid-cols-3 gap-4">
                                <div className="bg-gray-800 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                                        <Zap size={16} /> 속도
                                    </div>
                                    <div className="flex gap-1">
                                        {[...Array(4)].map((_, i) => (
                                            <span key={i} className={i < getSpeedStars(currentModel.speed) ? 'text-amber-400' : 'text-gray-600'}>⚡</span>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                                        <Star size={16} /> 품질
                                    </div>
                                    <div className="flex gap-1">
                                        {[...Array(4)].map((_, i) => (
                                            <span key={i} className={i < getQualityStars(currentModel.quality) ? 'text-amber-400' : 'text-gray-600'}>⭐</span>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-gray-800 p-4 rounded-lg">
                                    <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                                        <DollarSign size={16} /> 비용
                                    </div>
                                    <div className="flex gap-1">
                                        {[...Array(5)].map((_, i) => (
                                            <span key={i} className={i < getCostLevel(currentModel.costTier) ? 'text-amber-400' : 'text-gray-600'}>💰</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Model Management Table */}
                        <div className="mt-6 border-t border-gray-800 pt-6">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="text-white font-bold">모델 목록 관리</h4>
                                <button 
                                    onClick={handleAddModel}
                                    className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-sm rounded text-white transition-colors"
                                >
                                    + 모델 추가
                                </button>
                            </div>
                            
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="text-gray-400 text-sm border-b border-gray-800">
                                            <th className="py-2 px-2">ID</th>
                                            <th className="py-2 px-2">이름</th>
                                            <th className="py-2 px-2">속도</th>
                                            <th className="py-2 px-2">품질</th>
                                            <th className="py-2 px-2">비용</th>
                                            <th className="py-2 px-2">관리</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {editingModelId === 'new' && (
                                            <tr className="bg-gray-800/50">
                                                <td className="p-2">
                                                    <input 
                                                        className="w-full bg-gray-700 rounded px-2 py-1 text-white"
                                                        placeholder="model-id"
                                                        value={tempModelData.id || ''}
                                                        onChange={e => setTempModelData({...tempModelData, id: e.target.value})}
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <input 
                                                        className="w-full bg-gray-700 rounded px-2 py-1 text-white"
                                                        placeholder="Display Name"
                                                        value={tempModelData.name || ''}
                                                        onChange={e => setTempModelData({...tempModelData, name: e.target.value})}
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <select 
                                                        className="bg-gray-700 rounded px-2 py-1 text-white"
                                                        value={tempModelData.speed || 'fast'}
                                                        onChange={e => setTempModelData({...tempModelData, speed: e.target.value as any})}
                                                    >
                                                        <option value="slow">Slow</option>
                                                        <option value="medium">Medium</option>
                                                        <option value="fast">Fast</option>
                                                        <option value="fastest">Fastest</option>
                                                    </select>
                                                </td>
                                                <td className="p-2">
                                                    <select 
                                                        className="bg-gray-700 rounded px-2 py-1 text-white"
                                                        value={tempModelData.quality || 'medium'}
                                                        onChange={e => setTempModelData({...tempModelData, quality: e.target.value as any})}
                                                    >
                                                        <option value="medium">Medium</option>
                                                        <option value="high">High</option>
                                                        <option value="highest">Highest</option>
                                                    </select>
                                                </td>
                                                <td className="p-2">
                                                    <select 
                                                        className="bg-gray-700 rounded px-2 py-1 text-white"
                                                        value={tempModelData.costTier || 'medium'}
                                                        onChange={e => setTempModelData({...tempModelData, costTier: e.target.value as any})}
                                                    >
                                                        <option value="lowest">Lowest</option>
                                                        <option value="low">Low</option>
                                                        <option value="medium">Medium</option>
                                                        <option value="high">High</option>
                                                        <option value="highest">Highest</option>
                                                    </select>
                                                </td>
                                                <td className="p-2">
                                                    <div className="flex gap-2">
                                                        <button onClick={handleSaveModel} className="text-green-400 hover:text-green-300">저장</button>
                                                        <button onClick={() => { setEditingModelId(null); setTempModelData({}); }} className="text-gray-400 hover:text-gray-300">취소</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        {availableModels.map(m => (
                                            editingModelId === m.id ? (
                                                <tr key={m.id} className="bg-gray-800/50">
                                                    <td className="p-2 text-gray-400">{m.id}</td>
                                                    <td className="p-2">
                                                        <input 
                                                            className="w-full bg-gray-700 rounded px-2 py-1 text-white"
                                                            value={tempModelData.name || ''}
                                                            onChange={e => setTempModelData({...tempModelData, name: e.target.value})}
                                                        />
                                                    </td>
                                                    <td className="p-2">
                                                        <select 
                                                            className="bg-gray-700 rounded px-2 py-1 text-white"
                                                            value={tempModelData.speed || 'fast'}
                                                            onChange={e => setTempModelData({...tempModelData, speed: e.target.value as any})}
                                                        >
                                                            <option value="slow">Slow</option>
                                                            <option value="medium">Medium</option>
                                                            <option value="fast">Fast</option>
                                                            <option value="fastest">Fastest</option>
                                                        </select>
                                                    </td>
                                                    <td className="p-2">
                                                        <select 
                                                            className="bg-gray-700 rounded px-2 py-1 text-white"
                                                            value={tempModelData.quality || 'medium'}
                                                            onChange={e => setTempModelData({...tempModelData, quality: e.target.value as any})}
                                                        >
                                                            <option value="medium">Medium</option>
                                                            <option value="high">High</option>
                                                            <option value="highest">Highest</option>
                                                        </select>
                                                    </td>
                                                    <td className="p-2">
                                                        <select 
                                                            className="bg-gray-700 rounded px-2 py-1 text-white"
                                                            value={tempModelData.costTier || 'medium'}
                                                            onChange={e => setTempModelData({...tempModelData, costTier: e.target.value as any})}
                                                        >
                                                            <option value="lowest">Lowest</option>
                                                            <option value="low">Low</option>
                                                            <option value="medium">Medium</option>
                                                            <option value="high">High</option>
                                                            <option value="highest">Highest</option>
                                                        </select>
                                                    </td>
                                                    <td className="p-2">
                                                        <div className="flex gap-2">
                                                            <button onClick={handleSaveModel} className="text-green-400 hover:text-green-300">저장</button>
                                                            <button onClick={() => { setEditingModelId(null); setTempModelData({}); }} className="text-gray-400 hover:text-gray-300">취소</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : (
                                                <tr key={m.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                                                    <td className="p-2 text-gray-300">{m.id}</td>
                                                    <td className="p-2 text-white">{m.name}</td>
                                                    <td className="p-2 text-gray-400">{m.speed}</td>
                                                    <td className="p-2 text-gray-400">{m.quality}</td>
                                                    <td className="p-2 text-gray-400">{m.costTier}</td>
                                                    <td className="p-2">
                                                        <div className="flex gap-2">
                                                            <button onClick={() => handleEditModel(m)} className="text-blue-400 hover:text-blue-300 text-xs">수정</button>
                                                            <button onClick={() => handleDeleteModel(m.id)} className="text-red-400 hover:text-red-300 text-xs">삭제</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        ))}
                                    </tbody>
                                </table>
                                {availableModels.length === 0 && editingModelId !== 'new' && (
                                    <p className="text-gray-500 text-center py-4 text-sm">등록된 모델이 없습니다. 모델을 추가해주세요.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Parameters */}
                    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                        <h3 className="text-lg font-bold text-white mb-4">응답 설정</h3>
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">
                                    Temperature ({temperature})
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="2"
                                    step="0.1"
                                    value={temperature}
                                    onChange={(e) => setTemperature(Number(e.target.value))}
                                    className="w-full"
                                />
                                <div className="flex justify-between text-xs text-gray-500 mt-1">
                                    <span>일관성</span>
                                    <span>창의성</span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">
                                    Max Tokens
                                </label>
                                <input
                                    type="number"
                                    value={maxTokens}
                                    onChange={(e) => setMaxTokens(Number(e.target.value))}
                                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between">
                        <button
                            onClick={handleTest}
                            disabled={testing}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-all"
                        >
                            <TestTube size={18} />
                            {testing ? '테스트 중...' : '연결 테스트'}
                        </button>
                        <div className="flex gap-2">
                            <button
                                onClick={fetchSettings}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-all"
                            >
                                <RefreshCw size={18} />
                                새로고침
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="flex items-center gap-2 px-6 py-2 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition-all"
                            >
                                <Save size={18} />
                                {saving ? '저장 중...' : '저장'}
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

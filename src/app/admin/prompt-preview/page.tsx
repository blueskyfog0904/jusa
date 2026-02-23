'use client';

import React, { useState } from 'react';
import { Play, Copy, Check, RefreshCw, User, Calendar, Clock, AlertCircle } from 'lucide-react';

export default function PromptPreviewPage() {
    // 입력 폼 상태
    const [name, setName] = useState('김광현');
    const [birthDate, setBirthDate] = useState('1985-09-04');
    const [birthTime, setBirthTime] = useState('20:00');
    const [calendarType, setCalendarType] = useState<'solar' | 'lunar'>('solar');
    const [gender, setGender] = useState<'male' | 'female' | null>(null);
    const [timeUnknown, setTimeUnknown] = useState(false);

    // 결과 상태
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [fullPrompt, setFullPrompt] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const generatePreview = async () => {
        setLoading(true);
        setError(null);
        setResult(null);
        setFullPrompt('');

        // 성별 필수 체크
        if (!gender) {
            setError('성별을 선택해주세요.');
            setLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/admin/prompt-preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    birthDate: `${birthDate}T${timeUnknown ? '12:00' : birthTime}:00`,
                    gender,
                    calendarType,
                    timeUnknown
                })
            });

            const data = await res.json();

            if (data.success) {
                // 고도화된 해석 데이터를 우선으로 표시
                setResult(data.interpretedManse || data.manseData);
                setFullPrompt(data.fullPrompt);
            } else {
                setError(data.error || '만세력 계산 중 오류가 발생했습니다.');
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/30 rounded-xl p-6">
                <h1 className="text-2xl font-bold text-white mb-2">🔮 Gemini 프롬프트 미리보기</h1>
                <p className="text-gray-400">
                    사주 정보를 입력하면 Gemini API에 실제 전달되는 만세력 데이터와 프롬프트를 확인할 수 있습니다.
                    <br />
                    출력된 데이터를 Gemini 웹사이트에서 테스트하여 프롬프트를 파인튜닝하세요.
                </p>
            </div>

            {/* Input Form */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <User size={20} className="text-amber-400" />
                    사주 정보 입력
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* 이름 */}
                    <div>
                        <label className="block text-sm text-gray-400 mb-1">이름</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-amber-500 focus:outline-none"
                            placeholder="ex) 김광현"
                        />
                    </div>

                    {/* 생년월일 */}
                    <div>
                        <label className="block text-sm text-gray-400 mb-1 flex items-center gap-1">
                            <Calendar size={14} />
                            생년월일
                        </label>
                        <input
                            type="date"
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-amber-500 focus:outline-none"
                        />
                    </div>

                    {/* 양력/음력 */}
                    <div>
                        <label className="block text-sm text-gray-400 mb-1">양력/음력</label>
                        <select
                            value={calendarType}
                            onChange={(e) => setCalendarType(e.target.value as 'solar' | 'lunar')}
                            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-amber-500 focus:outline-none"
                        >
                            <option value="solar">양력</option>
                            <option value="lunar">음력</option>
                        </select>
                    </div>

                    {/* 태어난 시 */}
                    <div>
                        <label className="block text-sm text-gray-400 mb-1 flex items-center gap-1">
                            <Clock size={14} />
                            태어난 시
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="time"
                                value={birthTime}
                                onChange={(e) => setBirthTime(e.target.value)}
                                disabled={timeUnknown}
                                className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:border-amber-500 focus:outline-none disabled:opacity-50"
                            />
                            <label className="flex items-center gap-1 text-sm text-gray-400 whitespace-nowrap">
                                <input
                                    type="checkbox"
                                    checked={timeUnknown}
                                    onChange={(e) => setTimeUnknown(e.target.checked)}
                                    className="w-4 h-4"
                                />
                                모름
                            </label>
                        </div>
                    </div>

                    {/* 성별 */}
                    <div>
                        <label className="block text-sm text-gray-400 mb-1">성별 <span className="text-red-400">*</span></label>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setGender('male')}
                                className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all border-2 ${
                                    gender === 'male'
                                        ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-500/30'
                                        : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700 hover:border-gray-600'
                                }`}
                            >
                                👨 남성
                            </button>
                            <button
                                type="button"
                                onClick={() => setGender('female')}
                                className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-all border-2 ${
                                    gender === 'female'
                                        ? 'bg-pink-600 text-white border-pink-400 shadow-lg shadow-pink-500/30'
                                        : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700 hover:border-gray-600'
                                }`}
                            >
                                👩 여성
                            </button>
                        </div>
                    </div>

                    {/* 생성 버튼 */}
                    <div className="flex items-end">
                        <button
                            onClick={generatePreview}
                            disabled={loading || !name || !birthDate || !gender}
                            className="w-full px-6 py-2 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <RefreshCw size={18} className="animate-spin" />
                            ) : (
                                <Play size={18} />
                            )}
                            만세력 데이터 생성
                        </button>
                    </div>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 flex items-center gap-3">
                    <AlertCircle className="text-red-400" size={20} />
                    <p className="text-red-400">{error}</p>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="space-y-6">
                    {/* 만세력 JSON 데이터 */}
                    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
                            <h2 className="text-lg font-bold text-white">📊 만세력 분석 데이터 (JSON)</h2>
                            <button
                                onClick={() => copyToClipboard(JSON.stringify(result, null, 2))}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-all"
                            >
                                {copied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                                {copied ? '복사됨!' : 'JSON 복사'}
                            </button>
                        </div>
                        <pre className="p-6 text-sm text-gray-300 overflow-x-auto max-h-[500px] overflow-y-auto">
                            {JSON.stringify(result, null, 2)}
                        </pre>
                    </div>

                    {/* 전체 프롬프트 */}
                    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
                            <h2 className="text-lg font-bold text-white">📝 Gemini에 전달되는 전체 프롬프트</h2>
                            <button
                                onClick={() => copyToClipboard(fullPrompt)}
                                className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-black font-medium rounded-lg hover:bg-amber-400 transition-all"
                            >
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? '복사됨!' : '프롬프트 복사'}
                            </button>
                        </div>
                        <pre className="p-6 text-sm text-gray-300 overflow-x-auto max-h-[600px] overflow-y-auto whitespace-pre-wrap">
                            {fullPrompt}
                        </pre>
                    </div>

                    {/* 사용 안내 */}
                    <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
                        <h3 className="font-bold text-blue-400 mb-2">💡 파인튜닝 방법</h3>
                        <ol className="text-sm text-blue-300/80 space-y-1 list-decimal list-inside">
                            <li><strong>"프롬프트 복사"</strong> 버튼을 클릭하여 전체 프롬프트를 복사합니다.</li>
                            <li><a href="https://gemini.google.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-200">Gemini 웹사이트</a>에 접속하여 복사한 프롬프트를 붙여넣습니다.</li>
                            <li>결과를 확인하고, 시스템 프롬프트나 요청사항을 조정합니다.</li>
                            <li>만족스러운 결과가 나오면 <strong>/admin/ai-settings</strong>에서 프롬프트를 업데이트하세요.</li>
                        </ol>
                    </div>
                </div>
            )}
        </div>
    );
}

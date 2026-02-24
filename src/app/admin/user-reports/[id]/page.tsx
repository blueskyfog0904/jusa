'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Save, ArrowLeft, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import ReportEditorResizableLayout from '@/components/admin/ReportEditorResizableLayout';
import {
    readReportEditorLayoutPrefs,
    writeReportEditorLayoutPrefs,
} from '@/lib/admin/reportEditorLayout';

interface ReportUser {
    name?: string;
    birth_date?: string;
    gender?: string;
}

interface UserReport {
    id: string;
    created_at: string;
    type?: string;
    users?: ReportUser;
    analysis_result: unknown;
}

export default function ReportEditorPage({ params }: { params: { id: string } }) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [report, setReport] = useState<UserReport | null>(null);
    const [jsonContent, setJsonContent] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [jsonError, setJsonError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [leftPaneWidth, setLeftPaneWidth] = useState<number>(() => readReportEditorLayoutPrefs().leftPaneWidth);

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/user-reports/${params.id}`);
            const result = await res.json();
            
            if (result.success) {
                setReport(result.data as UserReport);
                // Prettify JSON by default
                const jsonStr = JSON.stringify(result.data.analysis_result, null, 2);
                setJsonContent(jsonStr);
            } else {
                setError(result.error || '리포트를 불러오는데 실패했습니다.');
            }
        } catch (error) {
            console.error('Failed to fetch report:', error);
            setError('서버 통신 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    }, [params.id]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    useEffect(() => {
        writeReportEditorLayoutPrefs({ leftPaneWidth });
    }, [leftPaneWidth]);

    const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setJsonContent(val);
        
        // Validate JSON on change
        try {
            JSON.parse(val);
            setJsonError(null);
        } catch (e) {
            setJsonError(e instanceof Error ? e.message : 'Invalid JSON');
        }
    };

    const handleFormat = () => {
        try {
            const parsed = JSON.parse(jsonContent);
            setJsonContent(JSON.stringify(parsed, null, 2));
            setJsonError(null);
        } catch {
            // Can't format invalid JSON
        }
    };

    const handleSave = async () => {
        if (jsonError) {
            alert('유효하지 않은 JSON 형식입니다. 오류를 수정한 후 저장해주세요.');
            return;
        }

        setSaving(true);
        setSuccessMessage(null);
        try {
            // Parse before sending to ensure it's valid object
            const analysis_result = JSON.parse(jsonContent);

            const res = await fetch(`/api/admin/user-reports/${params.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ analysis_result })
            });
            const result = await res.json();

            if (result.success) {
                setSuccessMessage(result.message);
                // 3초 후 메시지 사라짐
                setTimeout(() => setSuccessMessage(null), 3000);
            } else {
                alert(result.error);
            }
        } catch (error) {
            console.error('Failed to update report:', error);
            alert('저장에 실패했습니다.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="p-8 text-center text-gray-400">
                <p className="text-xl mb-4 text-red-400">{error || '리포트가 없습니다.'}</p>
                <Link href="/admin/user-reports" className="text-amber-500 hover:underline">
                    목록으로 돌아가기
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto pb-20 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Link 
                        href="/admin/user-reports"
                        className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 transition-colors"
                    >
                        <ArrowLeft size={24} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white mb-1">리포트 데이터 수정</h1>
                        <p className="text-gray-400 text-sm">
                            {report.users?.name} ({report.users?.birth_date}) - {report.type === 'premium' ? 'Premium' : 'Basic'}
                        </p>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={handleFormat}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 hover:bg-gray-700 transition-colors"
                        title="JSON 포맷팅 (들여쓰기 정리)"
                    >
                        <RefreshCw size={18} />
                        Format
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving || !!jsonError}
                        className="flex items-center gap-2 px-6 py-2 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition-shadow shadow-lg hover:shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                        {saving ? '저장 중...' : '저장하기'}
                    </button>
                </div>
            </div>

            {/* Success Message */}
            {successMessage && (
                <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-4 flex items-center gap-3 text-green-400 animate-fade-in">
                    <CheckCircle size={20} />
                    {successMessage}
                </div>
            )}

            {/* Editor Container */}
            <ReportEditorResizableLayout
                className="h-auto lg:h-[calc(100vh-250px)]"
                leftPaneWidth={leftPaneWidth}
                onLeftPaneWidthChange={setLeftPaneWidth}
                left={(
                    <div className="space-y-6">
                        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                사용자 정보
                            </h3>
                            <div className="space-y-3 text-sm text-gray-400">
                                <div className="flex justify-between">
                                    <span>이름</span>
                                    <span className="text-white">{report.users?.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>성별</span>
                                    <span className="text-white">{report.users?.gender === 'male' ? '남성' : '여성'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>생년월일</span>
                                    <span className="text-white">{report.users?.birth_date}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>생성일</span>
                                    <span className="text-white">{new Date(report.created_at).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>리포트 ID</span>
                                    <span className="text-gray-500 font-mono text-xs">{report.id}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                            <h3 className="text-lg font-semibold text-white mb-4">도움말</h3>
                            <ul className="text-sm text-gray-400 space-y-2 list-disc list-inside">
                                <li>JSON 형식이 깨지지 않도록 주의하세요.</li>
                                <li>특정 챕터의 내용이 짤렸다면, 해당 부분의 텍스트를 직접 채워넣거나 수정할 수 있습니다.</li>
                                <li><span className="text-amber-500">Format</span> 버튼을 누르면 코드가 보기 좋게 정렬됩니다.</li>
                                <li>저장 즉시 사용자에게 반영됩니다.</li>
                            </ul>
                        </div>
                    </div>
                )}
                right={(
                    <div className="h-[calc(100vh-250px)] lg:h-full flex flex-col bg-gray-900 border border-gray-800 rounded-xl overflow-hidden relative">
                        <div className="bg-gray-800 px-4 py-2 border-b border-gray-700 flex justify-between items-center">
                            <span className="text-xs text-gray-400 font-mono">analysis_result (JSON)</span>
                            {jsonError && (
                                <span className="text-xs text-red-400 flex items-center gap-1 font-bold">
                                    <AlertTriangle size={12} />
                                    Invalid JSON
                                </span>
                            )}
                        </div>
                        <textarea
                            value={jsonContent}
                            onChange={handleJsonChange}
                            className={`flex-1 w-full bg-[#1e1e1e] text-gray-200 font-mono text-sm p-4 resize-none focus:outline-none ${jsonError ? 'border-2 border-red-500/50' : ''}`}
                            spellCheck={false}
                        />
                        {jsonError && (
                            <div className="absolute bottom-0 left-0 right-0 bg-red-900/90 text-red-200 text-xs p-2 border-t border-red-800 backdrop-blur-sm">
                                Error: {jsonError}
                            </div>
                        )}
                    </div>
                )}
            />
        </div>
    );
}

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Edit2, FileText, Calendar, User } from 'lucide-react';
import Link from 'next/link';

interface ReportItem {
    id: string;
    type: string;
    created_at: string;
    users: {
        name: string;
        birth_date: string;
        gender: string;
    };
}

export default function UserReportsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [reports, setReports] = useState<ReportItem[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const limit = 20;

    useEffect(() => {
        fetchReports();
    }, [page]);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/user-reports?page=${page}&limit=${limit}`);
            const result = await res.json();
            
            if (result.success) {
                setReports(result.data || []);
                const total = result.meta?.total || 0;
                setTotalPages(Math.ceil(total / limit));
            }
        } catch (error) {
            console.error('Failed to fetch reports:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-20">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white mb-2">사용자 리포트 관리</h1>
                    <p className="text-gray-400">생성된 리포트 내역을 조회하고 내용을 수동으로 보정할 수 있습니다.</p>
                </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-400">
                        <thead className="bg-gray-800 text-gray-200 uppercase font-medium">
                            <tr>
                                <th className="px-6 py-4">사용자 정보</th>
                                <th className="px-6 py-4">생년월일</th>
                                <th className="px-6 py-4">리포트 타입</th>
                                <th className="px-6 py-4">생성일시</th>
                                <th className="px-6 py-4 text-center">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="animate-spin text-amber-500" />
                                            <span>데이터를 불러오는 중...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : reports.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        생성된 리포트가 없습니다.
                                    </td>
                                </tr>
                            ) : (
                                reports.map((report) => (
                                    <tr key={report.id} className="hover:bg-gray-800/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-gray-300">
                                                    <User size={20} />
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-white">{report.users?.name || '알 수 없음'}</div>
                                                    <div className="text-xs text-gray-500">{report.users?.gender === 'male' ? '남성' : '여성'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-mono">
                                            {report.users?.birth_date}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                report.type === 'premium' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                                            }`}>
                                                {report.type === 'premium' ? '⭐️ Premium' : 'Basic'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-400">
                                            {formatDate(report.created_at)}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <Link
                                                href={`/admin/user-reports/${report.id}`}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg border border-gray-700 transition-colors text-xs font-medium"
                                            >
                                                <Edit2 size={14} />
                                                수정
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                {!loading && reports.length > 0 && (
                    <div className="border-t border-gray-800 px-6 py-4 flex items-center justify-between">
                        <div className="text-sm text-gray-500">
                            Page {page} of {totalPages}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1 bg-gray-800 rounded border border-gray-700 disabled:opacity-50 text-sm"
                            >
                                이전
                            </button>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="px-3 py-1 bg-gray-800 rounded border border-gray-700 disabled:opacity-50 text-sm"
                            >
                                다음
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

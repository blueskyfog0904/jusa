'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, Trash2, Edit, Play, Star } from 'lucide-react';
import SajuListItem from './SajuListItem';

interface BirthChart {
    id: string;
    name: string;
    birth_date: string;
    birth_time: string | null;
    birth_time_unknown: boolean;
    gender: 'male' | 'female';
    calendar_type: 'solar' | 'lunar';
    phone?: string;
    email?: string;
    address?: string;
    is_favorite?: boolean;
    created_at: string;
}

interface SajuListProps {
    onAnalyze: (chart: BirthChart) => void;
    onEdit: (chart: BirthChart) => void;
}

type SortOption = 'name_asc' | 'name_desc' | 'created_at_desc' | 'created_at_asc';

export default function SajuList({ onAnalyze, onEdit }: SajuListProps) {
    const [charts, setCharts] = useState<BirthChart[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOption, setSortOption] = useState<SortOption>('created_at_desc');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [showFavoriteOnly, setShowFavoriteOnly] = useState(false);

    // 목록 불러오기
    const fetchCharts = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                search: searchQuery,
                sort: sortOption,
                favorite: showFavoriteOnly.toString(),
                limit: '100'
            });

            const response = await fetch(`/api/birth-charts?${params}`);
            const result = await response.json();

            if (result.success) {
                setCharts(result.data);
            }
        } catch (error) {
            console.error('Failed to fetch charts:', error);
        } finally {
            setLoading(false);
        }
    }, [searchQuery, sortOption, showFavoriteOnly]);

    useEffect(() => {
        fetchCharts();
    }, [fetchCharts]);

    // 선택된 차트 가져오기
    const selectedChart = charts.find(c => c.id === selectedId);

    // 삭제 처리
    const handleDelete = async () => {
        if (!selectedId) return;
        
        const chart = charts.find(c => c.id === selectedId);
        if (!chart) return;

        if (!confirm(`"${chart.name}"님의 사주 정보를 삭제하시겠습니까?`)) {
            return;
        }

        try {
            const response = await fetch(`/api/birth-charts/${selectedId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                setCharts(prev => prev.filter(c => c.id !== selectedId));
                setSelectedId(null);
            } else {
                alert('삭제 중 오류가 발생했습니다.');
            }
        } catch (error) {
            console.error('Delete error:', error);
            alert('삭제 중 오류가 발생했습니다.');
        }
    };

    // 즐겨찾기 토글
    const handleToggleFavorite = async () => {
        if (!selectedId || !selectedChart) return;

        try {
            const response = await fetch(`/api/birth-charts/${selectedId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_favorite: !selectedChart.is_favorite })
            });

            if (response.ok) {
                setCharts(prev => prev.map(c => 
                    c.id === selectedId 
                        ? { ...c, is_favorite: !c.is_favorite }
                        : c
                ));
            }
        } catch (error) {
            console.error('Favorite toggle error:', error);
        }
    };

    return (
        <div className="eastern-card w-full mx-auto overflow-hidden flex flex-col" style={{ maxWidth: '500px', height: 'calc(100vh - 180px)' }}>
            {/* 헤더 */}
            <div className="p-4 border-b border-gray-800">
                <h2 className="text-xl font-bold gold-text text-center mb-4">
                    사주 목록 
                    <span className="text-base font-normal text-gray-400 ml-2">
                        ({charts.length}명)
                    </span>
                </h2>
                
                {/* 검색 바 */}
                <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="이름으로 검색..."
                        className="glass-input w-full pl-10 pr-4"
                    />
                </div>

                {/* 정렬 & 필터 */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setSortOption(sortOption === 'name_asc' ? 'name_desc' : 'name_asc')}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                            sortOption.startsWith('name') 
                                ? 'bg-amber-500/20 text-amber-400' 
                                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                    >
                        이름{sortOption === 'name_asc' ? '↑' : sortOption === 'name_desc' ? '↓' : ''}
                    </button>
                    <button
                        onClick={() => setSortOption(sortOption === 'created_at_desc' ? 'created_at_asc' : 'created_at_desc')}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                            sortOption.startsWith('created') 
                                ? 'bg-amber-500/20 text-amber-400' 
                                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                    >
                        날짜{sortOption === 'created_at_desc' ? '↓' : sortOption === 'created_at_asc' ? '↑' : ''}
                    </button>
                    <button
                        onClick={() => setShowFavoriteOnly(!showFavoriteOnly)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all flex items-center gap-1 ${
                            showFavoriteOnly 
                                ? 'bg-amber-500/20 text-amber-400' 
                                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                    >
                        <Star size={14} fill={showFavoriteOnly ? 'currentColor' : 'none'} />
                        즐겨찾기
                    </button>
                </div>
            </div>

            {/* 목록 */}
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent" />
                    </div>
                ) : charts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                        <p>저장된 사주가 없습니다.</p>
                        <p className="text-sm mt-1">사주 입력 탭에서 새 사주를 등록해주세요.</p>
                    </div>
                ) : (
                    charts.map(chart => (
                        <SajuListItem
                            key={chart.id}
                            item={chart}
                            isSelected={chart.id === selectedId}
                            onSelect={setSelectedId}
                        />
                    ))
                )}
            </div>

            {/* 하단 액션 버튼 */}
            <div className="p-4 border-t border-gray-800 bg-gray-900/50">
                <div className="grid grid-cols-4 gap-2">
                    {/* 새로 고침 */}
                    <button
                        onClick={fetchCharts}
                        className="btn-action secondary"
                    >
                        <RefreshCw size={18} />
                        <span>새로고침</span>
                    </button>

                    {/* 사주 분석하기 */}
                    <button
                        onClick={() => selectedChart && onAnalyze(selectedChart)}
                        disabled={!selectedId}
                        className="btn-action primary"
                    >
                        <Play size={18} />
                        <span>분석하기</span>
                    </button>

                    {/* 수정 */}
                    <button
                        onClick={() => selectedChart && onEdit(selectedChart)}
                        disabled={!selectedId}
                        className="btn-action secondary"
                    >
                        <Edit size={18} />
                        <span>수정</span>
                    </button>

                    {/* 삭제 */}
                    <button
                        onClick={handleDelete}
                        disabled={!selectedId}
                        className="btn-action danger"
                    >
                        <Trash2 size={18} />
                        <span>삭제</span>
                    </button>
                </div>

                {/* 즐겨찾기 토글 버튼 (선택 시) */}
                {selectedChart && (
                    <button
                        onClick={handleToggleFavorite}
                        className="btn-secondary w-full mt-3 flex items-center justify-center gap-2 text-sm"
                    >
                        <Star size={16} fill={selectedChart.is_favorite ? 'currentColor' : 'none'} />
                        {selectedChart.is_favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                    </button>
                )}
            </div>
        </div>
    );
}

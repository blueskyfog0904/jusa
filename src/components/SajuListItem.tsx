'use client';

import React from 'react';
import { User } from 'lucide-react';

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

interface SajuListItemProps {
    item: BirthChart;
    isSelected: boolean;
    onSelect: (id: string) => void;
}

// 만 나이 계산
function calculateAge(birthDateStr: string): number {
    const birthDate = new Date(birthDateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    
    return age;
}

// 날짜 포맷팅
function formatBirthInfo(item: BirthChart): string {
    const date = new Date(item.birth_date);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    const calendarPrefix = item.calendar_type === 'lunar' ? '음력' : '양력';
    
    let timeStr = '';
    if (item.birth_time_unknown) {
        timeStr = '시간모름';
    } else if (item.birth_time) {
        const [hour, minute] = item.birth_time.split(':');
        timeStr = `${hour}:${minute}`;
    }
    
    return `(${calendarPrefix})${year}년${month}월${day}일 ${timeStr}`;
}

export default function SajuListItem({ item, isSelected, onSelect }: SajuListItemProps) {
    const age = calculateAge(item.birth_date);
    
    return (
        <div
            onClick={() => onSelect(item.id)}
            className={`
                flex items-center gap-4 p-4 cursor-pointer transition-all duration-200
                border-b border-gray-800
                ${isSelected 
                    ? 'bg-amber-500/10 border-l-4 border-l-amber-500' 
                    : 'hover:bg-gray-800/50'
                }
            `}
        >
            {/* 성별 아이콘 */}
            <div className={`
                w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0
                ${item.gender === 'male' 
                    ? 'bg-blue-500/20 text-blue-400' 
                    : 'bg-pink-500/20 text-pink-400'
                }
            `}>
                <User size={24} />
            </div>
            
            {/* 정보 */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-white truncate">
                        {item.name}
                    </span>
                    <span className="text-gray-400 text-sm">
                        ({age}세)
                    </span>
                    {item.is_favorite && (
                        <span className="text-amber-400">⭐</span>
                    )}
                </div>
                <p className="text-sm text-gray-500 truncate mt-1">
                    {formatBirthInfo(item)}
                </p>
            </div>
            
            {/* 선택 표시 */}
            {isSelected && (
                <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
            )}
        </div>
    );
}

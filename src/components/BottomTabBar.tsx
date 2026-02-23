'use client';

import React from 'react';
import { UserPlus, Users } from 'lucide-react';

interface BottomTabBarProps {
    activeTab: 'input' | 'list';
    onTabChange: (tab: 'input' | 'list') => void;
}

export default function BottomTabBar({ activeTab, onTabChange }: BottomTabBarProps) {
    return (
        <nav 
            className="fixed bottom-0 left-0 right-0 z-50"
            style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 9999,
                background: 'linear-gradient(to top, rgba(0,0,0,0.98), rgba(0,0,0,0.9))',
                borderTop: '1px solid rgba(255,255,255,0.1)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)'
            }}
        >
            {/* Tab Buttons */}
            <div className="relative flex justify-around items-center h-16 max-w-md mx-auto">
                {/* 사주 입력 탭 */}
                <button
                    onClick={() => onTabChange('input')}
                    className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-300 ${
                        activeTab === 'input' 
                            ? 'text-amber-400' 
                            : 'text-gray-500 hover:text-gray-300'
                    }`}
                >
                    <div className={`p-2 rounded-xl transition-all duration-300 ${
                        activeTab === 'input' 
                            ? 'bg-amber-500/20' 
                            : ''
                    }`}>
                        <UserPlus size={24} strokeWidth={activeTab === 'input' ? 2.5 : 1.5} />
                    </div>
                    <span className={`text-xs mt-1 font-medium ${
                        activeTab === 'input' ? 'text-amber-400' : ''
                    }`}>
                        사주 입력
                    </span>
                    {activeTab === 'input' && (
                        <div className="absolute bottom-1 w-12 h-0.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full" />
                    )}
                </button>

                {/* 사주 목록 탭 */}
                <button
                    onClick={() => onTabChange('list')}
                    className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-300 ${
                        activeTab === 'list' 
                            ? 'text-amber-400' 
                            : 'text-gray-500 hover:text-gray-300'
                    }`}
                >
                    <div className={`p-2 rounded-xl transition-all duration-300 ${
                        activeTab === 'list' 
                            ? 'bg-amber-500/20' 
                            : ''
                    }`}>
                        <Users size={24} strokeWidth={activeTab === 'list' ? 2.5 : 1.5} />
                    </div>
                    <span className={`text-xs mt-1 font-medium ${
                        activeTab === 'list' ? 'text-amber-400' : ''
                    }`}>
                        사주 목록
                    </span>
                    {activeTab === 'list' && (
                        <div className="absolute bottom-1 w-12 h-0.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full" />
                    )}
                </button>
            </div>
        </nav>
    );
}

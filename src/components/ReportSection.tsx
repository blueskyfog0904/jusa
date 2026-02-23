'use client';

import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ReportSectionProps {
    title: string;
    subtitle: string;
    icon: string;
    apiEndpoint: string;
    birthData: {
        birthDate: string;
        birthTime: string;
        gender: string;
    };
}

export default function ReportSection({ 
    title, 
    subtitle, 
    icon, 
    apiEndpoint, 
    birthData 
}: ReportSectionProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [content, setContent] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchContent = async () => {
        if (content) {
            setIsExpanded(!isExpanded);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch(apiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(birthData),
            });

            const data = await response.json();
            
            if (data.success) {
                setContent(data.data.analysis || JSON.stringify(data.data, null, 2));
                setIsExpanded(true);
            } else {
                setError(data.error || 'Failed to load content');
            }
        } catch (err) {
            setError('네트워크 오류가 발생했습니다.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="eastern-card overflow-hidden animate-fade-in-up">
            {/* Header - Always visible */}
            <button
                onClick={fetchContent}
                className="w-full p-5 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
                <div className="flex items-center gap-4">
                    <span className="text-2xl">{icon}</span>
                    <div className="text-left">
                        <h3 className="text-lg font-bold text-white">{title}</h3>
                        <p className="text-sm text-gray-500">{subtitle}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {isLoading && (
                        <div className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
                    )}
                    <svg 
                        className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </button>

            {/* Content - Expandable */}
            {isExpanded && content && (
                <div className="px-5 pb-5 border-t border-white/5">
                    <div className="pt-5 report-content prose prose-invert prose-amber max-w-none">
                        <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                                h2: ({ children }) => (
                                    <h2 className="text-lg font-bold text-white mt-5 mb-3 flex items-center gap-2">
                                        <span className="text-amber-500">◈</span>
                                        {children}
                                    </h2>
                                ),
                                h3: ({ children }) => (
                                    <h3 className="text-base font-semibold text-gray-200 mt-4 mb-2">
                                        {children}
                                    </h3>
                                ),
                                p: ({ children }) => (
                                    <p className="text-gray-300 leading-relaxed mb-3 text-sm">
                                        {children}
                                    </p>
                                ),
                                ul: ({ children }) => (
                                    <ul className="space-y-1.5 mb-3 pl-1">
                                        {children}
                                    </ul>
                                ),
                                li: ({ children }) => (
                                    <li className="text-gray-300 text-sm flex items-start gap-2">
                                        <span className="text-amber-500/60 mt-1">•</span>
                                        <span>{children}</span>
                                    </li>
                                ),
                                strong: ({ children }) => (
                                    <strong className="text-amber-400 font-semibold">
                                        {children}
                                    </strong>
                                ),
                            }}
                        >
                            {content}
                        </ReactMarkdown>
                    </div>
                </div>
            )}

            {/* Error State */}
            {error && (
                <div className="px-5 pb-5 border-t border-white/5">
                    <p className="pt-4 text-red-400 text-sm">{error}</p>
                </div>
            )}
        </div>
    );
}

import React from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus } from 'lucide-react';

export interface TocItem {
    id: string;
    title: string;
    promptId: string;
}

export interface PromptOption {
    key: string;
    description: string;
}

interface TocEditorProps {
    items: TocItem[];
    onChange: (items: TocItem[]) => void;
    prompts: PromptOption[];
}

export default function TocEditor({ items, onChange, prompts }: TocEditorProps) {
    const handleAdd = () => {
        const newItem: TocItem = {
            id: `section_${Date.now()}`,
            title: '새로운 섹션',
            promptId: prompts[0]?.key || ''
        };
        onChange([...items, newItem]);
    };

    const handleRemove = (index: number) => {
        const newItems = items.filter((_, i) => i !== index);
        onChange(newItems);
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === items.length - 1) return;

        const newItems = [...items];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        
        [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];
        onChange(newItems);
    };

    const handleChange = (index: number, field: keyof TocItem, value: string) => {
        const newItems = items.map((item, i) => 
            i === index ? { ...item, [field]: value } : item
        );
        onChange(newItems);
    };

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                {items.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-3 bg-gray-800 p-3 rounded-lg border border-gray-700">
                        {/* Order Controls */}
                        <div className="flex flex-col gap-1">
                            <button
                                onClick={() => handleMove(index, 'up')}
                                disabled={index === 0}
                                className="text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400"
                                title="위로 이동"
                            >
                                <ArrowUp size={16} />
                            </button>
                            <button
                                onClick={() => handleMove(index, 'down')}
                                disabled={index === items.length - 1}
                                className="text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400"
                                title="아래로 이동"
                            >
                                <ArrowDown size={16} />
                            </button>
                        </div>
                        
                        {/* Order Number */}
                        <div className="w-8 text-center text-sm text-gray-500 font-mono">
                            {(index + 1).toString().padStart(2, '0')}
                        </div>

                        {/* Title Input */}
                        <div className="flex-1">
                            <input
                                type="text"
                                value={item.title}
                                onChange={(e) => handleChange(index, 'title', e.target.value)}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500"
                                placeholder="목차 제목 입력"
                            />
                        </div>

                        {/* Prompt Selector */}
                        <div className="w-1/3">
                            <select
                                value={item.promptId}
                                onChange={(e) => handleChange(index, 'promptId', e.target.value)}
                                className="w-full bg-gray-900 border border-gray-600 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500"
                            >
                                <option value="">프롬프트 선택</option>
                                {prompts.map(p => (
                                    <option key={p.key} value={p.key}>
                                        {p.key.replace('prompt_', '')} ({p.description})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Delete Button */}
                        <button
                            onClick={() => handleRemove(index)}
                            className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="삭제"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>

            <button
                onClick={handleAdd}
                className="w-full py-3 border-2 border-dashed border-gray-700 rounded-lg text-gray-400 hover:border-amber-500 hover:text-amber-500 transition-all flex items-center justify-center gap-2"
            >
                <Plus size={20} />
                <span>목차 항목 추가하기</span>
            </button>
        </div>
    );
}

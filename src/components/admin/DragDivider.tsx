'use client';

import React, { useRef, useState } from 'react';

interface DragDividerProps {
    disabled?: boolean;
    onDragDelta: (deltaX: number) => void;
}

export default function DragDivider({ disabled = false, onDragDelta }: DragDividerProps) {
    const pointerIdRef = useRef<number | null>(null);
    const previousXRef = useRef<number>(0);
    const [dragging, setDragging] = useState(false);

    const endDrag = () => {
        pointerIdRef.current = null;
        setDragging(false);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
        if (disabled) {
            return;
        }

        pointerIdRef.current = e.pointerId;
        previousXRef.current = e.clientX;
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        e.preventDefault();
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
        if (disabled || pointerIdRef.current !== e.pointerId) {
            return;
        }

        const deltaX = e.clientX - previousXRef.current;
        if (deltaX !== 0) {
            previousXRef.current = e.clientX;
            onDragDelta(deltaX);
        }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
        if (pointerIdRef.current !== e.pointerId) {
            return;
        }

        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
        endDrag();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (disabled) {
            return;
        }

        const step = e.shiftKey ? 40 : 16;
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onDragDelta(-step);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onDragDelta(step);
        }
    };

    return (
        <button
            type="button"
            disabled={disabled}
            role="separator"
            aria-orientation="vertical"
            aria-label="패널 너비 조절"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onKeyDown={handleKeyDown}
            className="group hidden lg:flex shrink-0 w-3 cursor-col-resize touch-none items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/80 disabled:cursor-default"
        >
            <span
                className={`h-full w-[2px] rounded-full transition-colors ${
                    dragging ? 'bg-amber-500' : 'bg-gray-700 group-hover:bg-amber-400'
                }`}
            />
        </button>
    );
}

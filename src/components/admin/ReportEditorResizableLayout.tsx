'use client';

import React, { useEffect, useRef, useState } from 'react';
import DragDivider from './DragDivider';
import { clampLeftPaneWidth } from '@/lib/admin/reportEditorLayout';

interface ReportEditorResizableLayoutProps {
    left: React.ReactNode;
    right: React.ReactNode;
    leftPaneWidth: number;
    onLeftPaneWidthChange: (width: number) => void;
    className?: string;
}

export default function ReportEditorResizableLayout({
    left,
    right,
    leftPaneWidth,
    onLeftPaneWidthChange,
    className = '',
}: ReportEditorResizableLayoutProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [isDesktop, setIsDesktop] = useState(false);
    const [containerWidth, setContainerWidth] = useState<number | undefined>(undefined);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const mediaQuery = window.matchMedia('(min-width: 1024px)');
        const updateDesktopMode = () => setIsDesktop(mediaQuery.matches);
        updateDesktopMode();

        mediaQuery.addEventListener('change', updateDesktopMode);
        return () => mediaQuery.removeEventListener('change', updateDesktopMode);
    }, []);

    useEffect(() => {
        if (!isDesktop || typeof ResizeObserver === 'undefined' || !containerRef.current) {
            return;
        }

        const element = containerRef.current;
        const resizeObserver = new ResizeObserver(() => {
            const width = element.clientWidth;
            setContainerWidth(width);
            const clampedWidth = clampLeftPaneWidth(leftPaneWidth, width);
            if (clampedWidth !== leftPaneWidth) {
                onLeftPaneWidthChange(clampedWidth);
            }
        });

        setContainerWidth(element.clientWidth);
        resizeObserver.observe(element);
        return () => resizeObserver.disconnect();
    }, [isDesktop, leftPaneWidth, onLeftPaneWidthChange]);

    const handleDragDelta = (deltaX: number) => {
        if (!isDesktop || !containerRef.current) {
            return;
        }

        const containerWidth = containerRef.current.clientWidth;
        const nextWidth = clampLeftPaneWidth(leftPaneWidth + deltaX, containerWidth);
        if (nextWidth !== leftPaneWidth) {
            onLeftPaneWidthChange(nextWidth);
        }
    };

    const desktopLeftWidth = clampLeftPaneWidth(leftPaneWidth, containerWidth);

    return (
        <div className={className}>
            <div className="flex flex-col gap-6 lg:hidden">
                <div>{left}</div>
                <div>{right}</div>
            </div>

            <div ref={containerRef} className="hidden h-full min-h-0 lg:flex lg:w-full">
                <div className="h-full min-h-0 shrink-0 overflow-y-auto pr-3" style={{ width: `${desktopLeftWidth}px` }}>
                    {left}
                </div>

                <DragDivider disabled={!isDesktop} onDragDelta={handleDragDelta} />

                <div className="min-h-0 min-w-0 flex-1">{right}</div>
            </div>
        </div>
    );
}

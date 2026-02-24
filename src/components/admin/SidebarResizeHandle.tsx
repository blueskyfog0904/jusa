'use client';

import { useEffect, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';

type SidebarResizeHandleProps = {
  width: number;
  min: number;
  max: number;
  disabled?: boolean;
  onResize: (nextWidth: number) => void;
};

type DragState = {
  pointerId: number;
  startX: number;
  startWidth: number;
};

export default function SidebarResizeHandle({
  width,
  min,
  max,
  disabled = false,
  onResize,
}: SidebarResizeHandleProps) {
  const dragStateRef = useRef<DragState | null>(null);

  useEffect(() => {
    return () => {
      dragStateRef.current = null;
    };
  }, []);

  const clamp = (value: number) => Math.min(max, Math.max(min, value));

  const commitDragResize = (clientX: number) => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }

    const delta = clientX - dragState.startX;
    onResize(clamp(dragState.startWidth + delta));
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!dragStateRef.current) {
      return;
    }

    commitDragResize(event.clientX);
  };

  const stopDragging = () => {
    dragStateRef.current = null;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', stopDragging);
    window.removeEventListener('pointercancel', stopDragging);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) {
      return;
    }

    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: width,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current?.pointerId === event.pointerId) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) {
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onResize(clamp(width - 12));
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      onResize(clamp(width + 12));
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      onResize(min);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      onResize(max);
    }
  };

  return (
    <div
      role="separator"
      aria-label="사이드바 너비 조절"
      aria-orientation="vertical"
      aria-valuenow={Math.round(width)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={disabled ? -1 : 0}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onKeyDown={onKeyDown}
      className="group hidden w-3 cursor-col-resize select-none items-stretch justify-center outline-none md:flex"
    >
      <span className="my-3 w-px rounded bg-gray-800 transition-colors group-hover:bg-amber-400/70 group-focus-visible:bg-amber-400" />
    </div>
  );
}

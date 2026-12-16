'use client';

import React, { useRef } from 'react';

export type DashboardSectionId = 'transport' | 'oil' | 'fx';

interface DockItem {
  id: DashboardSectionId;
  label: string;
  shortLabel: string;
  ariaLabel: string;
  icon: React.ReactNode;
}

const DOCK_ITEMS: DockItem[] = [
  {
    id: 'transport',
    label: 'Transport',
    shortLabel: 'Transport',
    ariaLabel: 'Transport arrivals',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 6v6" />
        <path d="M15 6v6" />
        <path d="M2 12h19.6" />
        <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
        <circle cx="7" cy="18" r="2" />
        <path d="M9 18h5" />
        <circle cx="16" cy="18" r="2" />
      </svg>
    ),
  },
  {
    id: 'oil',
    label: 'Oil & fuel',
    shortLabel: 'Oil & fuel',
    ariaLabel: 'Oil and fuel prices',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    ),
  },
  {
    id: 'fx',
    label: 'Exchange rates',
    shortLabel: 'FX',
    ariaLabel: 'Exchange rates',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      </svg>
    ),
  },
];

interface DashboardDockProps {
  activeSection: DashboardSectionId;
  onSelectSection: (section: DashboardSectionId) => void;
}

export default function DashboardDock({
  activeSection,
  onSelectSection,
}: DashboardDockProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const isVertical =
      typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

    let nextIndex: number | null = null;
    if ((isVertical && e.key === 'ArrowDown') || (!isVertical && e.key === 'ArrowRight')) {
      nextIndex = (index + 1) % DOCK_ITEMS.length;
    } else if ((isVertical && e.key === 'ArrowUp') || (!isVertical && e.key === 'ArrowLeft')) {
      nextIndex = (index - 1 + DOCK_ITEMS.length) % DOCK_ITEMS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = DOCK_ITEMS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const target = DOCK_ITEMS[nextIndex];
      onSelectSection(target.id);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 lg:bottom-auto lg:left-5 lg:top-1/2 lg:-translate-x-0 lg:-translate-y-1/2"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="flex flex-row lg:flex-col items-center gap-1.5 p-1.5 rounded-2xl bg-white/92 backdrop-blur-md border border-stone-200/90 shadow-lg shadow-stone-900/8"
      >
        {DOCK_ITEMS.map((item, idx) => {
          const isSelected = activeSection === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`dashboard-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls={`dashboard-panel-${item.id}`}
              aria-label={item.ariaLabel}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelectSection(item.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`group flex flex-row lg:flex-col items-center justify-center gap-2 lg:gap-1 min-w-[44px] min-h-[44px] px-3 py-2 lg:w-[76px] lg:px-2 lg:py-2.5 rounded-xl text-xs font-medium transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${
                isSelected
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="max-[420px]:hidden whitespace-nowrap leading-none text-[11px]">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

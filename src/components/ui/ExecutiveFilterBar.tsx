'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiSliders, FiX, FiCheck } from 'react-icons/fi';

export interface FilterChipItem {
    key: string;
    label: string;
    tone?: 'teal' | 'green' | 'red' | 'neutral';
    dotColor?: string;
    onRemove?: () => void;
}

export interface SegmentedOption<T extends string = string> {
    key: T;
    label: string;
    dotColor?: string;
    activeTone?: 'teal' | 'amber' | 'emerald' | 'rose';
}

interface SegmentedControlProps<T extends string = string> {
    options: SegmentedOption<T>[];
    value: T;
    onChange: (option: SegmentedOption<T>) => void;
    ariaLabel?: string;
}

export function SegmentedControl<T extends string = string>({
    options,
    value,
    onChange,
    ariaLabel = 'Filter options',
}: SegmentedControlProps<T>) {
    return (
        <div className="hrms-segmented" role="group" aria-label={ariaLabel}>
            {options.map((opt) => {
                const isActive = String(value) === String(opt.key);
                const toneClass = isActive && opt.activeTone && opt.activeTone !== 'teal'
                    ? `is-${opt.activeTone}`
                    : '';
                return (
                    <button
                        key={String(opt.key)}
                        type="button"
                        onClick={() => onChange(opt)}
                        className={`hrms-segmented-btn ${isActive ? 'is-active' : ''} ${toneClass}`}
                        aria-pressed={isActive}
                    >
                        {opt.dotColor && (
                            <span
                                className="hrms-status-dot"
                                style={{ backgroundColor: isActive ? '#FFFFFF' : opt.dotColor }}
                            />
                        )}
                        <span>{opt.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

export interface StatusOption {
    key: string;
    value: string;
}

interface StatusFilterPillProps {
    options: StatusOption[];
    selected?: StatusOption | null;
    onSelect: (option: StatusOption) => void;
}

export function StatusFilterPill({ options, selected, onSelect }: StatusFilterPillProps) {
    const label = selected?.value || 'Active';
    const keyVal = String(selected?.key ?? '0');
    const isInactive =
        label.toLowerCase().includes('inactive') ||
        label.toLowerCase().includes('leave') ||
        label.toLowerCase().includes('ex');
    const isNeutral = label.toLowerCase().includes('all');
    const stateClass = isNeutral ? 'is-neutral' : isInactive ? 'is-inactive' : 'is-active';
    const dotColor = isNeutral ? '#64748B' : isInactive ? '#DC2626' : '#059669';

    return (
        <div className="btn-group">
            <button
                type="button"
                className={`btn dropdown-toggle hrms-status-pill-btn ${stateClass}`}
                data-bs-toggle="dropdown"
                aria-haspopup="true"
                aria-expanded="false"
            >
                <span className="hrms-status-dot" style={{ backgroundColor: dotColor }} />
                <span>{label}</span>
            </button>
            <ul className="dropdown-menu">
                {options.map((option) => {
                    const optInactive =
                        option.value.toLowerCase().includes('inactive') ||
                        option.value.toLowerCase().includes('leave') ||
                        option.value.toLowerCase().includes('ex');
                    const optNeutral = option.value.toLowerCase().includes('all');
                    const optDot = optNeutral ? '#64748B' : optInactive ? '#DC2626' : '#059669';
                    const isSelected = String(option.key) === keyVal;
                    return (
                        <li key={option.key}>
                            <button
                                type="button"
                                className={`dropdown-item d-flex align-items-center ${isSelected ? 'active' : ''}`}
                                style={{ gap: '8px' }}
                                onClick={() => onSelect(option)}
                            >
                                <span className="hrms-status-dot" style={{ backgroundColor: optDot }} />
                                <span>{option.value}</span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

interface ExecutiveFilterBarProps {
    searchValue: string;
    onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSearchClear?: () => void;
    searchPlaceholder?: string;
    searchId?: string;
    actions?: React.ReactNode;
    filters?: React.ReactNode;
    chips?: FilterChipItem[];
    onClearAll?: () => void;
    activeFilterCount?: number;
    inlineFilters?: boolean;
}

export default function ExecutiveFilterBar({
    searchValue,
    onSearchChange,
    onSearchClear,
    searchPlaceholder = 'Search...',
    searchId = 'input-search',
    actions,
    filters,
    chips = [],
    onClearAll,
    activeFilterCount,
    inlineFilters = false,
}: ExecutiveFilterBarProps) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const hasFilters = Boolean(filters);
    const visibleChips = chips.filter((c) => Boolean(c.label));
    const badgeCount = activeFilterCount ?? visibleChips.length;
    const hasRemovableChips = visibleChips.some((c) => Boolean(c.onRemove));

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mobileOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileOpen]);

    const handleClearSearch = () => {
        if (onSearchClear) {
            onSearchClear();
        } else {
            onSearchChange({ target: { value: '' } } as React.ChangeEvent<HTMLInputElement>);
        }
    };

    const renderChips = () =>
        visibleChips.map((chip) => {
            const toneClass = chip.tone ? `is-${chip.tone}` : '';
            return (
                <span key={chip.key} className={`hrms-filter-chip ${toneClass}`}>
                    {chip.dotColor && (
                        <span className="hrms-status-dot" style={{ backgroundColor: chip.dotColor }} />
                    )}
                    <span>{chip.label}</span>
                    {chip.onRemove && (
                        <button type="button" aria-label={`Remove ${chip.label}`} onClick={chip.onRemove}>
                            <FiX size={12} />
                        </button>
                    )}
                </span>
            );
        });

    return (
        <div className="hrms-filter-bar mb-3">
            {/* Row 1: Search (far left) + Desktop Actions (far right) / Mobile Filter Toggle */}
            <div className="hrms-filter-row1">
                <div className="hrms-filter-search-wrap">
                    <input
                        type="text"
                        className="form-control hrms-filter-search-input"
                        id={searchId}
                        placeholder={searchPlaceholder}
                        value={searchValue}
                        onChange={onSearchChange}
                    />
                    <i
                        className="ti ti-search position-absolute top-50 start-0 translate-middle-y fs-5 ms-3"
                        style={{ color: '#64748B', pointerEvents: 'none' }}
                    />
                    {searchValue && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={handleClearSearch}
                            className="border-0 bg-transparent position-absolute top-50 end-0 translate-middle-y me-2 d-inline-flex align-items-center justify-content-center"
                            style={{ color: '#94A3B8', padding: '4px', cursor: 'pointer' }}
                        >
                            <i className="ti ti-x" style={{ fontSize: '14px' }} />
                        </button>
                    )}
                </div>

                {inlineFilters && hasFilters && (
                    <div className="d-none d-md-flex flex-wrap align-items-center hrms-filter-inline-group">
                        {filters}
                        {(visibleChips.length > 0 || (onClearAll && hasRemovableChips)) && (
                            <div className="d-flex flex-wrap align-items-center" style={{ gap: '6px' }}>
                                {renderChips()}
                                {onClearAll && hasRemovableChips && (
                                    <button type="button" className="hrms-clear-all-link" onClick={onClearAll}>
                                        Clear all
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {actions && (
                    <div className="d-none d-md-flex flex-wrap align-items-center ms-md-auto" style={{ gap: '8px', flexShrink: 0 }}>
                        {actions}
                    </div>
                )}

                {(hasFilters || actions) && (
                    <button
                        type="button"
                        className="d-md-none hrms-mobile-filter-toggle"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-expanded={mobileOpen}
                        aria-label="Toggle filters"
                    >
                        <FiSliders size={15} />
                        {badgeCount > 0 && <span>{badgeCount}</span>}
                    </button>
                )}
            </div>

            {/* Desktop Row 2: Filters (left) + Active Chips & Clear All (right) */}
            {!inlineFilters && hasFilters && (
                <div className="hrms-filter-desktop-only">
                    <div className="hrms-filter-divider" />
                    <div className="hrms-filter-row2">
                        <div className="hrms-filter-controls">{filters}</div>
                        {(visibleChips.length > 0 || (onClearAll && hasRemovableChips)) && (
                            <div className="hrms-filter-chips-zone">
                                {renderChips()}
                                {onClearAll && hasRemovableChips && (
                                    <button type="button" className="hrms-clear-all-link" onClick={onClearAll}>
                                        Clear all
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Mobile Option C: Always-visible compact active chips */}
            {visibleChips.length > 0 && (
                <div className="d-md-none d-flex flex-wrap align-items-center mt-2" style={{ gap: '6px' }}>
                    {renderChips()}
                    {onClearAll && hasRemovableChips && (
                        <button type="button" className="hrms-clear-all-link" onClick={onClearAll} style={{ padding: '2px 4px', fontSize: '11.5px' }}>
                            Clear all
                        </button>
                    )}
                </div>
            )}

            {/* Mobile: Native App-Style Slide-Up Bottom Sheet */}
            {mounted && mobileOpen && (hasFilters || actions) && createPortal(
                <div className="d-md-none hrms-bottom-sheet-root" role="dialog" aria-modal="true" aria-label="Filters and actions">
                    <div
                        className="hrms-bottom-sheet-backdrop"
                        onClick={() => setMobileOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="hrms-bottom-sheet-panel">
                        <div className="hrms-bottom-sheet-handle-wrap" onClick={() => setMobileOpen(false)}>
                            <span className="hrms-bottom-sheet-handle" />
                        </div>

                        <div className="hrms-bottom-sheet-header">
                            <div className="d-flex align-items-center" style={{ gap: '8px' }}>
                                <span className="hrms-bottom-sheet-icon">
                                    <FiSliders size={15} />
                                </span>
                                <div>
                                    <div className="hrms-bottom-sheet-title">
                                        {hasFilters && actions ? 'Filters & Actions' : hasFilters ? 'Filters' : 'Actions'}
                                    </div>
                                    <div className="hrms-bottom-sheet-subtitle">
                                        {badgeCount > 0 ? `${badgeCount} active filter${badgeCount > 1 ? 's' : ''}` : 'Customize your list view'}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="hrms-bottom-sheet-close"
                                aria-label="Close filters"
                                onClick={() => setMobileOpen(false)}
                            >
                                <FiX size={18} />
                            </button>
                        </div>

                        <div className="hrms-bottom-sheet-body">
                            {filters && (
                                <div className="hrms-bottom-sheet-section">
                                    <div className="hrms-bottom-sheet-label">Filter Options</div>
                                    <div className="hrms-bottom-sheet-controls">
                                        {filters}
                                    </div>
                                </div>
                            )}

                            {actions && (
                                <div className="hrms-bottom-sheet-section">
                                    <div className="hrms-bottom-sheet-label">Quick Actions</div>
                                    <div className="hrms-bottom-sheet-actions">
                                        {actions}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="hrms-bottom-sheet-footer">
                            {onClearAll && (
                                <button
                                    type="button"
                                    className="hrms-bottom-sheet-clear"
                                    onClick={() => {
                                        onClearAll();
                                    }}
                                >
                                    Clear all
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn btn-primary hrms-bottom-sheet-apply"
                                onClick={() => setMobileOpen(false)}
                            >
                                <FiCheck size={16} />
                                <span>{hasFilters ? 'Apply Filters' : 'Done'}</span>
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

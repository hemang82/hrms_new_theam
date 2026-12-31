'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiChevronDown } from 'react-icons/fi';

export interface ThemeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ThemeSelectProps {
  id?: string;
  name?: string;
  value?: string | number | null;
  defaultValue?: string | number | null;
  onChange?: (event: { target: { name: string; value: string } }) => void;
  onBlur?: () => void;
  options?: ThemeSelectOption[];
  children?: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  isInvalid?: boolean;
  ariaLabel?: string;
  menuMinWidth?: number;
}

function extractText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function parseOptionsFromChildren(children: React.ReactNode): ThemeSelectOption[] {
  const result: ThemeSelectOption[] = [];
  const visit = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement<Record<string, unknown>>(child)) return;
      if (child.type === React.Fragment) {
        visit(child.props.children as React.ReactNode);
        return;
      }
      if (child.type === 'option') {
        const rawValue = child.props.value;
        const label = extractText(child.props.children as React.ReactNode);
        const value =
          rawValue !== undefined && rawValue !== null ? String(rawValue) : label;
        result.push({
          value,
          label,
          disabled: Boolean(child.props.disabled),
        });
      }
    });
  };
  visit(children);
  return result;
}

export default function ThemeSelect({
  id,
  name = '',
  value,
  defaultValue,
  onChange,
  onBlur,
  options,
  children,
  placeholder = 'Select an option',
  disabled = false,
  className = '',
  style,
  isInvalid = false,
  ariaLabel,
  menuMinWidth,
}: ThemeSelectProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(
    defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : ''
  );
  const currentValue = isControlled
    ? value !== null && value !== undefined
      ? String(value)
      : ''
    : internalValue;

  const parsedOptions = useMemo<ThemeSelectOption[]>(
    () => (options ? options.map((opt) => ({ ...opt, value: String(opt.value) })) : parseOptionsFromChildren(children)),
    [options, children]
  );

  const selectedOption = useMemo(
    () => parsedOptions.find((opt) => opt.value === currentValue),
    [parsedOptions, currentValue]
  );

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [mounted, setMounted] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateMenuPosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(260, parsedOptions.length * 38 + 14);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < Math.min(estimatedHeight, 200) && spaceAbove > spaceBelow;
    const width = Math.max(rect.width, menuMinWidth ?? 0);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);

    setMenuStyle({
      position: 'fixed',
      left,
      width,
      zIndex: 10060,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 6, maxHeight: Math.min(260, spaceAbove) }
        : { top: rect.bottom + 6, maxHeight: Math.min(260, Math.max(120, spaceBelow)) }),
    });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    const currentIdx = parsedOptions.findIndex((opt) => opt.value === currentValue && !opt.disabled);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : parsedOptions.findIndex((opt) => !opt.disabled));

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
      onBlur?.();
    };
    const handleScrollOrResize = () => updateMenuPosition();

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open, parsedOptions.length]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const item = menuRef.current?.querySelector(`[data-option-index="${highlightedIndex}"]`);
    if (item && 'scrollIntoView' in item) {
      (item as HTMLElement).scrollIntoView({ block: 'nearest' });
    }
  }, [open, highlightedIndex]);

  const commitSelection = (nextValue: string) => {
    if (!isControlled) setInternalValue(nextValue);
    onChange?.({ target: { name, value: nextValue } });
    setOpen(false);
    onBlur?.();
    triggerRef.current?.focus();
  };

  const moveHighlight = (direction: 1 | -1) => {
    if (!parsedOptions.length) return;
    let idx = highlightedIndex;
    for (let i = 0; i < parsedOptions.length; i++) {
      idx = (idx + direction + parsedOptions.length) % parsedOptions.length;
      if (!parsedOptions[idx].disabled) {
        setHighlightedIndex(idx);
        return;
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveHighlight(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else moveHighlight(-1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (highlightedIndex >= 0 && !parsedOptions[highlightedIndex]?.disabled) {
        commitSelection(parsedOptions[highlightedIndex].value);
      }
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      if (open) {
        setOpen(false);
        onBlur?.();
      }
    }
  };

  const isPlaceholder = !selectedOption || selectedOption.value === '';
  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        name={name}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel || undefined}
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`hrms-theme-select-trigger ${open ? 'is-open' : ''} ${isPlaceholder ? 'is-placeholder' : ''} ${isInvalid ? 'is-invalid' : ''} ${className}`.trim()}
        style={style}
      >
        <span className="hrms-theme-select-label">{displayLabel}</span>
        <FiChevronDown size={16} className={`hrms-theme-select-chevron ${open ? 'is-open' : ''}`} />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="hrms-theme-select-menu"
            style={menuStyle}
          >
            {parsedOptions.length === 0 ? (
              <div className="hrms-theme-select-empty">No options available</div>
            ) : (
              parsedOptions.map((opt, index) => {
                const isSelected = opt.value === currentValue;
                const isHighlighted = index === highlightedIndex;
                return (
                  <button
                    key={`${opt.value}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    data-option-index={index}
                    className={`hrms-theme-select-option ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''}`.trim()}
                    onMouseEnter={() => !opt.disabled && setHighlightedIndex(index)}
                    onClick={() => !opt.disabled && commitSelection(opt.value)}
                  >
                    <span className="hrms-theme-select-option-label">{opt.label}</span>
                    {isSelected && opt.value !== '' && (
                      <FiCheck size={14} className="hrms-theme-select-check" />
                    )}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </>
  );
}

"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface ZenSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

export interface ZenSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ZenSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  variant?: "default" | "paper" | "dark";
  size?: "sm" | "md" | "lg";
  id?: string;
  name?: string;
  "aria-label"?: string;
}

export function ZenSelect({
  value,
  onChange,
  options,
  placeholder = "Sélectionner...",
  disabled = false,
  className = "",
  variant = "default",
  size = "md",
  id,
  name,
  "aria-label": ariaLabel,
}: ZenSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  // Variant styling
  const variantClasses = {
    default: {
      trigger:
        "bg-white border-zen-line text-zen-ink hover:border-zen-ink focus:border-zen-ink",
      triggerOpen: "border-zen-ink shadow-xs",
      dropdown: "bg-white border-zen-line text-zen-ink shadow-lg",
      item: "text-zen-ink hover:bg-zen-paper hover:text-zen-ink",
      itemSelected: "bg-zen-ink text-zen-lime font-bold",
      chevron: "text-zen-muted",
    },
    paper: {
      trigger:
        "bg-zen-paper border-zen-line text-zen-ink hover:border-zen-ink focus:border-zen-ink",
      triggerOpen: "border-zen-ink shadow-xs",
      dropdown: "bg-white border-zen-line text-zen-ink shadow-lg",
      item: "text-zen-ink hover:bg-zen-paper hover:text-zen-ink",
      itemSelected: "bg-zen-ink text-zen-lime font-bold",
      chevron: "text-zen-muted",
    },
    dark: {
      trigger:
        "bg-zen-ink-2 border-white/20 text-white hover:border-white/40 focus:border-zen-lime",
      triggerOpen: "border-zen-lime shadow-xs",
      dropdown: "bg-[#132320] border-white/15 text-white shadow-xl",
      item: "text-white/90 hover:bg-white/10 hover:text-white",
      itemSelected: "bg-white/15 text-zen-lime font-bold",
      chevron: "text-white/60",
    },
  }[variant];

  // Size styling
  const sizeClasses = {
    sm: "h-9 px-2.5 text-[11px]",
    md: "h-10 px-3 text-xs",
    lg: "h-11 px-3.5 text-xs sm:text-sm",
  }[size];

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full select-none ${className}`}
    >
      {/* Hidden input for form submission compatibility */}
      {name && <input type="hidden" name={name} value={value} />}

      {/* Trigger Button */}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-2 rounded-[2px] border font-display font-bold transition-all outline-none focus:outline-none focus:ring-0 ${sizeClasses} ${
          variantClasses.trigger
        } ${isOpen ? variantClasses.triggerOpen : ""} ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            variantClasses.chevron
          } ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown Menu Flyout */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 top-full mt-1 w-full z-50 rounded-[2px] border max-h-60 overflow-y-auto py-1 animate-reveal ${variantClasses.dropdown}`}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(option.value)}
                className={`w-full text-left flex items-center justify-between px-3 py-2 text-xs font-display transition-colors cursor-pointer outline-none ${
                  isSelected ? variantClasses.itemSelected : variantClasses.item
                }`}
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className={`truncate ${isSelected ? "font-extrabold" : "font-semibold"}`}>
                    {option.label}
                  </span>
                  {option.description && (
                    <span className="text-[10px] text-zen-muted/80 truncate font-sans">
                      {option.description}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {option.badge && (
                    <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded-[2px] bg-zen-paper text-zen-muted border border-zen-line">
                      {option.badge}
                    </span>
                  )}
                  {isSelected && <Check className="h-3.5 w-3.5 text-zen-lime shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

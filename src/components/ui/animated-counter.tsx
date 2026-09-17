"use client";

import React, { useEffect, useState, useRef } from "react";

interface AnimatedCounterProps {
  target: number;
  duration?: number; // duration in ms, default 1200
  formatPad?: number; // e.g. 2 -> "04", default undefined
  className?: string;
  prefix?: string;
  suffix?: string;
}

export function AnimatedCounter({
  target,
  duration = 1200,
  formatPad,
  className,
  prefix = "",
  suffix = "",
}: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const elementRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
        }
      },
      { threshold: 0.15 }
    );

    const currentEl = elementRef.current;
    if (currentEl) {
      observer.observe(currentEl);
    }

    return () => {
      if (currentEl) {
        observer.unobserve(currentEl);
      }
    };
  }, [hasAnimated]);

  useEffect(() => {
    if (!hasAnimated) return;

    if (target === 0) {
      setCount(0);
      return;
    }

    let startTimestamp: number | null = null;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);

      // Quartic ease-out: starts briskly, smoothly settles
      const easeOut = 1 - Math.pow(1 - progress, 4);
      const currentVal = Math.round(easeOut * target);

      setCount(currentVal);

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    const animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [hasAnimated, target, duration]);

  const formattedValue = formatPad
    ? String(count).padStart(formatPad, "0")
    : count.toLocaleString("fr-FR");

  return (
    <span ref={elementRef} className={`tabular-nums inline-block transition-transform duration-300 ${className || ""}`}>
      {prefix}
      {formattedValue}
      {suffix}
    </span>
  );
}

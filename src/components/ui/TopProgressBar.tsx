'use client';

import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface TopProgressBarProps {
  active?: boolean;
}

export default function TopProgressBar({ active = false }: TopProgressBarProps) {
  const { pathname } = useLocation();
  const [navLoading, setNavLoading] = useState(false);

  useEffect(() => {
    setNavLoading(true);
    const timer = setTimeout(() => setNavLoading(false), 380);
    return () => clearTimeout(timer);
  }, [pathname]);

  const isVisible = active || navLoading;

  return (
    <div
      className={`hrms-top-progress ${isVisible ? 'is-active' : ''}`}
      aria-hidden={!isVisible}
    >
      <div className="hrms-top-progress-bar" />
    </div>
  );
}

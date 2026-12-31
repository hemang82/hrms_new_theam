import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

interface BackLinkProps {
  to: string;
  label: string;
  className?: string;
}

export default function BackLink({ to, label, className = 'mb-3' }: BackLinkProps) {
  return (
    <div className={className}>
      <Link
        to={to}
        className="d-inline-flex align-items-center text-decoration-none"
        style={{
          gap: '6px',
          fontSize: '13.5px',
          fontWeight: 600,
          color: '#334155',
          transition: 'color 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = '#1F7494';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = '#334155';
        }}
      >
        <FiArrowLeft size={16} />
        <span>{label}</span>
      </Link>
    </div>
  );
}

import * as React from 'react';

export function MsrMonogram({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#065F46" />
      <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="7.25" stroke="#10B981" strokeOpacity="0.45" strokeWidth="1.5" />
      <path
        d="M9 25V11.5L14.5 19.5L20 11.5V25"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 14.5C23.5 12.8431 24.8431 11.5 26.5 11.5H27.5"
        stroke="#D4A853"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="26.5" cy="22.5" r="2.2" fill="#D4A853" />
    </svg>
  );
}

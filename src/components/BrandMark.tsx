import React from "react";

export function BrandMark({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 6.5H13.5C15.1569 6.5 16.5 7.84315 16.5 9.5V14.5M6 17.5H12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="text-[#71717A]"
      />
      <rect
        x="3"
        y="4"
        width="5"
        height="5"
        rx="1.2"
        fill="#38BDF8"
      />
      <rect
        x="14"
        y="15"
        width="7"
        height="5"
        rx="1.2"
        fill="#F4F4F5"
      />
      <rect
        x="3"
        y="15"
        width="5"
        height="5"
        rx="1.2"
        stroke="#71717A"
        strokeWidth="1.5"
        fill="#121214"
      />
    </svg>
  );
}

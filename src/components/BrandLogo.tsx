import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
  showWordmark?: boolean;
}

export function BrandLogoMark({ size = "md" }: { size?: "sm" | "md" }) {
  const dims = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="psLogoBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#09090b" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="psLogoStroke" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="9"
        fill="url(#psLogoBg)"
        stroke="url(#psLogoStroke)"
        strokeWidth="1.5"
      />
      {/* Git commit node & branch flow */}
      <circle cx="11.5" cy="11.5" r="2.6" fill="#34d399" />
      <circle cx="11.5" cy="24.5" r="2.6" stroke="#34d399" strokeWidth="1.8" />
      <path
        d="M11.5 14.1V21.9"
        stroke="#34d399"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Curved sync arrow into portfolio card */}
      <path
        d="M14.1 11.5H17.5C19.4 11.5 20.5 12.6 20.5 14.5V15.5"
        stroke="#6ee7b7"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Portfolio window card */}
      <rect
        x="18.2"
        y="16.2"
        width="10.3"
        height="10.3"
        rx="2.3"
        fill="#10b981"
        fillOpacity="0.18"
        stroke="#34d399"
        strokeWidth="1.7"
      />
      <path
        d="M21 20.2H25.7M21 23H24"
        stroke="#ecfdf5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  size = "md",
  showWordmark = true,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 font-semibold tracking-tight text-white"
    >
      <span className="transition-transform duration-200 group-hover:scale-105">
        <BrandLogoMark size={size} />
      </span>
      {showWordmark && (
        <span className="text-[15px]">
          Portfolio<span className="text-emerald-400">Sync</span>
        </span>
      )}
    </Link>
  );
}

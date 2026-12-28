/** The app mark: a route that curls from a green start to a red destination. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="cr-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4c8df6" />
          <stop offset="1" stopColor="#1557c0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#cr-mark)" />
      <path d="M9 23c0-5 14-4 14-10a4 4 0 0 0-8 0" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="9" cy="23" r="3" fill="#34a853" stroke="#fff" strokeWidth="1.2" />
      <circle cx="15" cy="13" r="2.4" fill="#ea4335" stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="text-[17px] font-semibold tracking-tight text-ink-100">CityRoute</span>
        <span className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.22em] text-accent">Karachi</span>
      </span>
    </div>
  );
}

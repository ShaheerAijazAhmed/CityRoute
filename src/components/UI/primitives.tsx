import type { ButtonHTMLAttributes, ReactNode } from "react";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-strong shadow-sm disabled:bg-ink-700 disabled:text-ink-400 disabled:shadow-none",
  secondary: "bg-white text-accent border border-ink-700 hover:bg-[#f6fafe] hover:border-[#d2e3fc] disabled:text-ink-500",
  ghost: "text-ink-300 hover:text-ink-100 hover:bg-ink-750 disabled:text-ink-600",
  danger: "text-ink-300 border border-ink-600 hover:text-red-300 hover:border-red-500/50 hover:bg-red-500/10 disabled:opacity-40 disabled:hover:text-ink-300 disabled:hover:border-ink-600 disabled:hover:bg-transparent",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
}

export function Button({ variant = "secondary", size = "md", icon, className, children, ...rest }: ButtonProps) {
  const sizes = { sm: "h-8 px-3 text-xs gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-11 px-5 text-sm gap-2" };
  return (
    <button
      type="button"
      className={cx(
        "inline-flex select-none items-center justify-center rounded-xl font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100",
        sizes[size],
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, active, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "grid h-10 w-10 place-items-center rounded-xl transition-colors duration-150 disabled:opacity-40",
        active ? "bg-accent/15 text-accent" : "text-ink-300 hover:bg-ink-700 hover:text-ink-100",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-2xl border border-ink-700 bg-ink-850/95 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.8)]", className)}>{children}</div>;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">{children}</h3>
      {right}
    </div>
  );
}

interface SegOption<T extends string> {
  value: T;
  label: ReactNode;
  hint?: string;
}

export function Segmented<T extends string>({ value, options, onChange, size = "md", className }: { value: T; options: SegOption<T>[]; onChange: (v: T) => void; size?: "sm" | "md"; className?: string }) {
  return (
    <div role="radiogroup" className={cx("flex rounded-full border border-ink-700 bg-white p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.hint}
          onClick={() => onChange(o.value)}
          className={cx(
            "flex-1 rounded-full font-medium transition-all duration-150",
            size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-3 text-[13px]",
            value === o.value ? "bg-[#e8f0fe] text-accent shadow-sm" : "text-ink-400 hover:text-ink-200",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="rounded-xl border border-ink-700/70 bg-ink-900/60 px-3 py-2.5">
      <div className="text-[11px] font-medium text-ink-400">{label}</div>
      <div className="tabular mt-0.5 text-[17px] font-semibold leading-tight" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-ink-400">{sub}</div>}
    </div>
  );
}

export function Badge({ children, color, className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={cx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium", className)}
      style={color ? { color, background: `${color}1f` } : undefined}
    >
      {children}
    </span>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px] text-ink-200">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={cx("relative h-5 w-9 rounded-full transition-colors", checked ? "bg-accent" : "bg-ink-600")}
      >
        <span className={cx("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </label>
  );
}

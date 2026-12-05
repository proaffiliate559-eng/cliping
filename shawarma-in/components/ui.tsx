import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Tag } from "@/lib/menu";

type BtnProps = {
  href?: string;
  variant?: "primary" | "secondary" | "white" | "ghost-light" | "dark";
  size?: "sm" | "md" | "lg";
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
  external?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

const VARIANTS = {
  primary: "bg-orange text-white shadow-orange hover:bg-orange-dark",
  secondary: "border-2 border-orange text-orange hover:bg-orange hover:text-white",
  white: "bg-white text-orange shadow-soft hover:bg-beige",
  "ghost-light": "border-2 border-white/70 text-white hover:bg-white hover:text-charcoal",
  dark: "bg-charcoal text-white hover:bg-black",
};
const SIZES = {
  sm: "h-10 px-4 text-sm gap-1.5",
  md: "h-12 px-6 text-[15px] gap-2",
  lg: "h-14 px-7 text-base gap-2",
};

export function Btn({ href, variant = "primary", size = "md", arrow, className = "", children, external, ...rest }: BtnProps) {
  const cls = `group inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const inner = (
    <>
      {children}
      {arrow && <ArrowRight className="size-[1.1em] transition-transform group-hover:translate-x-0.5" strokeWidth={2.4} aria-hidden />}
    </>
  );
  if (href) {
    return external ? (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer">{inner}</a>
    ) : (
      <Link href={href} className={cls}>{inner}</Link>
    );
  }
  return <button className={cls} {...rest}>{inner}</button>;
}

const TAG_STYLE: Record<Tag, string> = {
  Bestseller: "bg-highlight text-charcoal",
  Spicy: "bg-orange text-white",
  New: "bg-highlight text-charcoal",
  Veg: "bg-success text-white",
};

export function TagChip({ tag, className = "" }: { tag: Tag; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${TAG_STYLE[tag]} ${className}`}>
      {tag}
    </span>
  );
}

export function SectionHeading({
  eyebrow, title, intro, align = "center", className = "", dark,
}: { eyebrow?: string; title: React.ReactNode; intro?: string; align?: "center" | "left"; className?: string; dark?: boolean }) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className={`h2 ${dark ? "text-white" : ""}`}>{title}</h2>
      {intro && <p className={`mt-3 ${dark ? "text-white/70" : "text-charcoal/70"}`}>{intro}</p>}
    </div>
  );
}

export function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="relative overflow-hidden bg-beige">
      <Swoosh className="-right-10 -top-16 w-64 md:-right-6 md:w-[26rem]" />
      <ConeMark className="right-[30%] top-1/2 hidden h-56 -translate-y-1/2 text-orange/[0.06] md:block" />
      <div className="container-x relative py-12 md:py-20">
        <p className="eyebrow mb-3">{eyebrow}</p>
        <h1 className="h1 relative inline-block uppercase text-orange">
          {title}
          <Burst className="absolute -right-9 -top-3 w-7 md:-right-12 md:w-10" />
        </h1>
        {intro && <p className="mt-3 max-w-xl text-charcoal/75 md:text-lg">{intro}</p>}
      </div>
      <Checker />
    </section>
  );
}

/** Orange-and-ivory checkered strip, as on the brand menu board. */
export function Checker({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`h-3 w-full md:h-4 ${className}`}
      style={{
        backgroundImage:
          "linear-gradient(45deg,var(--orange) 25%,transparent 25%,transparent 75%,var(--orange) 75%),linear-gradient(45deg,var(--orange) 25%,transparent 25%,transparent 75%,var(--orange) 75%)",
        backgroundSize: "16px 16px",
        backgroundPosition: "0 0,8px 8px",
      }}
    />
  );
}

/** Three-stroke "sizzle" accent used next to headlines in the brand book. */
export function Burst({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`pointer-events-none ${className}`} aria-hidden fill="none" stroke="var(--orange)" strokeWidth="4.5" strokeLinecap="round">
      <path d="M6 22 2 12M16 16 15 4M25 18l7-9" />
    </svg>
  );
}

/** Double curved band (orange + ivory) from the brand stationery and packaging. */
export function Swoosh({ className = "", flip }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 400 300" className={`pointer-events-none absolute ${flip ? "-scale-100" : ""} ${className}`} aria-hidden>
      <path d="M400 0H120c40 90 130 160 280 190z" fill="var(--orange)" />
      <path d="M400 214C250 188 150 120 104 0H84c44 136 150 212 316 236z" fill="var(--orange)" opacity="0.9" />
      <path d="M400 252C232 226 116 140 66 0H52c50 152 170 246 348 268z" fill="var(--orange)" opacity="0.35" />
    </svg>
  );
}

/** Large soft curved shape for section corners. Position with className. */
export function Blob({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={`pointer-events-none absolute ${className}`} aria-hidden="true">
      <path fill="currentColor" d="M400 0v300c-46 40-120 46-170 6-46-36-52-104-104-140C80 134 20 132 0 96V0z" />
    </svg>
  );
}

/** Faint shawarma cone watermark. */
export function ConeMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 140" className={`pointer-events-none absolute ${className}`} aria-hidden="true" fill="none">
      <path d="M40 4v132" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 18h60l-16 96H26z" fill="currentColor" />
      <path d="M12 12h56" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function Stars({ n = 5, className = "" }: { n?: number; className?: string }) {
  return (
    <div className={`flex gap-0.5 ${className}`} aria-label={`${n} out of 5 stars`} role="img">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`size-4 ${i < n ? "fill-highlight" : "fill-ui-grey/40"}`} aria-hidden>
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ))}
    </div>
  );
}

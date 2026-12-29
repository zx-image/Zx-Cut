"use client";

export function ThemeLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      {/* Light mode logo */}
      <img
        src="/zx-logo-light.png"
        alt="ZX"
        className="h-5 w-auto block dark:hidden"
      />
      {/* Dark mode logo */}
      <img
        src="/zx-logo-dark.png"
        alt="ZX"
        className="h-5 w-auto hidden dark:block"
      />
      <span className="text-[15px] font-medium tracking-tight text-ink">
        Cut
      </span>
    </div>
  );
}

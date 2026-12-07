/** Scrolls to the top: smoothly, or at once for visitors who asked for reduced motion. */
export function BackToTop({ label, className = "lg-btn lg-btn--ghost lg-btn--sm" }: { label: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
    >
      <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
      {label}
    </button>
  );
}

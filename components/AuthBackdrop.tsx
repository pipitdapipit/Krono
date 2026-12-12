/** Rounded so server and browser render identical attribute strings. */
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Quiet background for the auth pages: two soft colour washes, a faint grid,
 * and two line drawings (a clock orbit and a checklist) at low contrast.
 */
export function AuthBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Colour washes */}
      <div className="absolute -left-40 -top-48 size-[42rem] rounded-full bg-[radial-gradient(closest-side,rgb(99_102_241/0.20),transparent)] blur-2xl" />
      <div className="absolute -bottom-56 -right-40 size-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(45_212_191/0.09),transparent)] blur-2xl" />

      {/* Grid, fading out towards the edges */}
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.03)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.03)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

      {/* Clock orbit, top right */}
      <svg
        viewBox="0 0 400 400"
        fill="none"
        className="absolute -right-24 -top-24 size-[26rem] text-accent-soft opacity-[0.22] sm:size-[30rem]"
      >
        <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="130" stroke="currentColor" strokeWidth="1" strokeDasharray="2 8" />
        <circle cx="200" cy="200" r="70" stroke="currentColor" strokeWidth="1" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const r1 = i % 3 === 0 ? 172 : 180;
          return (
            <line
              key={i}
              x1={r2(200 + Math.sin(a) * r1)}
              y1={r2(200 - Math.cos(a) * r1)}
              x2={r2(200 + Math.sin(a) * 190)}
              y2={r2(200 - Math.cos(a) * 190)}
              stroke="currentColor"
              strokeWidth="1.5"
            />
          );
        })}
        <line x1="200" y1="200" x2="200" y2="140" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="200" y1="200" x2="245" y2="225" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="200" cy="200" r="3" fill="currentColor" />
        {/* A small dot travelling the middle ring */}
        <g className="origin-center animate-[spin_40s_linear_infinite] [transform-box:view-box]">
          <circle cx="200" cy="70" r="4" fill="currentColor" />
        </g>
      </svg>

      {/* Checklist, bottom left */}
      <svg
        viewBox="0 0 220 180"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute -left-10 -bottom-6 hidden w-56 text-paper opacity-[0.07] md:block"
      >
        <rect x="10" y="10" width="200" height="160" rx="14" />
        <rect x="32" y="38" width="18" height="18" rx="4" />
        <path d="m36 47 4 4 7-8" />
        <line x1="64" y1="47" x2="170" y2="47" />
        <rect x="32" y="80" width="18" height="18" rx="4" />
        <path d="m36 89 4 4 7-8" />
        <line x1="64" y1="89" x2="146" y2="89" />
        <rect x="32" y="122" width="18" height="18" rx="4" />
        <line x1="64" y1="131" x2="182" y2="131" />
      </svg>
    </div>
  );
}

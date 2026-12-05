/** Placeholder team illustration: staff in beige polos with orange collars and orange caps. Replace with the real group photo. */
export function TeamIllustration({ className = "" }: { className?: string }) {
  const people = [
    { x: 90, skin: "#8D5A3B", h: 0 },
    { x: 200, skin: "#B9784F", h: -8 },
    { x: 310, skin: "#6E4630", h: -14 },
    { x: 420, skin: "#A86B45", h: -8 },
    { x: 530, skin: "#7C4F35", h: 0 },
  ];
  return (
    <svg viewBox="0 0 620 360" className={className} role="img" aria-label="Illustration of the shawarma.in team in branded uniforms">
      <rect width="620" height="360" fill="#F6EFE6" />
      <path d="M0 250h620v110H0z" fill="#E6DFCE" />
      <path d="M440 0h180v170c-40 20-90 10-120-20S450 60 440 0z" fill="#F75E01" opacity="0.14" />
      <g opacity="0.08" fill="#F75E01"><path d="M60 40h40l-10 70H70z" /><path d="M80 30v100" stroke="#F75E01" strokeWidth="4" /></g>
      {people.map((p, i) => {
        const y = 150 + p.h;
        return (
          <g key={i}>
            {/* body / polo */}
            <path d={`M${p.x - 52} 360v-${150 - (y - 150) - 40}c0-28 20-50 52-50s52 22 52 50V360z`} fill="#E9DCC6" />
            <path d={`M${p.x - 52} 360v-${150 - (y - 150) - 40}c0-28 20-50 52-50s52 22 52 50V360z`} fill="none" stroke="#D8C8AE" strokeWidth="2" />
            {/* orange collar */}
            <path d={`M${p.x - 22} ${y + 58}l22 26 22-26-8-6-14 16-14-16z`} fill="#F75E01" />
            {/* neck + head */}
            <rect x={p.x - 10} y={y + 36} width="20" height="22" rx="6" fill={p.skin} />
            <ellipse cx={p.x} cy={y + 14} rx="30" ry="34" fill={p.skin} />
            {/* cap */}
            <path d={`M${p.x - 31} ${y + 2}c0-26 14-38 31-38s31 12 31 38z`} fill="#F75E01" />
            <path d={`M${p.x - 4} ${y + 2}h46c4 0 4 8 0 8H${p.x - 4}z`} fill="#D94F00" />
            {/* smile */}
            <path d={`M${p.x - 10} ${y + 28}q10 9 20 0`} stroke="#3a2418" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx={p.x - 11} cy={y + 14} r="3" fill="#2a1a12" /><circle cx={p.x + 11} cy={y + 14} r="3" fill="#2a1a12" />
            {/* chest logo */}
            <circle cx={p.x + 26} cy={y + 96} r="6" fill="#F75E01" />
          </g>
        );
      })}
    </svg>
  );
}

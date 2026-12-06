import type { Art, MenuItem } from "@/lib/menu";

/**
 * Brand-coloured food illustrations used until real photography is added.
 * Upload a photo for the item in /admin/menu to show it instead.
 */
export function FoodArt({ art, className = "" }: { art: Art; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-hidden="true">
      <ellipse cx="100" cy="188" rx="58" ry="8" fill="rgb(36 36 36 / 0.16)" />
      {art.kind === "wrap" && <Wrap variant={art.variant} />}
      {art.kind === "fries" && <Fries variant={art.variant} />}
      {art.kind === "rings" && <Rings />}
      {art.kind === "nuggets" && <Nuggets />}
      {art.kind === "drink" && <Drink variant={art.variant} />}
    </svg>
  );
}

export function FoodImage({ item, className = "", artClassName = "", position = "center" }: { item: MenuItem; className?: string; artClassName?: string; position?: string }) {
  if (item.image) {
    return <img src={item.image} alt={item.name} style={{ objectPosition: position }} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#fff6ea_0%,#f3e3cc_55%,#e9d3b4_100%)] ${className}`}>
      {item.art ? (
        <FoodArt art={item.art} className={`h-[82%] w-[82%] ${artClassName}`} />
      ) : (
        <img src="/logo-icon.svg" alt="" aria-hidden className="h-[46%] w-auto opacity-25" />
      )}
    </div>
  );
}

function Wrap({ variant }: { variant: "classic" | "spicy" | "bbq" }) {
  const chunk = variant === "spicy" ? "#B4502A" : variant === "bbq" ? "#7A4120" : "#B06A33";
  const chunkHi = variant === "spicy" ? "#D46A3C" : variant === "bbq" ? "#9A5A30" : "#CF8A4B";
  const sauce = variant === "spicy" ? "#FF6A2B" : variant === "bbq" ? "#4A2414" : "#FFF7E8";
  return (
    <g transform="rotate(-9 100 112)">
      {/* lettuce */}
      <path d="M56 70c2-16 12-20 18-10 4-18 16-20 22-6 6-16 18-14 22 0 8-12 20-8 24 8l2 10H54z" fill="#5E8A2E" />
      <path d="M64 70c3-10 9-12 13-5 4-12 12-12 16-3 5-10 13-9 16 1 6-8 14-6 17 5l1 5H62z" fill="#8DBA4E" />
      {/* chicken chunks */}
      <rect x="60" y="50" width="24" height="17" rx="6" transform="rotate(-14 72 58)" fill={chunk} />
      <rect x="62" y="52" width="14" height="5" rx="2.5" transform="rotate(-14 72 58)" fill={chunkHi} />
      <rect x="86" y="42" width="27" height="18" rx="6" transform="rotate(8 99 51)" fill={chunk} />
      <rect x="89" y="44" width="16" height="5" rx="2.5" transform="rotate(8 99 51)" fill={chunkHi} />
      <rect x="114" y="49" width="24" height="17" rx="6" transform="rotate(18 126 57)" fill={chunk} />
      <rect x="117" y="51" width="13" height="5" rx="2.5" transform="rotate(18 126 57)" fill={chunkHi} />
      {/* tomato + onion */}
      <circle cx="82" cy="64" r="9" fill="#E53935" />
      <circle cx="82" cy="64" r="5.5" fill="#F4786B" />
      <circle cx="124" cy="66" r="8" fill="#E53935" />
      <circle cx="124" cy="66" r="4.8" fill="#F4786B" />
      <path d="M100 66c4-8 12-8 16 0" stroke="#EADCF2" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {variant === "spicy" && (
        <>
          <circle cx="70" cy="45" r="7" fill="#4E7F25" /><circle cx="70" cy="45" r="3.5" fill="#B7D77A" />
          <circle cx="133" cy="44" r="6.5" fill="#4E7F25" /><circle cx="133" cy="44" r="3.2" fill="#B7D77A" />
          <path d="M96 40l3 2M104 38l2 3M110 42l3 1" stroke="#E53935" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {variant === "bbq" && (
        <>
          <ellipse cx="102" cy="38" rx="17" ry="9" stroke="#D9A04A" strokeWidth="7" fill="none" />
          <ellipse cx="102" cy="38" rx="17" ry="9" stroke="#F0C374" strokeWidth="2" fill="none" />
          <path d="M60 68l84 0-6 8-74 0z" fill="#FFB020" />
        </>
      )}
      {/* sauce drizzle */}
      <path d="M60 56c8 9 16-3 22 4s14-8 20 0 14-8 20-1 12-6 18 3" stroke={sauce} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      {/* bread */}
      <path d="M54 72q46 14 92 0l-9 113q-37 11-74 0z" fill="#E8BF78" />
      <ellipse cx="80" cy="100" rx="7" ry="4" fill="#C98B45" opacity="0.55" />
      <ellipse cx="118" cy="94" rx="9" ry="4.5" fill="#C98B45" opacity="0.5" />
      <ellipse cx="100" cy="112" rx="5" ry="3" fill="#B97B3A" opacity="0.5" />
      <path d="M54 72q46 14 92 0-1 9-3 14-43 13-86 0-2-5-3-14z" fill="#F3D59D" />
      {/* paper wrap */}
      <path d="M58 122q42 13 84 0l-5 63q-37 11-74 0z" fill="#FFFFFF" />
      <path d="M59 135q41 13 82 0l-1 14q-40 13-80 0z" fill="#F75E01" />
      <path d="M78 155l-3 30M100 158v32M122 155l3 30" stroke="#E6DFCE" strokeWidth="1.5" />
    </g>
  );
}

function Fries({ variant }: { variant: "truffle" | "double" | "sunrise" | "loaded" | "sweet" }) {
  const fry = variant === "sweet" ? "#E57A2E" : "#F5C451";
  const fryEdge = variant === "sweet" ? "#C35E1C" : "#D9A432";
  const box = variant === "sweet" ? "#242424" : "#F75E01";
  const fries = [
    [60, 48, -12], [72, 34, -6], [84, 26, -2], [96, 22, 2], [108, 26, 5], [120, 32, 9], [132, 44, 14],
    [66, 58, -8], [90, 40, 0], [114, 42, 6], [102, 50, -3], [78, 48, -4], [126, 56, 10],
  ];
  return (
    <g>
      {fries.map(([x, y, r], i) => (
        <rect key={i} x={x} y={y} width="10" height="80" rx="2.5" transform={`rotate(${r} ${x + 5} ${y + 40})`} fill={fry} stroke={fryEdge} strokeWidth="1.5" />
      ))}
      {variant === "truffle" && (
        <>
          <path d="M66 62c10-8 20 4 30-4s20 6 30-2 12 2 12 2" stroke="#FFF4D6" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M70 52c6-4 10 2 16-2M108 50c6-4 10 2 16-1" stroke="#8B5E3C" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {[[78, 60], [92, 50], [104, 62], [118, 54], [128, 64], [86, 66]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.8" fill="#242424" />
          ))}
        </>
      )}
      {variant === "double" && (
        <>
          <path d="M60 64c6-14 16 6 24-6s14 8 22-4 14 6 22-4 10 4 14 10l-4 10H62z" fill="#FFB020" />
          <path d="M72 48l18 6M98 44l20 4M110 58l18-2" stroke="#6B3A1E" strokeWidth="6" strokeLinecap="round" />
          <path d="M70 60c10 6 20-4 30 2s20-4 30 2" stroke="#5A2E1A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      )}
      {variant === "sunrise" && (
        <>
          <rect x="62" y="56" width="34" height="24" rx="10" fill="#D9963C" />
          <path d="M66 64h26M66 70h26" stroke="#B9782B" strokeWidth="1.5" />
          <path d="M98 52c4-14 26-16 34-6 10 2 10 18 0 22-8 8-30 8-36-2-6-4-4-12 2-14z" fill="#FFFFFF" />
          <circle cx="114" cy="58" r="9" fill="#FFB020" />
          <circle cx="111" cy="55" r="3" fill="#FFD27A" />
          <path d="M70 52c10 6 20-2 28 2" stroke="#F75E01" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
      {variant === "loaded" && (
        <>
          <path d="M58 66c4-18 18-4 24-14s14 6 20-4 16 4 22-4 14 6 18 12v14H60z" fill="#FFB020" />
          <path d="M70 78v10M104 76v14M130 78v8" stroke="#FFB020" strokeWidth="6" strokeLinecap="round" />
          {[[72, 58], [88, 54], [104, 60], [120, 52], [132, 62], [96, 68], [80, 68]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="7" height="5" rx="1.5" fill="#B0392B" transform={`rotate(${i * 25} ${x} ${y})`} />
          ))}
          {[[78, 50], [100, 50], [116, 62], [126, 50], [90, 62]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3" fill="none" stroke="#6B8F3D" strokeWidth="2.2" />
          ))}
        </>
      )}
      {/* box */}
      <path d="M48 92q13-8 26 0 13-8 26 0 13-8 26 0 13-8 26 0l-12 92q-40 10-80 0z" fill={box} />
      <path d="M52 112q48 10 96 0l-2 14q-46 10-92 0z" fill={variant === "sweet" ? "#F75E01" : "#FFFFFF"} opacity="0.95" />
      <path d="M62 100l8 82" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

function Rings() {
  return (
    <g>
      <ellipse cx="100" cy="150" rx="78" ry="26" fill="#FFFFFF" />
      <ellipse cx="100" cy="146" rx="66" ry="20" fill="#F6EFE6" />
      {[[78, 128, 0], [118, 124, 0], [96, 104, -10], [70, 98, 12], [126, 98, -8]].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx="24" ry="16" stroke="#C98A3C" strokeWidth="13" fill="none" />
          <ellipse cx={x} cy={y} rx="24" ry="16" stroke="#E9B45E" strokeWidth="8" fill="none" />
          <path d={`M${x - 18} ${y - 10}l3 2M${x + 6} ${y - 18}l3 1M${x + 18} ${y + 6}l-2 3`} stroke="#B07330" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx="150" cy="146" rx="18" ry="7" fill="#C62F25" />
      <path d="M132 146v12q18 10 36 0v-12" fill="#FFFFFF" />
      <ellipse cx="150" cy="146" rx="15" ry="5" fill="#E53935" />
    </g>
  );
}

function Nuggets() {
  const nuggets = [[70, 120, 0], [100, 112, 20], [130, 122, -10], [84, 96, -18], [116, 94, 12], [100, 136, 5], [62, 142, 15], [138, 144, -20]];
  return (
    <g>
      <path d="M30 128h140l-14 52q-56 12-112 0z" fill="#F75E01" />
      <path d="M34 140q66 10 132 0" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="3" fill="none" />
      {nuggets.map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}>
          <path d={`M${x - 18} ${y}c0-12 10-16 18-14 12-4 20 4 18 14 2 10-8 14-18 12-10 2-18-2-18-12z`} fill="#C8873C" />
          <path d={`M${x - 12} ${y - 4}c4-6 14-8 20-4`} stroke="#E8B867" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx={x + 6} cy={y + 4} r="1.6" fill="#A86A28" /><circle cx={x - 6} cy={y + 2} r="1.4" fill="#A86A28" />
        </g>
      ))}
      <path d="M140 72v18q16 8 32 0V72" fill="#FFFFFF" />
      <ellipse cx="156" cy="72" rx="16" ry="6" fill="#FFF4D6" />
      <ellipse cx="156" cy="72" rx="12" ry="4" fill="#F2DFA7" />
    </g>
  );
}

const DRINKS = {
  chocolate: { liquid: "#6B3E26", top: "cream" },
  strawberry: { liquid: "#F28BA8", top: "cream" },
  orange: { liquid: "#FFA62B", top: "orange" },
  mojito: { liquid: "#CFE8B4", top: "mint" },
  lemonade: { liquid: "#FBE39A", top: "lemon" },
} as const;

function Drink({ variant }: { variant: keyof typeof DRINKS }) {
  const d = DRINKS[variant];
  const clear = variant === "mojito" || variant === "lemonade";
  return (
    <g>
      {/* straw */}
      <g transform="rotate(14 112 60)">
        <rect x="106" y="14" width="9" height="90" rx="4" fill="#F75E01" />
        {[22, 38, 54, 70].map((y) => <rect key={y} x="106" y={y} width="9" height="6" fill="#FFFFFF" />)}
      </g>
      {/* liquid + glass */}
      <path d="M66 74h68l-8 106q-26 8-52 0z" fill={d.liquid} opacity={clear ? 0.85 : 1} />
      {clear && (
        <>
          <rect x="78" y="94" width="18" height="18" rx="4" fill="#FFFFFF" opacity="0.6" transform="rotate(-12 87 103)" />
          <rect x="104" y="112" width="16" height="16" rx="4" fill="#FFFFFF" opacity="0.55" transform="rotate(10 112 120)" />
          <rect x="84" y="138" width="15" height="15" rx="4" fill="#FFFFFF" opacity="0.5" transform="rotate(20 91 145)" />
        </>
      )}
      {variant === "mojito" && (
        <>
          <path d="M86 128c6-10 16-8 18 0-6 8-14 8-18 0z" fill="#4E7F25" />
          <path d="M102 150c6-10 16-8 18 0-6 8-14 8-18 0z" fill="#6B8F3D" />
        </>
      )}
      <path d="M62 62h76l-10 120q-28 9-56 0z" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="3" />
      <path d="M72 76l7 96" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
      {d.top === "cream" && (
        <>
          <path d="M62 70c-6-14 8-22 16-16 2-14 22-16 26-4 8-10 24-4 22 8 12 0 14 14 6 16-24 6-46 6-70-4z" fill="#FFFBF3" />
          <path d="M74 64c8 4 14-4 22 0s14-4 22 0" stroke={variant === "chocolate" ? "#4A2414" : "#E0567E"} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {variant === "strawberry" ? (
            <g>
              <path d="M98 34c-10 0-12 14-2 22 2 2 6 2 8 0 10-8 8-22-2-22z" fill="#E53935" />
              <path d="M92 36c4-6 12-6 16 0-4-2-12-2-16 0z" fill="#6B8F3D" />
            </g>
          ) : (
            <g>
              <rect x="90" y="40" width="10" height="10" rx="2" fill="#4A2414" transform="rotate(20 95 45)" />
              <rect x="102" y="36" width="9" height="9" rx="2" fill="#5E3420" transform="rotate(-15 106 40)" />
            </g>
          )}
        </>
      )}
      {d.top === "orange" && (
        <g>
          <circle cx="132" cy="64" r="18" fill="#F7941D" />
          <circle cx="132" cy="64" r="14" fill="#FFC15E" />
          {[0, 45, 90, 135].map((a) => (
            <path key={a} d="M118 64h28" stroke="#F7941D" strokeWidth="1.5" transform={`rotate(${a} 132 64)`} />
          ))}
        </g>
      )}
      {d.top === "mint" && (
        <g>
          <path d="M72 62c0-14 14-18 20-10-4 10-12 14-20 10z" fill="#4E7F25" />
          <path d="M86 58c4-12 18-12 20-2-6 8-14 8-20 2z" fill="#6B8F3D" />
          <circle cx="134" cy="66" r="15" fill="#6B8F3D" /><circle cx="134" cy="66" r="11" fill="#C9E39B" />
        </g>
      )}
      {d.top === "lemon" && (
        <g>
          <circle cx="133" cy="65" r="16" fill="#F5C518" /><circle cx="133" cy="65" r="12" fill="#FFF0A6" />
          {[0, 60, 120].map((a) => (
            <path key={a} d="M121 65h24" stroke="#F5C518" strokeWidth="1.5" transform={`rotate(${a} 133 65)`} />
          ))}
        </g>
      )}
    </g>
  );
}

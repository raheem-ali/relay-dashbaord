
const petals = (cx: number, cy: number, r: number, n: number, fill: string, center: string) => (
  <g>{Array.from({ length: n }).map((_, i) => <ellipse key={i} cx={cx} cy={cy - r * 0.62} rx={r * 0.32} ry={r * 0.62} fill={fill} opacity={0.96} transform={`rotate(${(360 / n) * i} ${cx} ${cy})`} />)}<circle cx={cx} cy={cy} r={r * 0.3} fill={center} /><circle cx={cx - r * 0.08} cy={cy - r * 0.08} r={r * 0.1} fill="#fff" opacity=".45" /></g>
);

export function FlowerArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Illustration of a bouquet of flowers in a glass vase">
      <defs>
        <linearGradient id="fa-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd9cc" /><stop offset="1" stopColor="#e4daff" /></linearGradient>
        <linearGradient id="fa-v" x1="0" x2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".85" /><stop offset="1" stopColor="#cdbfff" stopOpacity=".55" /></linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#fa-bg)" />
      <circle cx="158" cy="44" r="26" fill="#ffe9a8" opacity=".9" /><circle cx="158" cy="44" r="38" fill="#ffe9a8" opacity=".25" />
      <rect y="158" width="200" height="42" fill="#f3e8ff" /><rect y="158" width="200" height="3" fill="#fff" opacity=".6" />
      {[[100, 98, 86], [78, 102, 80], [122, 104, 76], [90, 112, 70], [112, 118, 64]].map(([x, y, h], i) => <path key={i} d={`M100 150 Q${x - 10} ${y + 24} ${x} ${y}`} fill="none" stroke="#3f9a6e" strokeWidth="3.4" strokeLinecap="round" />)}
      <ellipse cx="82" cy="128" rx="15" ry="6" fill="#4cb583" transform="rotate(-28 82 128)" /><ellipse cx="120" cy="132" rx="15" ry="6" fill="#4cb583" transform="rotate(28 120 132)" />
      {petals(100, 70, 24, 9, "#ff8fa8", "#ffd66b")}{petals(70, 86, 20, 8, "#ffffff", "#ff9b7a")}{petals(128, 90, 21, 8, "#b79bff", "#fff1b8")}{petals(86, 104, 15, 7, "#ffb48f", "#7c5cfa")}{petals(114, 108, 14, 7, "#ff8fa8", "#ffd66b")}
      <path d="M72 140 H128 L122 188 Q100 194 78 188 Z" fill="url(#fa-v)" stroke="#fff" strokeWidth="2" /><path d="M76 160 H124 L121 186 Q100 191 79 186 Z" fill="#b9e8ff" opacity=".45" /><path d="M80 146 L84 184" stroke="#fff" strokeWidth="3" opacity=".7" strokeLinecap="round" />
    </svg>
  );
}

export function CoffeeArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Illustration of a latte in a ceramic cup">
      <defs><linearGradient id="ca-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a8" /><stop offset="1" stopColor="#ffc9b0" /></linearGradient></defs>
      <rect width="200" height="200" fill="url(#ca-bg)" />
      <circle cx="40" cy="48" r="20" fill="#fff" opacity=".35" /><circle cx="170" cy="150" r="30" fill="#fff" opacity=".25" />
      {[78, 100, 122].map((x, i) => <path key={x} d={`M${x} 82 q-10 -12 0 -22 t0 -22`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" className="drift" style={{ animationDelay: `${i * -1.2}s` }} />)}
      <ellipse cx="100" cy="160" rx="68" ry="14" fill="#fff" opacity=".85" /><ellipse cx="100" cy="158" rx="58" ry="10" fill="#f1e6ff" />
      <path d="M48 96 H152 Q150 148 100 154 Q50 148 48 96 Z" fill="#fff" /><path d="M152 106 q26 2 22 22 q-4 16 -28 14" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <ellipse cx="100" cy="96" rx="52" ry="12" fill="#8a5a3c" /><ellipse cx="100" cy="95" rx="44" ry="8.5" fill="#c79269" />
      <path d="M100 100 c-12 -9 -16 -14 -9 -17 c4 -2 8 1 9 4 c1 -3 5 -6 9 -4 c7 3 3 8 -9 17z" fill="#fff" opacity=".95" />
      <path d="M62 112 Q64 140 90 148" fill="none" stroke="#e7dcff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function PlantArt({ className = "" }: { className?: string }) {
  const leaves: [number, number, number, number][] = [[100, 92, -40, 30], [100, 92, 40, 30], [100, 80, -12, 36], [100, 80, 14, 36], [100, 100, -68, 24], [100, 100, 66, 24]];
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="Illustration of a potted plant">
      <defs><linearGradient id="pa-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c7f3df" /><stop offset="1" stopColor="#e4daff" /></linearGradient></defs>
      <rect width="200" height="200" fill="url(#pa-bg)" />
      <rect x="20" y="40" width="64" height="86" rx="6" fill="#fff" opacity=".5" /><path d="M52 40 V126 M20 83 H84" stroke="#fff" strokeWidth="3" opacity=".8" />
      <rect y="164" width="200" height="36" fill="#f3e8ff" />
      {leaves.map(([x, y, r, l], i) => <g key={i} transform={`rotate(${r} ${x} ${y + 40})`}><ellipse cx={x} cy={y - l / 2} rx="13" ry={l + 16} fill={i % 2 ? "#3fae7c" : "#58c795"} /><path d={`M${x} ${y + 12} V${y - l - 10}`} stroke="#2d8a60" strokeWidth="2" opacity=".6" /></g>)}
      <path d="M62 128 H138 L130 176 Q100 183 70 176 Z" fill="#ff9b7a" /><rect x="58" y="120" width="84" height="14" rx="5" fill="#ffb59b" /><path d="M64 150 H136" stroke="#fff" strokeWidth="3" opacity=".5" />
    </svg>
  );
}

export const arts = { flower: FlowerArt, coffee: CoffeeArt, plant: PlantArt };

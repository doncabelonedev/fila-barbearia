import { useId } from "react";

/**
 * Desenhos dos acessorios sazonais. `useId` deixa os ids dos gradientes
 * unicos, ja que o mesmo icone pode aparecer mais de uma vez na tela.
 */

export function SantaHat() {
  const id = useId();
  const red = `${id}-red`;
  const shade = `${id}-shade`;
  const brim = `${id}-brim`;

  return (
    <svg viewBox="0 0 120 120" fill="none" className="h-full w-full">
      <defs>
        <linearGradient id={red} x1="20" y1="15" x2="95" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id={shade} x1="65" y1="25" x2="105" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b91c1c" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={brim} x1="15" y1="78" x2="15" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e5e7eb" />
        </linearGradient>
      </defs>
      {/* Corpo */}
      <path
        d="M18 84 C20 44, 48 18, 78 24 C92 27, 102 42, 104 54 C92 48, 80 50, 74 58 C68 66, 82 78, 84 84 Z"
        fill={`url(#${red})`}
      />
      {/* Dobra */}
      <path
        d="M68 24 C84 26, 98 38, 104 54 C90 46, 78 48, 72 56 C70 42, 69 32, 68 24 Z"
        fill={`url(#${shade})`}
      />
      {/* Barra de pelucia */}
      <path
        d="M12 86 C12 78, 22 76, 30 78 C38 74, 52 74, 62 78 C72 75, 86 78, 88 86 C90 95, 82 100, 72 99 C62 102, 46 102, 34 99 C22 101, 12 96, 12 86 Z"
        fill={`url(#${brim})`}
      />
      {/* Pompom */}
      <circle cx="105" cy="56" r="11" fill="#ffffff" />
      <circle cx="107" cy="59" r="9" fill="#f3f4f6" opacity="0.6" />
    </svg>
  );
}

const GLASS_STROKE = "#f5f5f4";

/** Uma taca, centrada em `cx` e inclinada `angle` graus a partir da base. */
function ChampagneFlute({
  cx,
  angle,
  liquid,
}: {
  cx: number;
  angle: number;
  liquid: string;
}) {
  return (
    <g transform={`rotate(${angle} ${cx} 106)`}>
      {/* Bojo */}
      <path
        d={`M${cx - 12} 18 H${cx + 12} C${cx + 12} 44 ${cx + 8} 60 ${cx} 66 C${cx - 8} 60 ${cx - 12} 44 ${cx - 12} 18 Z`}
        fill="rgba(255,255,255,0.12)"
        stroke={GLASS_STROKE}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Champanhe */}
      <path
        d={`M${cx - 11} 30 H${cx + 11} C${cx + 10.6} 46 ${cx + 7.2} 58 ${cx} 63 C${cx - 7.2} 58 ${cx - 10.6} 46 ${cx - 11} 30 Z`}
        fill={`url(#${liquid})`}
      />
      <circle cx={cx - 3} cy="40" r="1.6" fill="#fffbeb" opacity="0.9" />
      <circle cx={cx + 3} cy="49" r="1.2" fill="#fffbeb" opacity="0.8" />
      <circle cx={cx - 1} cy="56" r="1" fill="#fffbeb" opacity="0.7" />
      {/* Haste e base */}
      <line x1={cx} y1="66" x2={cx} y2="100" stroke={GLASS_STROKE} strokeWidth="3" strokeLinecap="round" />
      <path
        d={`M${cx - 11} 106 Q${cx} 98 ${cx + 11} 106`}
        stroke={GLASS_STROKE}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

export function ChampagneToast() {
  const liquid = `${useId()}-liquid`;

  return (
    <svg viewBox="0 0 120 120" fill="none" className="h-full w-full">
      <defs>
        <linearGradient id={liquid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
      </defs>
      <ChampagneFlute cx={30} angle={12} liquid={liquid} />
      <ChampagneFlute cx={90} angle={-12} liquid={liquid} />
      {/* Brilho do brinde */}
      <path
        className="animate-pulse"
        d="M60 0 L62.5 6.5 L69 9 L62.5 11.5 L60 18 L57.5 11.5 L51 9 L57.5 6.5 Z"
        fill="#fef08a"
      />
    </svg>
  );
}

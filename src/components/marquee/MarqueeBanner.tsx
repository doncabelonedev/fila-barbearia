import {
  getMarqueeDuration,
  MARQUEE_COLORS,
  MarqueeColor,
} from "../../lib/marquee";

interface MarqueeBannerProps {
  text: string;
  color: MarqueeColor;
}

/**
 * Faixa do letreiro. Duas copias do texto andam juntas: quando a primeira sai
 * da tela a segunda ocupa o lugar dela, e a volta recomeca sem emenda.
 * Pausa com o mouse em cima. Com "menos movimento" no aparelho, fica parada.
 */
export default function MarqueeBanner({ text, color }: MarqueeBannerProps) {
  const copyStyle = { animationDuration: `${getMarqueeDuration(text)}s` };
  const copyClass =
    "min-w-full shrink-0 animate-marquee whitespace-nowrap pr-12 group-hover:[animation-play-state:paused] motion-reduce:animate-none";

  return (
    <div
      className={`group flex w-full overflow-hidden border-b bg-linear-to-r py-2.5 text-[13px] font-bold uppercase tracking-wider shadow-md ${MARQUEE_COLORS[color].banner}`}
    >
      <span
        style={copyStyle}
        className={`${copyClass} motion-reduce:shrink motion-reduce:whitespace-normal motion-reduce:px-4 motion-reduce:text-center`}
      >
        {text}
      </span>
      <span
        aria-hidden="true"
        style={copyStyle}
        className={`${copyClass} motion-reduce:hidden`}
      >
        {text}
      </span>
    </div>
  );
}

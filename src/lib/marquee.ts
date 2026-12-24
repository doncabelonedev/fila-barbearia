/**
 * Letreiro de avisos: faixa com texto rolando no topo das telas do cliente.
 * O barbeiro configura em Configuracoes (`shop_settings.marquee_*`).
 *
 * Este modulo nao conhece React nem Supabase de proposito.
 */

export type MarqueeColor = "gold" | "green" | "red" | "blue";

export interface MarqueeConfig {
  enabled: boolean;
  text: string;
  color: MarqueeColor;
}

export const DEFAULT_MARQUEE: MarqueeConfig = {
  enabled: false,
  text: "",
  color: "gold",
};

export const MARQUEE_MAX_LENGTH = 300;

/**
 * Cores disponiveis. Para criar outra: adicione aqui, em `MarqueeColor` e na
 * constraint `shop_settings_marquee_color_check` do banco.
 */
export const MARQUEE_COLORS: Record<
  MarqueeColor,
  { label: string; banner: string; swatch: string }
> = {
  gold: {
    label: "Dourado",
    banner:
      "border-amber-500 from-[#1a1200] via-[#2d1f00] to-[#1a1200] text-amber-400 shadow-amber-500/25",
    swatch: "bg-amber-400",
  },
  green: {
    label: "Verde",
    banner:
      "border-emerald-500 from-[#021a12] via-[#04301f] to-[#021a12] text-emerald-400 shadow-emerald-500/25",
    swatch: "bg-emerald-400",
  },
  red: {
    label: "Vermelho",
    banner:
      "border-red-500 from-[#2a0606] via-[#450a0a] to-[#2a0606] text-red-300 shadow-red-500/25",
    swatch: "bg-red-500",
  },
  blue: {
    label: "Azul",
    banner:
      "border-sky-500 from-[#04162a] via-[#082845] to-[#04162a] text-sky-300 shadow-sky-500/25",
    swatch: "bg-sky-400",
  },
};

/** Converte a linha de `shop_settings` na configuracao do letreiro. */
export function mapMarqueeRow(row: {
  marquee_enabled?: boolean | null;
  marquee_text?: string | null;
  marquee_color?: string | null;
}): MarqueeConfig {
  const color = row.marquee_color as MarqueeColor;
  return {
    enabled: row.marquee_enabled ?? DEFAULT_MARQUEE.enabled,
    text: row.marquee_text ?? DEFAULT_MARQUEE.text,
    color: color in MARQUEE_COLORS ? color : DEFAULT_MARQUEE.color,
  };
}

const SECONDS_PER_CHAR = 0.2;
const MIN_DURATION_SECONDS = 12;

/**
 * Duracao de uma volta. Cresce com o texto para a velocidade de leitura ser
 * parecida em avisos curtos e longos. Aumente SECONDS_PER_CHAR para desacelerar.
 */
export function getMarqueeDuration(text: string): number {
  return Math.max(MIN_DURATION_SECONDS, text.length * SECONDS_PER_CHAR);
}

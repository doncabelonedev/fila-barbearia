import { Fireworks, FireworksOptions } from "@fireworks-js/react";
import { useReducedMotion } from "motion/react";
import { CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import Snowfall from "react-snowfall";
import { useSeasonalTheme } from "../../hooks/useSeasonalTheme";

/** Telas com efeito: ingresso, acompanhamento da fila e painel do barbeiro. */
const ROUTES_WITH_EFFECTS = ["/", "/queue", "/in-service", "/admin"];

/**
 * Camada fixa sobre a tela inteira, sem capturar cliques. Fica abaixo dos
 * modais (z-50) para nao atrapalhar a leitura deles.
 */
const OVERLAY_STYLE: CSSProperties = {
  position: "fixed",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  zIndex: 40,
};

/** Fogos discretos em tons de dourado/champanhe. */
const FIREWORKS_OPTIONS: FireworksOptions = {
  intensity: 12,
  hue: { min: 35, max: 55 },
  brightness: { min: 60, max: 90 },
  particles: 60,
  explosion: 6,
  traceLength: 3,
  opacity: 0.4,
  rocketsPoint: { min: 15, max: 85 },
  sound: { enabled: false },
};

/**
 * Efeito animado do tema sazonal: neve caindo no Natal e fogos no Ano Novo.
 * Respeita a preferencia do aparelho por menos movimento.
 */
export default function SeasonalEffects() {
  const season = useSeasonalTheme();
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();

  if (!season || prefersReducedMotion) return null;
  if (!ROUTES_WITH_EFFECTS.includes(pathname)) return null;

  if (season === "christmas") {
    return (
      <Snowfall
        snowflakeCount={80}
        color="#ffffff"
        radius={[0.6, 2.6]}
        speed={[0.5, 1.6]}
        wind={[-0.4, 1]}
        style={{ ...OVERLAY_STYLE, opacity: 0.8 }}
      />
    );
  }

  return <Fireworks options={FIREWORKS_OPTIONS} style={OVERLAY_STYLE} />;
}

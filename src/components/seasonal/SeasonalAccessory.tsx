import { ReactNode } from "react";
import { useSeasonalTheme } from "../../hooks/useSeasonalTheme";
import { ChampagneToast, SantaHat } from "./SeasonalIcons";

type AccessorySize = "sm" | "md" | "lg";
type AccessoryCorner = "right" | "left";

/** Tamanho e encaixe do acessorio no canto superior do elemento. */
const PLACEMENT: Record<AccessorySize, Record<AccessoryCorner, string>> = {
  sm: {
    right: "-top-4 -right-3.5 h-7 w-7 rotate-[18deg]",
    left: "-top-4 -left-3.5 h-7 w-7 -rotate-[18deg]",
  },
  md: {
    right: "-top-8 -right-7 h-16 w-16 rotate-[18deg]",
    left: "-top-8 -left-7 h-16 w-16 -rotate-[18deg]",
  },
  lg: {
    right: "-top-10 -right-9 h-20 w-20 rotate-[18deg]",
    // Menos para fora: no celular a tela tem so 16px de margem lateral.
    left: "-top-10 -left-4 h-20 w-20 -rotate-[18deg]",
  },
};

interface SeasonalAccessoryProps {
  children: ReactNode;
  size?: AccessorySize;
  corner?: AccessoryCorner;
  /** Classes do invólucro; padrao `w-fit` para abracar o logo. */
  className?: string;
}

/**
 * Envolve um elemento (normalmente o logo) e, no periodo sazonal, coloca
 * por cima dele o gorro natalino ou as tacas de champanhe.
 */
export default function SeasonalAccessory({
  children,
  size = "lg",
  corner = "right",
  className = "w-fit",
}: SeasonalAccessoryProps) {
  const season = useSeasonalTheme();

  return (
    <div className={`relative ${className}`}>
      {children}
      {season && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute z-20 drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] ${PLACEMENT[size][corner]}`}
        >
          {/* O gorro e desenhado com o pompom para a direita: espelha no canto esquerdo. */}
          <span className={`block h-full w-full ${corner === "left" ? "-scale-x-100" : ""}`}>
            {season === "christmas" ? <SantaHat /> : <ChampagneToast />}
          </span>
        </span>
      )}
    </div>
  );
}

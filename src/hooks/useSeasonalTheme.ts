import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  getActiveSeason,
  parseSeasonPreview,
  Season,
} from "../lib/seasonalTheme";
import { useShopSettings } from "./useShopSettings";

/** De quanto em quanto tempo a data e reavaliada (o painel fica aberto por dias). */
const RECHECK_INTERVAL_MS = 60_000;

function useCurrentDate(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}

/**
 * Tema sazonal que deve aparecer agora (`null` = site normal).
 * Regra do calendario em `src/lib/seasonalTheme.ts`.
 */
export function useSeasonalTheme(): Season | null {
  const { christmasThemeEnabled, newYearThemeEnabled, loading } =
    useShopSettings();
  const { search } = useLocation();
  const now = useCurrentDate(RECHECK_INTERVAL_MS);

  const preview = parseSeasonPreview(search);
  if (preview) return preview;

  // Espera as configuracoes para nao piscar um tema que esta desligado.
  if (loading) return null;

  return getActiveSeason(now, {
    christmasEnabled: christmasThemeEnabled,
    newYearEnabled: newYearThemeEnabled,
  });
}

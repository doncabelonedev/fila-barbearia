/**
 * Temas sazonais de fim de ano: regras puras de calendario.
 *
 *   Natal    -> 18/12 00h ate 25/12 23h  (neve + gorro natalino)
 *   Ano Novo -> 26/12 00h ate 01/01 23h  (fogos + champanhe)
 *
 * Fora desses periodos o site fica normal. Os limites sao calculados para
 * qualquer ano, no horario local do aparelho. Cada tema pode ser desligado
 * nas Configuracoes do painel (`shop_settings.*_theme_enabled`).
 *
 * Este modulo nao conhece React nem Supabase de proposito.
 */

export type Season = "christmas" | "newYear";

export interface SeasonToggles {
  christmasEnabled: boolean;
  newYearEnabled: boolean;
}

const JANUARY = 0;
const DECEMBER = 11;

const CHRISTMAS_DAY = 25;
/** O Natal comeca 1 semana antes do dia 25. */
const CHRISTMAS_START_DAY = CHRISTMAS_DAY - 7;
const NEW_YEAR_START_DAY = CHRISTMAS_DAY + 1;
/** Hora (exclusiva) em que o ultimo dia de cada tema se encerra. */
const LAST_DAY_END_HOUR = 23;

/** Texto dos periodos, exibido nas Configuracoes. */
export const SEASON_PERIOD_LABELS: Record<Season, string> = {
  christmas: `${CHRISTMAS_START_DAY}/12 a ${CHRISTMAS_DAY}/12 às ${LAST_DAY_END_HOUR}h`,
  newYear: `${NEW_YEAR_START_DAY}/12 a 01/01 às ${LAST_DAY_END_HOUR}h`,
};

/** Tema do calendario para o instante informado, sem olhar as configuracoes. */
export function getSeasonAt(date: Date): Season | null {
  const month = date.getMonth();
  const day = date.getDate();
  const beforeEndHour = date.getHours() < LAST_DAY_END_HOUR;

  if (month === DECEMBER) {
    if (day >= CHRISTMAS_START_DAY && day < CHRISTMAS_DAY) return "christmas";
    if (day === CHRISTMAS_DAY) return beforeEndHour ? "christmas" : null;
    if (day >= NEW_YEAR_START_DAY) return "newYear";
    return null;
  }

  if (month === JANUARY && day === 1 && beforeEndHour) return "newYear";

  return null;
}

/** Tema que deve aparecer agora: o do calendario, se estiver ligado. */
export function getActiveSeason(
  date: Date,
  toggles: SeasonToggles,
): Season | null {
  const season = getSeasonAt(date);
  if (season === "christmas" && !toggles.christmasEnabled) return null;
  if (season === "newYear" && !toggles.newYearEnabled) return null;
  return season;
}

const PREVIEW_PARAM = "tema";
const PREVIEW_VALUES: Record<string, Season> = {
  natal: "christmas",
  "ano-novo": "newYear",
};

/**
 * Pre-visualizacao fora do periodo: `?tema=natal` ou `?tema=ano-novo` na URL
 * forca o tema, ignorando data e configuracoes.
 */
export function parseSeasonPreview(search: string): Season | null {
  const value = new URLSearchParams(search).get(PREVIEW_PARAM);
  return (value && PREVIEW_VALUES[value]) || null;
}

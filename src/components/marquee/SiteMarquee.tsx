import { useLocation } from "react-router-dom";
import { useShopSettings } from "../../hooks/useShopSettings";
import MarqueeBanner from "./MarqueeBanner";

/** So nas telas do cliente: o painel ja tem cabecalho fixo no topo. */
const ROUTES_WITH_MARQUEE = ["/", "/queue", "/in-service"];

/**
 * Letreiro fixo no topo ao rolar a pagina. Fica acima da neve/fogos (z-40) e
 * abaixo dos modais (z-50).
 */
export default function SiteMarquee() {
  const { marquee } = useShopSettings();
  const { pathname } = useLocation();
  const text = marquee.text.trim();

  if (!marquee.enabled || !text) return null;
  if (!ROUTES_WITH_MARQUEE.includes(pathname)) return null;

  return (
    <div className="sticky top-0 z-[45]">
      <MarqueeBanner text={text} color={marquee.color} />
    </div>
  );
}

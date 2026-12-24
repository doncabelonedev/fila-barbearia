import React, {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
  useLayoutEffect,
} from "react";
import { DEFAULT_MARQUEE, mapMarqueeRow, MarqueeConfig } from "../lib/marquee";
import { supabase } from "../lib/supabase";

interface ShopSettingsContextType {
  theme: "light" | "dark";
  shopName: string;
  logoUrl: string | null;
  webhookUrl: string | null;
  campaignWebhookUrl: string | null;
  trackingUrlBase: string | null;
  baseQueueTime: number | null;
  isLunchPaused: boolean;
  isPreOpening: boolean;
  whatsappNumber: string | null;
  christmasThemeEnabled: boolean;
  newYearThemeEnabled: boolean;
  marquee: MarqueeConfig;
  loading: boolean;
  setTheme: (theme: "light" | "dark") => void;
}

const ShopSettingsContext = createContext<ShopSettingsContextType | undefined>(
  undefined,
);

const SETTINGS_COLUMNS =
  "theme, shop_name, logo_url, whatsapp_number, webhook_url, campaign_webhook_url, tracking_url_base, base_queue_time, is_lunch_paused, is_pre_opening, christmas_theme_enabled, new_year_theme_enabled, marquee_enabled, marquee_text, marquee_color";

/**
 * Converte a linha de `shop_settings` no estado do contexto e guarda no
 * localStorage o que precisa aparecer antes do banco responder.
 * Usado tanto na carga inicial quanto no realtime.
 */
function mapSettingsRow(row: any) {
  const theme: "light" | "dark" = row.theme || "dark";
  const shopName: string = row.shop_name || "BarberQueue";
  const logoUrl: string | null = row.logo_url;

  localStorage.setItem("barber_theme", theme);
  localStorage.setItem("barber_shop_name", shopName);
  if (logoUrl) localStorage.setItem("barber_logo_url", logoUrl);

  return {
    theme,
    shopName,
    logoUrl,
    webhookUrl: row.webhook_url,
    campaignWebhookUrl: row.campaign_webhook_url,
    trackingUrlBase: row.tracking_url_base,
    baseQueueTime: row.base_queue_time,
    isLunchPaused: row.is_lunch_paused ?? false,
    isPreOpening: row.is_pre_opening ?? false,
    whatsappNumber: row.whatsapp_number,
    christmasThemeEnabled: row.christmas_theme_enabled ?? true,
    newYearThemeEnabled: row.new_year_theme_enabled ?? true,
    marquee: mapMarqueeRow(row),
    loading: false,
  };
}

export function useShopSettingsHook() {
  const getInitialTheme = () => {
    try {
      const stored = localStorage.getItem("barber_theme");
      if (stored === "dark" || stored === "light") return stored;
    } catch (e) {}
    return "dark";
  };

  const getInitialShopName = () => {
    try {
      const stored = localStorage.getItem("barber_shop_name");
      if (stored) return stored;
    } catch (e) {}
    return "BarberQueue";
  };

  const getInitialLogoUrl = () => {
    try {
      const stored = localStorage.getItem("barber_logo_url");
      if (stored) return stored;
    } catch (e) {}
    return null;
  };

  const [settings, setSettings] = useState({
    theme: getInitialTheme() as "light" | "dark",
    shopName: getInitialShopName(),
    logoUrl: getInitialLogoUrl(),
    webhookUrl: null as string | null,
    campaignWebhookUrl: null as string | null,
    trackingUrlBase: null as string | null,
    baseQueueTime: null as number | null,
    isLunchPaused: false,
    isPreOpening: false,
    whatsappNumber: null as string | null,
    christmasThemeEnabled: true,
    newYearThemeEnabled: true,
    marquee: DEFAULT_MARQUEE,
    loading: true,
  });

  const setTheme = (theme: "light" | "dark") => {
    localStorage.setItem("barber_theme", theme);
    setSettings((prev) => ({ ...prev, theme }));
  };

  useEffect(() => {
    async function fetchSettings() {
      const { data } = await supabase
        .from("shop_settings")
        .select(SETTINGS_COLUMNS)
        .limit(1)
        .maybeSingle();
      if (data) {
        setSettings(mapSettingsRow(data));
      } else {
        setSettings((prev) => ({ ...prev, loading: false }));
      }
    }

    fetchSettings();

    const channel = supabase
      .channel("shop_settings_updates")
      .on(
        "postgres_changes",
        { event: "*", table: "shop_settings" },
        (payload: any) => {
          if (payload.new) setSettings(mapSettingsRow(payload.new));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useLayoutEffect(() => {
    if (settings.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [settings.theme]);

  return { ...settings, setTheme };
}

export function ShopSettingsProvider({ children }: { children: ReactNode }) {
  const settings = useShopSettingsHook();

  return (
    <ShopSettingsContext.Provider value={settings}>
      {children}
    </ShopSettingsContext.Provider>
  );
}

export function useShopSettings() {
  const context = useContext(ShopSettingsContext);
  if (context === undefined) {
    // Return default if not within provider (useful for SSR or tests)
    return {
      theme: "dark" as "light" | "dark",
      shopName: "BarberQueue",
      logoUrl: null as string | null,
      webhookUrl: null as string | null,
      campaignWebhookUrl: null as string | null,
      trackingUrlBase: null as string | null,
      baseQueueTime: null as number | null,
      isLunchPaused: false,
      isPreOpening: false,
      whatsappNumber: null as string | null,
      christmasThemeEnabled: true,
      newYearThemeEnabled: true,
      marquee: DEFAULT_MARQUEE,
      loading: false,
      setTheme: () => {},
    };
  }
  return context;
}

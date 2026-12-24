import { Megaphone } from "lucide-react";
import {
  MARQUEE_COLORS,
  MARQUEE_MAX_LENGTH,
  MarqueeColor,
  MarqueeConfig,
} from "../../lib/marquee";
import SettingToggle from "../admin/SettingToggle";
import MarqueeBanner from "./MarqueeBanner";

interface MarqueeSettingsProps {
  value: MarqueeConfig;
  onChange: (value: MarqueeConfig) => void;
}

/** Secao "Letreiro" das Configuracoes. Quem salva e a tela, no botao do topo. */
export default function MarqueeSettings({
  value,
  onChange,
}: MarqueeSettingsProps) {
  const update = (changes: Partial<MarqueeConfig>) =>
    onChange({ ...value, ...changes });
  const previewText = value.text.trim();

  return (
    <section className="space-y-4">
      <div className="flex items-center space-x-2">
        <Megaphone className="h-6 w-6 text-emerald-600" />
        <h2 className="text-xl font-bold text-white">Letreiro</h2>
      </div>
      <div className="rounded-2xl bg-neutral-900 p-6 shadow-sm border border-neutral-800 space-y-4">
        <SettingToggle
          title="Mostrar letreiro"
          description="Aviso passando no topo das telas do cliente, sempre visível ao rolar a página."
          checked={value.enabled}
          onChange={(enabled) => update({ enabled })}
        />

        <div>
          <label
            htmlFor="marqueeText"
            className="block text-sm font-bold text-neutral-300 mb-1"
          >
            Texto
          </label>
          <input
            id="marqueeText"
            type="text"
            value={value.text}
            maxLength={MARQUEE_MAX_LENGTH}
            onChange={(e) => update({ text: e.target.value })}
            placeholder="Ex: 🎄 Dia 24/12: das 08h às 14h • Dia 25/12: Fechado"
            className="w-full rounded-xl border border-neutral-700 bg-neutral-800 px-4 py-3 text-lg text-white outline-none focus:border-emerald-500 transition-all"
          />
          <p className="mt-2 text-xs text-neutral-500">
            {value.enabled && !previewText
              ? "Escreva um texto: sem ele o letreiro não aparece."
              : `${value.text.length}/${MARQUEE_MAX_LENGTH} caracteres`}
          </p>
        </div>

        <fieldset>
          <legend className="text-sm font-bold text-neutral-300 mb-2">
            Cor
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(MARQUEE_COLORS) as MarqueeColor[]).map((color) => (
              <label
                key={color}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-800 px-3 py-3 text-sm font-medium text-neutral-300 has-checked:border-white has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-emerald-500"
              >
                <input
                  type="radio"
                  name="marqueeColor"
                  checked={value.color === color}
                  onChange={() => update({ color })}
                  className="sr-only"
                />
                <span
                  className={`h-4 w-4 shrink-0 rounded-full ${MARQUEE_COLORS[color].swatch}`}
                />
                {MARQUEE_COLORS[color].label}
              </label>
            ))}
          </div>
        </fieldset>

        {previewText && (
          <div>
            <p className="text-sm font-bold text-neutral-300 mb-2">Prévia</p>
            <MarqueeBanner text={previewText} color={value.color} />
          </div>
        )}
      </div>
    </section>
  );
}

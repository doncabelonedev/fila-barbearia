/** Linha de Configuracoes com titulo, descricao e liga/desliga. */
export default function SettingToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <div>
        <p className="text-sm font-bold text-neutral-300">{title}</p>
        <p className="text-xs text-neutral-500">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 rounded border-neutral-700 text-emerald-600 focus:ring-emerald-500 bg-neutral-800"
      />
    </label>
  );
}

import { STAFF_PERMISSION_OPTIONS } from "./staff-permissions";

export function StaffPermissionsPicker({
  value,
  onChange,
  compact = false,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  compact?: boolean;
}) {
  const toggle = (key: string) => {
    onChange(value.includes(key) ? value.filter((x) => x !== key) : [...value, key]);
  };

  return (
    <div className={compact ? "flex flex-wrap gap-1.5" : "flex flex-wrap gap-2"}>
      {STAFF_PERMISSION_OPTIONS.map((p) => {
        const on = value.includes(p.key);
        return (
          <button
            key={p.key}
            type="button"
            onClick={() => toggle(p.key)}
            className={`${compact ? "px-2.5 py-1 text-[10px]" : "px-3 py-1.5 text-xs"} rounded-full font-extrabold press-scale transition ${
              on ? "bg-primary text-primary-foreground shadow-glow" : "bg-secondary text-secondary-foreground"
            }`}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

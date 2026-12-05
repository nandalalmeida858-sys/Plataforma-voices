import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../contexts/ThemeContext';

interface ThemeSelectorProps {
  compact?: boolean;
  className?: string;
}

const OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  shortLabel: string;
  icon: typeof Monitor;
}> = [
  { id: 'auto', label: 'Automático (sistema)', shortLabel: 'Auto', icon: Monitor },
  { id: 'light', label: 'Tema claro', shortLabel: 'Claro', icon: Sun },
  { id: 'dark', label: 'Tema escuro', shortLabel: 'Escuro', icon: Moon },
];

export function ThemeSelector({ compact = false, className = '' }: ThemeSelectorProps) {
  const { preference, resolvedTheme, setPreference } = useTheme();

  return (
    <div
      role="group"
      aria-label="Aparência do site"
      className={`inline-flex items-center p-1 rounded-lg bg-surface-container border border-outline-variant/60 ${className}`}
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            title={
              opt.id === 'auto'
                ? `Automático (atual: ${resolvedTheme === 'dark' ? 'escuro' : 'claro'})`
                : opt.label
            }
            onClick={() => setPreference(opt.id)}
            className={
              active
                ? 'inline-flex items-center justify-center gap-1.5 min-h-9 px-2.5 py-1 rounded-md bg-primary text-on-primary font-label text-label-sm shadow-sm transition-colors whitespace-nowrap'
                : 'inline-flex items-center justify-center gap-1.5 min-h-9 px-2.5 py-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high font-label text-label-sm transition-colors whitespace-nowrap'
            }
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!compact ? (
              <span>{opt.id === 'auto' ? 'Automático' : opt.shortLabel}</span>
            ) : (
              <span className="sr-only sm:not-sr-only">{opt.shortLabel}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

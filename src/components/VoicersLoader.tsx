interface VoicersLoaderProps {
  label?: string;
  subtitle?: string;
  compact?: boolean;
}

export function VoicersLoader({
  label = 'Carregando...',
  subtitle,
  compact = false,
}: VoicersLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        compact
          ? 'flex items-center gap-3.5 py-1'
          : 'flex items-center gap-4'
      }
    >
      <div className="voicers-loader" aria-hidden="true">
        <span className="voicers-loader__ball" />
        <span className="voicers-loader__bar" />
        <span className="voicers-loader__bar" />
        <span className="voicers-loader__bar" />
        <span className="voicers-loader__bar" />
        <span className="voicers-loader__bar" />
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="font-title text-title-md text-on-surface">
          {label}
        </span>
        {subtitle && (
          <span className="font-body text-body-md text-on-surface-variant">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

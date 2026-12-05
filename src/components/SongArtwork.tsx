import { AudioLines } from 'lucide-react';

interface SongArtworkProps {
  size?: 'sm' | 'md' | 'lg';
  title?: string;
}

export function SongArtwork({ size = 'md', title }: SongArtworkProps) {
  const dimensions =
    size === 'lg'
      ? 'w-20 h-20 lg:w-24 lg:h-24 rounded-xl'
      : size === 'sm'
        ? 'w-14 h-14 rounded-lg'
        : 'w-16 h-16 rounded-lg';

  const iconSize = size === 'lg' ? 'w-9 h-9' : size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';

  return (
    <div
      aria-label={title ? `Arte da música ${title}` : undefined}
      aria-hidden={title ? undefined : true}
      className={`${dimensions} relative overflow-hidden shrink-0 border border-primary/30 flex items-center justify-center text-white shadow-md`}
      style={{
        backgroundImage:
          'linear-gradient(135deg, #1D63FF 0%, #FF5722 62%, #FF9100 100%)',
      }}
    >
      {/* Ondas abstratas sutis ao fundo */}
      <svg
        aria-hidden="true"
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
      >
        <path
          d="M0 44 C14 34, 24 54, 38 42 C50 32, 56 46, 64 38"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M0 24 C16 14, 28 32, 44 20 C54 14, 60 22, 64 18"
          stroke="#FFE0B2"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
      <AudioLines className={`${iconSize} relative z-10 drop-shadow-sm`} aria-hidden="true" />
    </div>
  );
}

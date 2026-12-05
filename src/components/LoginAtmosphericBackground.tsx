export function LoginAtmosphericBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden opacity-[0.12]"
    >
      {/* Ondas sonoras suaves ao fundo da entrada */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="w-full h-full"
        fill="none"
      >
        <defs>
          <linearGradient id="voicersLoginWave" x1="0" y1="0" x2="1440" y2="900" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D63FF" />
            <stop offset="55%" stopColor="#FF5722" />
            <stop offset="100%" stopColor="#FF9100" />
          </linearGradient>
        </defs>
        <path
          d="M-60 250 C200 120, 460 360, 740 230 C1020 100, 1260 320, 1520 190"
          stroke="url(#voicersLoginWave)"
          strokeWidth="3"
        />
        <path
          d="M-60 310 C240 420, 500 170, 780 300 C1060 430, 1280 200, 1520 320"
          stroke="#1D63FF"
          strokeWidth="2.2"
        />
        <path
          d="M-60 640 C220 520, 480 740, 760 610 C1040 480, 1260 700, 1520 570"
          stroke="url(#voicersLoginWave)"
          strokeWidth="2.6"
        />
        <path
          d="M-60 710 C260 800, 520 580, 820 710 C1100 820, 1300 610, 1520 720"
          stroke="#FF5722"
          strokeWidth="1.8"
        />
      </svg>

      {/* Silhueta sutil de microfone vocal */}
      <svg
        width="288"
        height="384"
        viewBox="0 0 240 320"
        fill="none"
        className="hidden sm:block absolute -right-8 bottom-6 w-72 h-96 text-primary"
      >
        <rect
          x="74"
          y="24"
          width="92"
          height="148"
          rx="46"
          stroke="url(#voicersLoginWave)"
          strokeWidth="4"
        />
        <line x1="94" y1="70" x2="146" y2="70" stroke="#1D63FF" strokeWidth="3" strokeLinecap="round" />
        <line x1="94" y1="96" x2="146" y2="96" stroke="#FF5722" strokeWidth="3" strokeLinecap="round" />
        <line x1="94" y1="122" x2="146" y2="122" stroke="#FF9100" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M44 134 C44 182, 78 214, 120 214 C162 214, 196 182, 196 134"
          stroke="url(#voicersLoginWave)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line x1="120" y1="214" x2="120" y2="282" stroke="#1D63FF" strokeWidth="4" strokeLinecap="round" />
        <line x1="78" y1="282" x2="162" y2="282" stroke="#FF5722" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

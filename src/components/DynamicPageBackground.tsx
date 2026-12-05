export function DynamicPageBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      {/* Modo Claro: linhas fluidas de ondas sonoras */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="w-[106%] h-full -ml-[3%] opacity-[0.14] dark:hidden voicers-bg-animate"
        fill="none"
      >
        <defs>
          <linearGradient id="voicersLightWave1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D63FF" />
            <stop offset="55%" stopColor="#FF5722" />
            <stop offset="100%" stopColor="#FF9100" />
          </linearGradient>
          <linearGradient id="voicersLightWave2" x1="1440" y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9100" />
            <stop offset="50%" stopColor="#1D63FF" />
            <stop offset="100%" stopColor="#FF5722" />
          </linearGradient>
        </defs>
        <path
          d="M-60 220 C240 120, 480 320, 780 210 C1080 100, 1260 290, 1520 180"
          stroke="url(#voicersLightWave1)"
          strokeWidth="2.5"
        />
        <path
          d="M-60 260 C260 350, 520 150, 820 260 C1120 370, 1280 180, 1520 270"
          stroke="url(#voicersLightWave2)"
          strokeWidth="2"
        />
        <path
          d="M-60 560 C220 460, 500 660, 760 540 C1040 420, 1240 620, 1520 510"
          stroke="url(#voicersLightWave1)"
          strokeWidth="2.2"
        />
        <path
          d="M-60 610 C280 700, 540 500, 860 620 C1140 720, 1300 540, 1520 630"
          stroke="#1D63FF"
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        <path
          d="M-60 770 C300 690, 620 840, 920 750 C1180 675, 1340 810, 1520 740"
          stroke="#FF5722"
          strokeWidth="1.6"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Modo Escuro: curvas topográficas sutis */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="hidden dark:block w-[106%] h-full -ml-[3%] opacity-[0.16] voicers-bg-animate"
        fill="none"
      >
        <defs>
          <linearGradient id="voicersDarkTopo1" x1="0" y1="0" x2="1440" y2="900" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D63FF" />
            <stop offset="55%" stopColor="#FF5722" />
            <stop offset="100%" stopColor="#FF9100" />
          </linearGradient>
        </defs>
        <path
          d="M-120 180 C160 40, 420 60, 580 210 C740 360, 980 340, 1180 190 C1340 70, 1440 130, 1560 220"
          stroke="url(#voicersDarkTopo1)"
          strokeWidth="1.8"
        />
        <path
          d="M-100 240 C190 95, 430 120, 600 265 C770 410, 1000 390, 1210 245 C1360 140, 1460 195, 1560 280"
          stroke="#1D63FF"
          strokeWidth="1.4"
          strokeOpacity="0.8"
        />
        <path
          d="M-80 300 C220 155, 440 180, 620 320 C800 460, 1020 440, 1240 300 C1380 210, 1480 255, 1560 340"
          stroke="#FF5722"
          strokeWidth="1.2"
          strokeOpacity="0.7"
        />
        <path
          d="M-100 620 C140 520, 380 560, 540 700 C720 850, 1020 820, 1240 650 C1380 545, 1480 590, 1560 660"
          stroke="url(#voicersDarkTopo1)"
          strokeWidth="1.8"
        />
        <path
          d="M-80 685 C170 590, 400 625, 565 760 C750 905, 1040 875, 1270 715 C1400 620, 1495 660, 1560 725"
          stroke="#FF9100"
          strokeWidth="1.3"
          strokeOpacity="0.65"
        />
      </svg>
    </div>
  );
}

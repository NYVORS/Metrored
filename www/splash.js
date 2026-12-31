// Pantalla de carga NYVORS (MetroRed Rioverde). Se quita sola al terminar.
    (function () {
      'use strict';

      const TOTAL_DURATION = 3000; // 3.0 s: Día → Atardecer → Noche
      const FADE_MS = 360;
      const REDUCED_HOLD_MS = 800;  // con "reducir movimiento": imagen fija y breve
      const FAILSAFE_MS = 8000;     // el splash nunca se queda pegado

      document.body.insertAdjacentHTML('afterbegin', `<div id="nyvors-splash" role="status" aria-live="polite" aria-label="Cargando MetroRed Rioverde">

    <section class="sky-stage">
      <header class="brand-header">
        <h1 class="brand-title">NYVORS</h1>
        <p class="brand-subtitle">MetroRed Rioverde</p>
      </header>

      <div class="celestial-layer" aria-hidden="true">
        <div id="stars-layer" class="stars-layer"></div>

        <svg id="cloud-1" class="cloud" style="top: 38%; left: 10%;" viewBox="0 0 120 32">
          <path d="M12 26 H104 Q112 26 112 20 Q112 14 102 14 Q98 6 84 8 Q74 2 60 8 Q48 4 38 11 Q26 10 22 18 Q10 18 12 26 Z" fill="#ffffff" />
        </svg>
        <svg id="cloud-2" class="cloud" style="top: 46%; left: 66%; width: 92px; height: 24px;" viewBox="0 0 120 32">
          <path d="M12 26 H104 Q112 26 112 20 Q112 14 102 14 Q98 6 84 8 Q74 2 60 8 Q48 4 38 11 Q26 10 22 18 Q10 18 12 26 Z" fill="#ffffff" />
        </svg>

        <div id="sun-orb" style="left: 18%; top: 38%;"></div>

        <div id="moon-orb" style="left: 24%; top: 88%;">
          <svg viewBox="0 0 64 64" width="100%" height="100%">
            <defs>
              <mask id="moon-cut">
                <rect width="64" height="64" fill="#ffffff" />
                <circle cx="40" cy="24" r="20" fill="#000000" />
              </mask>
            </defs>
            <circle cx="32" cy="32" r="21" fill="#edf4fb" mask="url(#moon-cut)" />
          </svg>
        </div>
      </div>

      <div class="foliage-layer" aria-hidden="true">
        <svg id="foliage-svg" viewBox="0 0 1200 84" preserveAspectRatio="none"></svg>
      </div>
    </section>

    <section class="scene-stage" aria-hidden="true">
      <div class="bridge-anchor">
        <div id="bridge-mover">
          <svg id="bridge-svg" viewBox="0 0 920 290" preserveAspectRatio="xMidYMax meet"></svg>
        </div>
      </div>

      <div id="poles-layer" class="poles-anchor"></div>

      <div class="guardrail-band">
        <div id="rail-posts" class="rail-posts"></div>
        <div class="rail-beam top"></div>
        <div class="rail-beam bot"></div>
      </div>

      <div class="barrier-band">
        <div id="barrier-joints" class="barrier-joints"></div>
      </div>

      <div class="road-band">
        <div class="road-clip">
          <svg class="road-grain" viewBox="0 0 400 120" preserveAspectRatio="none">
            <defs>
              <filter id="asphalt-noise" x="0%" y="0%" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" result="n" />
                <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.14 0" in="n" />
              </filter>
            </defs>
            <rect width="400" height="120" filter="url(#asphalt-noise)" />
          </svg>
          <div id="truss-shadows" class="truss-shadows"></div>
          <div class="road-ao"></div>
          <div id="road-dashes" class="road-dashes"></div>
        </div>

        <div class="bus-anchor">
          <div id="bus-mover" class="bus-mover">
            <div class="bus-slot">
              <svg id="bus-svg" viewBox="0 0 720 212" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <filter id="blur-penumbra" x="-15%" y="-60%" width="130%" height="220%">
                    <feGaussianBlur stdDeviation="6.5" />
                  </filter>
                  <filter id="blur-contact" x="-15%" y="-60%" width="130%" height="220%">
                    <feGaussianBlur stdDeviation="2.2" />
                  </filter>
                  <filter id="blur-beam" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="8" />
                  </filter>

                  <linearGradient id="body-white" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f4f6f2" />
                    <stop offset="68%" stop-color="#eceee9" />
                    <stop offset="100%" stop-color="#d4d9d3" />
                  </linearGradient>

                  <linearGradient id="roof-white" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f8faf7" />
                    <stop offset="100%" stop-color="#e3e7e2" />
                  </linearGradient>

                  <linearGradient id="green-wrap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0d6e43" />
                    <stop offset="55%" stop-color="#117a4d" />
                    <stop offset="100%" stop-color="#138755" />
                  </linearGradient>

                  <linearGradient id="driver-glass" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#22302e" />
                    <stop offset="52%" stop-color="#111918" />
                    <stop offset="100%" stop-color="#0a0f0e" />
                  </linearGradient>

                  <pattern id="pat-perf" width="5" height="5" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="0.65" fill="#042917" fill-opacity="0.30" />
                  </pattern>

                  <pattern id="pat-apoyo" width="40" height="10" patternUnits="userSpaceOnUse">
                    <text x="1" y="7.5" fill="#63d69b" fill-opacity="0.22" font-family="Arial, sans-serif" font-weight="800" font-size="6.0" letter-spacing="0.35">APOYO</text>
                  </pattern>

                  <pattern id="pat-diamonds" width="18" height="18" patternUnits="userSpaceOnUse">
                    <path d="M0 9 L9 0 L18 9 L9 18 Z" fill="none" stroke="#c8cec6" stroke-opacity="0.52" stroke-width="0.9" />
                    <circle cx="9" cy="9" r="1.5" fill="none" stroke="#c8cec6" stroke-opacity="0.42" stroke-width="0.7" />
                  </pattern>
                  <linearGradient id="diamonds-fade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="rgba(255,255,255,1)" />
                    <stop offset="72%" stop-color="rgba(255,255,255,0.45)" />
                    <stop offset="100%" stop-color="rgba(255,255,255,0)" />
                  </linearGradient>
                  <mask id="mask-diamonds">
                    <rect x="220" y="112" width="462" height="44" fill="url(#diamonds-fade)" />
                  </mask>

                  <linearGradient id="sheen-sweep" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="rgba(255,244,214,0)" />
                    <stop offset="50%" stop-color="rgba(255,244,214,0.24)" />
                    <stop offset="100%" stop-color="rgba(255,244,214,0)" />
                  </linearGradient>

                  <linearGradient id="headlight-beam" x1="1" y1="0.46" x2="0" y2="0.54">
                    <stop offset="0%" stop-color="rgba(255, 240, 206, 0.52)" />
                    <stop offset="52%" stop-color="rgba(255, 232, 186, 0.16)" />
                    <stop offset="100%" stop-color="rgba(255, 224, 170, 0)" />
                  </linearGradient>

                  <radialGradient id="tire-grad" cx="50%" cy="42%" r="54%">
                    <stop offset="0%" stop-color="#313635" />
                    <stop offset="76%" stop-color="#171b1a" />
                    <stop offset="100%" stop-color="#0d100f" />
                  </radialGradient>

                  <radialGradient id="rim-convex" cx="44%" cy="38%" r="58%">
                    <stop offset="0%" stop-color="#f2f5f3" />
                    <stop offset="38%" stop-color="#d4dad7" />
                    <stop offset="72%" stop-color="#a8b1ad" />
                    <stop offset="94%" stop-color="#79827e" />
                    <stop offset="100%" stop-color="#5d6562" />
                  </radialGradient>

                  <radialGradient id="rim-concave" cx="50%" cy="50%" r="54%">
                    <stop offset="0%" stop-color="#202625" />
                    <stop offset="32%" stop-color="#141817" />
                    <stop offset="58%" stop-color="#4e5653" />
                    <stop offset="80%" stop-color="#9ca5a1" />
                    <stop offset="95%" stop-color="#c6cdca" />
                    <stop offset="100%" stop-color="#87908c" />
                  </radialGradient>

                  <linearGradient id="rim-sheen-fixed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="rgba(255,255,255,0.26)" />
                    <stop offset="48%" stop-color="rgba(255,255,255,0)" />
                    <stop offset="100%" stop-color="rgba(0,0,0,0.24)" />
                  </linearGradient>

                  <clipPath id="clip-bus">
                    <path d="M 52 26 L 674 26 Q 684 26 684 36 L 684 162 Q 684 168 676 168 L 551 168 A 33 33 0 0 0 485 168 L 211 168 A 33 33 0 0 0 145 168 L 52 168 Q 38 168 37 152 L 36 128 L 38 46 Q 40 26 52 26 Z" />
                  </clipPath>
                </defs>

                <g id="bus-shadows">
                  <ellipse id="shadow-penumbra" cx="364" cy="197" rx="328" ry="11" fill="rgba(0,0,0,0.26)" filter="url(#blur-penumbra)" />
                  <ellipse cx="360" cy="194.5" rx="316" ry="5" fill="rgba(0,0,0,0.44)" filter="url(#blur-contact)" />
                  <ellipse cx="178" cy="194.5" rx="30" ry="3.5" fill="rgba(0,0,0,0.72)" />
                  <ellipse cx="518" cy="194.5" rx="30" ry="3.5" fill="rgba(0,0,0,0.72)" />
                </g>

                <g id="bus-night-lights" opacity="0">
                  <polygon points="38,140 -145,124 -145,204 38,154" fill="url(#headlight-beam)" filter="url(#blur-beam)" />
                  <ellipse cx="696" cy="142" rx="14" ry="22" fill="rgba(218, 44, 48, 0.34)" filter="url(#blur-penumbra)" />
                </g>

                <g id="bus-chassis">
                  <g>
                    <rect x="185" y="14" width="300" height="13" rx="5" fill="url(#roof-white)" stroke="rgba(24,42,34,0.14)" stroke-width="0.8" />
                    <rect x="189" y="25" width="292" height="2.4" fill="rgba(0,0,0,0.12)" />
                    <line x1="210" y1="19" x2="296" y2="19" stroke="rgba(30,42,38,0.22)" stroke-width="1" />
                    <line x1="210" y1="22" x2="296" y2="22" stroke="rgba(30,42,38,0.22)" stroke-width="1" />
                    <line x1="376" y1="19" x2="462" y2="19" stroke="rgba(30,42,38,0.22)" stroke-width="1" />
                    <line x1="376" y1="22" x2="462" y2="22" stroke="rgba(30,42,38,0.22)" stroke-width="1" />
                  </g>

                  <path d="M 52 26
                           L 674 26
                           Q 684 26 684 36
                           L 684 162
                           Q 684 168 676 168
                           L 551 168
                           A 33 33 0 0 0 485 168
                           L 211 168
                           A 33 33 0 0 0 145 168
                           L 52 168
                           Q 38 168 37 152
                           L 36 128
                           L 38 46
                           Q 40 26 52 26 Z"
                        fill="url(#body-white)" />

                  <path d="M 145 168 A 33 33 0 0 1 211 168 Z" fill="#0d1110" />
                  <path d="M 485 168 A 33 33 0 0 1 551 168 Z" fill="#0d1110" />

                  <rect x="220" y="112" width="462" height="44" fill="url(#pat-diamonds)" mask="url(#mask-diamonds)" />

                  <path d="M 52 26 L 674 26 Q 684 26 684 34 L 684 38 L 46 38 Q 47 29 52 26 Z" fill="url(#roof-white)" />
                  <circle cx="64" cy="31" r="2.2" fill="#e68a2e" />
                  <circle cx="356" cy="31" r="2.2" fill="#e68a2e" />
                  <circle cx="658" cy="31" r="2.2" fill="#e68a2e" />

                  <rect x="44" y="34" width="640" height="8" fill="#101514" />
                  <text x="64" y="40.3" fill="#f3f6f4" font-family="Arial, sans-serif" font-weight="700" font-size="6.4" letter-spacing="0.45">BRT039</text>

                  <path d="M 52 26 Q 40 26 38 46 L 36 128 L 42 128 L 44 48 Q 45 33 55 33 Z" fill="#101514" />
                  <path d="M 44 44 L 50 44 L 46 108 L 40 108 Z" fill="url(#driver-glass)" />
                  <g stroke="#0a0e0d" stroke-width="1.6" stroke-linecap="round">
                    <line x1="41" y1="106" x2="45" y2="62" />
                    <line x1="43.5" y1="106" x2="46.5" y2="66" stroke-width="1" />
                  </g>

                  <rect x="50" y="42" width="170" height="66" rx="2" fill="url(#driver-glass)" stroke="#1e2725" stroke-width="1" />
                  <rect id="cabin-glow-driver" x="51" y="43" width="168" height="64" fill="rgba(255, 224, 168, 0.24)" opacity="0" />
                  <path d="M 54 108 L 66 91 L 88 91 L 96 108 Z" fill="#182120" />
                  <line x1="78" y1="94" x2="90" y2="80" stroke="#283432" stroke-width="2.5" stroke-linecap="round" />
                  <rect x="128" y="68" width="14" height="32" rx="4" fill="#182120" />
                  <line x1="118" y1="42" x2="118" y2="108" stroke="#1b2321" stroke-width="2.2" />
                  <line x1="50" y1="92" x2="220" y2="92" stroke="#18201e" stroke-width="1.5" />
                  <polygon points="58,43 92,43 72,107 52,107" fill="rgba(235,244,244,0.08)" />

                  <path d="M 38 108 L 226 108 L 220 120 Q 204 142 162 146 L 38 146 Z" fill="#101514" />
                  <text x="64" y="125" fill="#d0d6d3" font-family="Arial, sans-serif" font-weight="700" font-size="6.4" letter-spacing="0.9">YUTONG</text>

                  <circle cx="48" cy="134" r="4.2" fill="#1c7ed6" />
                  <circle cx="48" cy="132" r="1.1" fill="#ffffff" />
                  <path d="M 46.8 134.2 L 49.4 134.2 L 49.8 136.4" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round" />

                  <path d="M 36 140 L 54 142 Q 58 144 56 150 Q 53 154 37 154 Z" fill="#cfd6d4" stroke="#7d8683" stroke-width="0.7" />
                  <path d="M 37 142 L 50 144 Q 52 146 50 150 L 37 151 Z" fill="#f3f7f5" />

                  <ellipse cx="118" cy="152" rx="4.2" ry="2.2" fill="#e68a2e" />
                  <ellipse cx="348" cy="152" rx="4.2" ry="2.2" fill="#e68a2e" />
                  <ellipse cx="606" cy="152" rx="4.2" ry="2.2" fill="#e68a2e" />

                  <rect x="226" y="40" width="456" height="73" fill="url(#green-wrap)" />
                  <rect id="cabin-glow-side" x="226" y="40" width="456" height="73" fill="rgba(255, 224, 168, 0.14)" opacity="0" />
                  <rect x="226" y="40" width="456" height="73" fill="url(#pat-perf)" />
                  <rect x="228" y="76" width="94" height="36" fill="url(#pat-apoyo)" />
                  <rect x="508" y="40" width="114" height="73" fill="url(#pat-apoyo)" />

                  <g stroke="rgba(6,34,20,0.28)" stroke-width="1.8">
                    <line x1="324" y1="40" x2="324" y2="113" />
                    <line x1="440" y1="40" x2="440" y2="113" />
                    <line x1="504" y1="40" x2="504" y2="113" />
                    <line x1="624" y1="40" x2="624" y2="113" />
                  </g>

                  <g>
                    <rect x="228" y="48" width="92" height="24" rx="2.5" fill="#0d1210" stroke="#26332e" stroke-width="1" />
                    <rect x="230" y="50" width="88" height="20" rx="1.5" fill="#070a09" />
                    <text id="led-route-text"
                          x="274" y="63.6"
                          text-anchor="middle"
                          fill="#f7c85c"
                          font-family="'Courier New', Courier, monospace"
                          font-weight="700"
                          font-size="11.2"
                          letter-spacing="1.0">RIOVERDE</text>
                  </g>

                  <g transform="translate(328, 48)">
                    <text x="54" y="28" text-anchor="middle" fill="#f5f8f6" font-family="Arial Narrow, Arial, sans-serif" font-weight="800" font-size="23.5" letter-spacing="0.4">APOYO</text>
                    <rect x="12" y="33" width="84" height="17" rx="3.5" fill="#0c291b" />
                    <text x="54" y="45" text-anchor="middle" fill="#f3f7f5" font-family="Arial, sans-serif" font-weight="600" font-size="9.6">al Transporte</text>
                  </g>

                  <g id="brt-door">
                    <rect x="442" y="46" width="58" height="118" rx="2" fill="#0c1310" />
                    <rect x="445" y="49" width="25" height="112" fill="#0e6a42" />
                    <rect x="472" y="49" width="25" height="112" fill="#0e6a42" />
                    <rect x="449" y="55" width="17" height="48" rx="1.8" fill="rgba(6,20,14,0.34)" />
                    <rect x="476" y="55" width="17" height="48" rx="1.8" fill="rgba(6,20,14,0.34)" />
                    <line x1="471" y1="46" x2="471" y2="164" stroke="#080c0a" stroke-width="1.8" />
                    <rect x="445" y="158" width="52" height="3.5" fill="#5e6864" />
                  </g>

                  <g transform="translate(508, 48)">
                    <text x="57" y="28" text-anchor="middle" fill="#f5f8f6" font-family="Arial Narrow, Arial, sans-serif" font-weight="800" font-size="23.5" letter-spacing="0.4">APOYO</text>
                    <rect x="14" y="33" width="86" height="17" rx="3.5" fill="#0c291b" />
                    <text x="57" y="45" text-anchor="middle" fill="#f3f7f5" font-family="Arial, sans-serif" font-weight="600" font-size="9.6">al Transporte</text>
                  </g>

                  <g fill="rgba(6, 26, 16, 0.45)">
                    <rect x="630" y="56" width="42" height="3" rx="1" />
                    <rect x="630" y="63" width="42" height="3" rx="1" />
                    <rect x="630" y="70" width="42" height="3" rx="1" />
                    <rect x="630" y="77" width="42" height="3" rx="1" />
                    <rect x="630" y="84" width="42" height="3" rx="1" />
                    <rect x="630" y="91" width="42" height="3" rx="1" />
                  </g>

                  <g transform="translate(232, 130)">
                    <g transform="skewX(-18)">
                      <rect x="2"  y="2" width="4.2" height="18" rx="0.8" fill="#0d8a55" />
                      <rect x="9"  y="2" width="4.2" height="18" rx="0.8" fill="#10a465" />
                      <rect x="16" y="2" width="4.2" height="18" rx="0.8" fill="#0a5436" />
                    </g>
                    <text x="27" y="17.2" font-family="Arial, sans-serif" font-weight="800" font-size="16.5" letter-spacing="0.3">
                      <tspan fill="#0a5436">METRO</tspan><tspan fill="#cf2429">RED</tspan>
                    </text>
                  </g>

                  <g transform="translate(568, 136)" opacity="0.44">
                    <circle cx="0" cy="0" r="7.5" fill="none" stroke="#85928c" stroke-width="1.1" />
                    <circle cx="0" cy="0" r="4.2" fill="none" stroke="#85928c" stroke-width="0.9" />
                    <circle cx="0" cy="0" r="1.5" fill="#85928c" />
                  </g>

                  <g fill="rgba(22, 34, 28, 0.28)">
                    <rect x="630" y="130" width="40" height="2.2" rx="1" />
                    <rect x="630" y="135" width="40" height="2.2" rx="1" />
                    <rect x="630" y="140" width="40" height="2.2" rx="1" />
                    <rect x="630" y="145" width="40" height="2.2" rx="1" />
                  </g>

                  <rect x="674" y="34" width="10" height="134" fill="#121816" />
                  <rect x="678" y="114" width="5.5" height="36" rx="1.2" fill="#cf2429" />

                  <g id="side-mirror">
                    <path d="M 46 38 Q 30 34 28 44 L 28 49" fill="none" stroke="#151b1a" stroke-width="3" stroke-linecap="round" />
                    <rect x="22" y="47" width="12.5" height="33" rx="3" fill="#141a18" stroke="#2c3633" stroke-width="0.8" />
                    <line x1="23" y1="68" x2="33" y2="68" stroke="#090c0b" stroke-width="1" />
                  </g>

                  <line x1="226" y1="113" x2="674" y2="113" stroke="rgba(10,38,24,0.28)" stroke-width="1" />

                  <g clip-path="url(#clip-bus)">
                    <rect id="sheen-bar" x="-140" y="18" width="96" height="162" fill="url(#sheen-sweep)" transform="skewX(-16)" opacity="0" />
                  </g>
                </g>

                <g id="wheel-front" transform="translate(178, 166)">
                  <circle cx="0" cy="0" r="28" fill="url(#tire-grad)" />
                  <circle cx="0" cy="0" r="23" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="0.9" />
                  <g id="rim-front-spin">
                    <circle cx="0" cy="0" r="17" fill="url(#rim-convex)" stroke="#626b67" stroke-width="1" />
                    <g fill="#262d2b">
                      <ellipse cx="12.2" cy="0" rx="2.0" ry="1.25" />
                      <ellipse cx="9.87" cy="7.17" rx="2.0" ry="1.25" transform="rotate(36 9.87 7.17)" />
                      <ellipse cx="3.77" cy="11.6" rx="2.0" ry="1.25" transform="rotate(72 3.77 11.6)" />
                      <ellipse cx="-3.77" cy="11.6" rx="2.0" ry="1.25" transform="rotate(108 -3.77 11.6)" />
                      <ellipse cx="-9.87" cy="7.17" rx="2.0" ry="1.25" transform="rotate(144 -9.87 7.17)" />
                      <ellipse cx="-12.2" cy="0" rx="2.0" ry="1.25" />
                      <ellipse cx="-9.87" cy="-7.17" rx="2.0" ry="1.25" transform="rotate(36 -9.87 -7.17)" />
                      <ellipse cx="-3.77" cy="-11.6" rx="2.0" ry="1.25" transform="rotate(72 -3.77 -11.6)" />
                      <ellipse cx="3.77" cy="-11.6" rx="2.0" ry="1.25" transform="rotate(108 3.77 -11.6)" />
                      <ellipse cx="9.87" cy="-7.17" rx="2.0" ry="1.25" transform="rotate(144 9.87 -7.17)" />
                    </g>
                    <g fill="#1b211f">
                      <circle cx="7.2" cy="0" r="1" />
                      <circle cx="5.82" cy="4.23" r="1" />
                      <circle cx="2.22" cy="6.85" r="1" />
                      <circle cx="-2.22" cy="6.85" r="1" />
                      <circle cx="-5.82" cy="4.23" r="1" />
                      <circle cx="-7.2" cy="0" r="1" />
                      <circle cx="-5.82" cy="-4.23" r="1" />
                      <circle cx="-2.22" cy="-6.85" r="1" />
                      <circle cx="2.22" cy="-6.85" r="1" />
                      <circle cx="5.82" cy="-4.23" r="1" />
                    </g>
                    <circle cx="0" cy="0" r="4.4" fill="#e1e7e4" stroke="#5b6460" stroke-width="0.8" />
                    <circle cx="-1" cy="-1" r="1.4" fill="#ffffff" opacity="0.85" />
                  </g>
                  <circle cx="0" cy="0" r="17" fill="url(#rim-sheen-fixed)" pointer-events="none" />
                  <path d="M -28 0 A 28 28 0 0 1 28 0 L 28 -4 Q 0 -12 -28 -4 Z" fill="rgba(0,0,0,0.42)" />
                </g>

                <g id="wheel-rear" transform="translate(518, 166)">
                  <circle cx="0" cy="0" r="28" fill="url(#tire-grad)" />
                  <circle cx="0" cy="0" r="23" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="0.9" />
                  <g id="rim-rear-spin">
                    <circle cx="0" cy="0" r="17" fill="url(#rim-concave)" stroke="#5b6460" stroke-width="1" />
                    <g fill="#0e1211">
                      <ellipse cx="10.0" cy="0" rx="1.8" ry="1.15" />
                      <ellipse cx="8.09" cy="5.88" rx="1.8" ry="1.15" transform="rotate(36 8.09 5.88)" />
                      <ellipse cx="3.09" cy="9.51" rx="1.8" ry="1.15" transform="rotate(72 3.09 9.51)" />
                      <ellipse cx="-3.09" cy="9.51" rx="1.8" ry="1.15" transform="rotate(108 -3.09 9.51)" />
                      <ellipse cx="-8.09" cy="5.88" rx="1.8" ry="1.15" transform="rotate(144 -8.09 5.88)" />
                      <ellipse cx="-10.0" cy="0" rx="1.8" ry="1.15" />
                      <ellipse cx="-8.09" cy="-5.88" rx="1.8" ry="1.15" transform="rotate(36 -8.09 -5.88)" />
                      <ellipse cx="-3.09" cy="-9.51" rx="1.8" ry="1.15" transform="rotate(72 -3.09 -9.51)" />
                      <ellipse cx="3.09" cy="-9.51" rx="1.8" ry="1.15" transform="rotate(108 3.09 -9.51)" />
                      <ellipse cx="8.09" cy="-5.88" rx="1.8" ry="1.15" transform="rotate(144 8.09 -5.88)" />
                    </g>
                    <circle cx="0" cy="0" r="4.6" fill="#1e2422" stroke="#646e6a" stroke-width="0.8" />
                    <circle cx="0" cy="0" r="2.1" fill="#7d8682" />
                  </g>
                  <circle cx="0" cy="0" r="17" fill="url(#rim-sheen-fixed)" pointer-events="none" />
                  <path d="M -28 0 A 28 28 0 0 1 28 0 L 28 -4 Q 0 -12 -28 -4 Z" fill="rgba(0,0,0,0.42)" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer class="footer-band">
      <div class="progress-track">
        <div id="progress-fill"></div>
      </div>
      <span id="status-text">Iniciando...</span>
    </footer>
  </div>`);
      const rootEl = document.getElementById('nyvors-splash');

      let rafId = 0, holdTimer = 0, animDone = false, dismissed = false;
      let appReady = document.readyState !== 'loading';
      const failsafe = setTimeout(dismiss, FAILSAFE_MS);

      // Los scripts de la app (app.js) se ejecutan antes de DOMContentLoaded.
      function onReady() { appReady = true; maybeDismiss(); }
      if (!appReady) document.addEventListener('DOMContentLoaded', onReady, { once: true });
      function maybeDismiss() { if (animDone && appReady) dismiss(); }
      function dismiss() {
        if (dismissed) return;
        dismissed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(holdTimer);
        clearTimeout(failsafe);
        document.removeEventListener('DOMContentLoaded', onReady);
        rootEl.classList.add('is-dismissing');
        setTimeout(() => rootEl.remove(), FADE_MS);
      }

      const SVG_NS = 'http://www.w3.org/2000/svg';
      function addEl(tag, attrs, parent) {
        const el = document.createElementNS(SVG_NS, tag);
        for (const k in attrs) el.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(el);
        return el;
      }

      // Utilidades de interpolación de color RGB y keyframes
      const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      function lerpColor(c1, c2, t) {
        const r = Math.round(lerp(c1[0], c2[0], t));
        const g = Math.round(lerp(c1[1], c2[1], t));
        const b = Math.round(lerp(c1[2], c2[2], t));
        return `rgb(${r}, ${g}, ${b})`;
      }
      function sampleStops(stops, t) {
        if (t <= stops[0].t) return stops[0].c;
        for (let i = 0; i < stops.length - 1; i++) {
          const a = stops[i];
          const b = stops[i + 1];
          if (t >= a.t && t <= b.t) {
            const k = (t - a.t) / (b.t - a.t);
            return [lerp(a.c[0], b.c[0], k), lerp(a.c[1], b.c[1], k), lerp(a.c[2], b.c[2], k)];
          }
        }
        return stops[stops.length - 1].c;
      }
      function rgbStr(c) {
        return `rgb(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])})`;
      }

      // Referencias DOM
      const cssRoot = rootEl.style; // variables solo en el splash, no en :root
      const sunOrb = document.getElementById('sun-orb');
      const moonOrb = document.getElementById('moon-orb');
      const starsLayer = document.getElementById('stars-layer');
      const cloud1 = document.getElementById('cloud-1');
      const cloud2 = document.getElementById('cloud-2');
      const foliageSvg = document.getElementById('foliage-svg');
      const bridgeSvg = document.getElementById('bridge-svg');
      const bridgeMover = document.getElementById('bridge-mover');
      const polesLayer = document.getElementById('poles-layer');
      const railPosts = document.getElementById('rail-posts');
      const barrierJoints = document.getElementById('barrier-joints');
      const roadDashes = document.getElementById('road-dashes');
      const trussShadows = document.getElementById('truss-shadows');
      const busSvg = document.getElementById('bus-svg');
      const busChassis = document.getElementById('bus-chassis');
      const shadowPenumbra = document.getElementById('shadow-penumbra');
      const rimFrontSpin = document.getElementById('rim-front-spin');
      const rimRearSpin = document.getElementById('rim-rear-spin');
      const busNightLights = document.getElementById('bus-night-lights');
      const cabinGlowDriver = document.getElementById('cabin-glow-driver');
      const cabinGlowSide = document.getElementById('cabin-glow-side');
      const sheenBar = document.getElementById('sheen-bar');
      const progressFill = document.getElementById('progress-fill');
      const statusText = document.getElementById('status-text');

      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // -------------------------------------------------------------------
      // 1. ESTRELLAS DISCRETAS EN EL CIELO
      // -------------------------------------------------------------------
      [
        [12, 18, 1.8], [28, 12, 1.4], [42, 24, 1.2], [58, 14, 1.6], [71, 20, 1.3],
        [86, 16, 1.9], [19, 34, 1.2], [35, 38, 1.5], [52, 32, 1.3], [67, 36, 1.4],
        [82, 32, 1.5], [92, 28, 1.2], [8, 42, 1.3], [46, 18, 1.1], [76, 40, 1.2]
      ].forEach(([x, y, sz]) => {
        const s = document.createElement('span');
        s.className = 'star';
        s.style.left = x + '%';
        s.style.top = y + '%';
        s.style.width = sz + 'px';
        s.style.height = sz + 'px';
        s.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
        starsLayer.appendChild(s);
      });

      // -------------------------------------------------------------------
      // 2. FOLLAJE DENSO DE RÍO DETRÁS DEL PUENTE
      // -------------------------------------------------------------------
      (function buildFoliage() {
        let dFar = 'M 0 84 L 0 46 ';
        for (let x = 0; x <= 1200; x += 60) {
          const y = 30 + Math.sin(x * 0.017) * 14 + Math.cos(x * 0.031) * 8;
          dFar += `Q ${x + 30} ${y - 12}, ${x + 60} ${y + 6} `;
        }
        dFar += 'L 1200 84 Z';
        addEl('path', { d: dFar, fill: 'var(--foliage-far)' }, foliageSvg);

        let dNear = 'M 0 84 L 0 58 ';
        for (let x = 0; x <= 1200; x += 48) {
          const y = 46 + Math.cos(x * 0.024) * 12 + Math.sin(x * 0.05) * 6;
          dNear += `Q ${x + 24} ${y - 10}, ${x + 48} ${y + 6} `;
        }
        dNear += 'L 1200 84 Z';
        addEl('path', { d: dNear, fill: 'var(--foliage-near)' }, foliageSvg);
      })();

      // -------------------------------------------------------------------
      // 3. PUENTE DE ACERO NARANJA (Pratt / through-truss fiel a la foto)
      // -------------------------------------------------------------------
      function drawLacedBoxPost(parent, x, yTop, yBot, width, mainColor, hiColor, shadeColor, withBracket) {
        const hw = width / 2;
        // Flancos izquierdo y derecho de la columna hueca
        addEl('rect', { x: x - hw, y: yTop, width: 4.5, height: yBot - yTop, fill: mainColor }, parent);
        addEl('rect', { x: x + hw - 4.5, y: yTop, width: 4.5, height: yBot - yTop, fill: shadeColor }, parent);
        // Filo iluminado superior/frontal
        addEl('line', { x1: x - hw, y1: yTop, x2: x - hw, y2: yBot, stroke: hiColor, 'stroke-width': 1.1 }, parent);
        // Zig-zag interior de celosía metálica
        const step = 20;
        let pathD = '';
        let toggle = true;
        for (let y = yTop + 4; y < yBot - step; y += step) {
          const x1 = toggle ? x - hw + 3.5 : x + hw - 3.5;
          const x2 = toggle ? x + hw - 3.5 : x - hw + 3.5;
          pathD += `M ${x1} ${y} L ${x2} ${y + step} `;
          toggle = !toggle;
        }
        addEl('path', { d: pathD, stroke: mainColor, 'stroke-width': 2.0, fill: 'none' }, parent);

        // Cartela triangular característica a ~1/3 desde abajo
        if (withBracket) {
          const by = yBot - (yBot - yTop) * 0.32;
          addEl('polygon', {
            points: `${x - hw - 6},${by + 16} ${x - hw + 1},${by} ${x + hw - 1},${by} ${x + hw + 6},${by + 16}`,
            fill: mainColor,
            stroke: shadeColor,
            'stroke-width': 0.8
          }, parent);
        }
      }

      function buildTrussFrame(group, ox, oy, mainCol, hiCol, shadeCol, isFront) {
        const xLBot = 70 + ox, xLTop = 185 + ox;
        const xRTop = 735 + ox, xRBot = 850 + ox;
        const yTop = 42 + oy, yBot = 268 + oy;
        const bays = 6;
        const bayW = (xRTop - xLTop) / bays;

        // Tirantes diagonales finos en X dentro de cada bahía
        for (let i = 0; i < bays; i++) {
          const x1 = xLTop + i * bayW;
          const x2 = x1 + bayW;
          addEl('line', { x1, y1: yTop + 6, x2, y2: yBot - 2, stroke: shadeCol, 'stroke-width': isFront ? 2.4 : 1.9 }, group);
          addEl('line', { x1: x2, y1: yTop + 6, x2: x1, y2: yBot - 2, stroke: mainCol, 'stroke-width': isFront ? 2.0 : 1.6 }, group);
        }

        // Columnas verticales de celosía (col 0..6)
        for (let i = 0; i <= bays; i++) {
          const cx = xLTop + i * bayW;
          if (isFront) {
            drawLacedBoxPost(group, cx, yTop, yBot, 16, mainCol, hiCol, shadeCol, true);
          } else {
            addEl('rect', { x: cx - 6, y: yTop, width: 12, height: yBot - yTop, fill: mainCol }, group);
          }
        }

        // Postes inclinados de extremo (portal)
        const postW = isFront ? 22 : 16;
        addEl('line', { x1: xLBot, y1: yBot, x2: xLTop, y2: yTop, stroke: mainCol, 'stroke-width': postW, 'stroke-linecap': 'square' }, group);
        addEl('line', { x1: xRTop, y1: yTop, x2: xRBot, y2: yBot, stroke: mainCol, 'stroke-width': postW, 'stroke-linecap': 'square' }, group);
        if (isFront) {
          addEl('line', { x1: xLBot - 9, y1: yBot, x2: xLTop - 9, y2: yTop, stroke: hiCol, 'stroke-width': 2.2 }, group);
          addEl('line', { x1: xRTop + 9, y1: yTop, x2: xRBot + 9, y2: yBot, stroke: shadeCol, 'stroke-width': 2.2 }, group);
          // Cartelas triangulares en esquinas superiores (hip)
          addEl('polygon', { points: `${xLTop - 6},${yTop + 4} ${xLTop + 34},${yTop + 4} ${xLTop - 22},${yTop + 46}`, fill: shadeCol, opacity: '0.78' }, group);
          addEl('polygon', { points: `${xRTop + 6},${yTop + 4} ${xRTop - 34},${yTop + 4} ${xRTop + 22},${yTop + 46}`, fill: shadeCol, opacity: '0.78' }, group);
        }

        // Cuerda superior pesada
        addEl('rect', { x: xLTop - 10, y: yTop - 9, width: (xRTop - xLTop) + 20, height: isFront ? 18 : 13, fill: mainCol }, group);
        if (isFront) {
          addEl('rect', { x: xLTop - 10, y: yTop - 9, width: (xRTop - xLTop) + 20, height: 3.5, fill: hiCol }, group);
          addEl('rect', { x: xLTop - 10, y: yTop + 6, width: (xRTop - xLTop) + 20, height: 3.5, fill: shadeCol }, group);
        }

        // Zócalo inferior de anclaje en la barrera
        addEl('rect', { x: xLBot - 16, y: yBot - 6, width: (xRBot - xLBot) + 32, height: 22, fill: shadeCol }, group);
      }

      (function buildBridge() {
        const rearGroup = addEl('g', {}, bridgeSvg);
        const bracingGroup = addEl('g', {}, bridgeSvg);
        const frontGroup = addEl('g', {}, bridgeSvg);

        // Armadura trasera desplazada para profundidad 3D real
        buildTrussFrame(rearGroup, 18, -16, 'var(--bridge-rear)', 'var(--bridge-rear)', 'var(--bridge-rear)', false);

        // Arriostramiento superior en X entre armadura trasera y delantera
        const xL = 185, xR = 735, bayW = (xR - xL) / 6;
        for (let i = 0; i < 6; i++) {
          const x1 = xL + i * bayW;
          const x2 = x1 + bayW;
          addEl('line', { x1, y1: 42, x2: x1 + 18, y2: 26, stroke: 'var(--bridge-shade)', 'stroke-width': 3.5 }, bracingGroup);
          addEl('line', { x1, y1: 42, x2: x2 + 18, y2: 26, stroke: 'var(--bridge-rear)', 'stroke-width': 2.2 }, bracingGroup);
          addEl('line', { x1: x2, y1: 42, x2: x1 + 18, y2: 26, stroke: 'var(--bridge-rear)', 'stroke-width': 2.2 }, bracingGroup);
        }
        addEl('line', { x1: xR, y1: 42, x2: xR + 18, y2: 26, stroke: 'var(--bridge-shade)', 'stroke-width': 3.5 }, bracingGroup);

        // Armadura principal delantera
        buildTrussFrame(frontGroup, 0, 0, 'var(--bridge-front)', 'var(--bridge-hi)', 'var(--bridge-shade)', true);
      })();

      // -------------------------------------------------------------------
      // 4. POSTES DE ALUMBRADO DELGADOS CON HALO CÁLIDO NOCTURNO
      // -------------------------------------------------------------------
      const POLE_COUNT = 4;
      const POLE_SPAN = 1480;
      const poleNodes = [];
      for (let i = 0; i < POLE_COUNT; i++) {
        const el = document.createElement('div');
        el.className = 'street-pole';
        el.innerHTML = `
          <svg viewBox="0 0 60 220" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">
            <defs>
              <linearGradient id="pole-cone-${i}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="rgba(255, 224, 155, 0.36)" />
                <stop offset="68%" stop-color="rgba(255, 210, 128, 0.08)" />
                <stop offset="100%" stop-color="rgba(255, 210, 128, 0)" />
              </linearGradient>
            </defs>
            <g class="pole-glow" opacity="0">
              <polygon points="36,24 -12,220 82,220" fill="url(#pole-cone-${i})" />
              <circle cx="36" cy="24" r="10" fill="rgba(255, 236, 180, 0.42)" />
            </g>
            <line x1="12" y1="220" x2="12" y2="26" stroke="var(--pole-color)" stroke-width="3.6" />
            <line x1="11" y1="27" x2="40" y2="22" stroke="var(--pole-arm)" stroke-width="2.6" stroke-linecap="round" />
            <rect x="31" y="21" width="12" height="4" rx="1.5" fill="var(--pole-arm)" />
          </svg>
        `;
        polesLayer.appendChild(el);
        poleNodes.push({ el, glow: el.querySelector('.pole-glow'), baseX: i * (POLE_SPAN / POLE_COUNT) + 120 });
      }

      // -------------------------------------------------------------------
      // 5. PALETAS DE KEYFRAMES (Día → Atardecer → Noche NYVORS)
      // -------------------------------------------------------------------
      const PAL = {
        skyTop: [
          { t: 0.00, c: [94, 143, 196] },
          { t: 0.32, c: [90, 124, 172] },
          { t: 0.50, c: [64, 74, 118] },
          { t: 0.70, c: [18, 34, 40] },
          { t: 1.00, c: [11, 20, 18] }
        ],
        skyMid: [
          { t: 0.00, c: [140, 182, 222] },
          { t: 0.32, c: [218, 152, 114] },
          { t: 0.50, c: [204, 108, 86] },
          { t: 0.70, c: [24, 52, 48] },
          { t: 1.00, c: [15, 31, 27] }
        ],
        skyBot: [
          { t: 0.00, c: [212, 227, 238] },
          { t: 0.32, c: [245, 198, 134] },
          { t: 0.50, c: [240, 142, 92] },
          { t: 0.70, c: [32, 66, 58] },
          { t: 1.00, c: [19, 40, 34] }
        ],
        title: [
          { t: 0.00, c: [16, 36, 32] },
          { t: 0.38, c: [24, 34, 36] },
          { t: 0.62, c: [241, 246, 244] },
          { t: 1.00, c: [241, 246, 244] }
        ],
        subtitle: [
          { t: 0.00, c: [28, 56, 48] },
          { t: 0.42, c: [64, 54, 48] },
          { t: 0.66, c: [123, 232, 196] },
          { t: 1.00, c: [123, 232, 196] }
        ],
        foliageFar: [
          { t: 0.00, c: [61, 95, 60] },
          { t: 0.44, c: [76, 72, 46] },
          { t: 0.78, c: [14, 25, 22] },
          { t: 1.00, c: [14, 25, 22] }
        ],
        foliageNear: [
          { t: 0.00, c: [46, 75, 46] },
          { t: 0.44, c: [56, 52, 34] },
          { t: 0.78, c: [10, 18, 16] },
          { t: 1.00, c: [10, 18, 16] }
        ],
        bridgeFront: [
          { t: 0.00, c: [214, 81, 36] },
          { t: 0.42, c: [228, 92, 40] },
          { t: 0.68, c: [112, 46, 24] },
          { t: 1.00, c: [86, 36, 18] }
        ],
        bridgeHi: [
          { t: 0.00, c: [239, 119, 71] },
          { t: 0.42, c: [255, 148, 86] },
          { t: 0.70, c: [148, 66, 36] },
          { t: 1.00, c: [118, 52, 28] }
        ],
        bridgeShade: [
          { t: 0.00, c: [161, 55, 21] },
          { t: 0.42, c: [152, 48, 20] },
          { t: 0.72, c: [64, 26, 14] },
          { t: 1.00, c: [48, 20, 12] }
        ],
        bridgeRear: [
          { t: 0.00, c: [158, 52, 21] },
          { t: 0.44, c: [132, 42, 18] },
          { t: 0.74, c: [52, 22, 13] },
          { t: 1.00, c: [42, 18, 11] }
        ],
        railTop: [
          { t: 0.00, c: [226, 173, 36] },
          { t: 0.46, c: [204, 136, 30] },
          { t: 0.80, c: [92, 70, 18] },
          { t: 1.00, c: [92, 70, 18] }
        ],
        railBot: [
          { t: 0.00, c: [185, 133, 18] },
          { t: 0.46, c: [158, 102, 18] },
          { t: 0.80, c: [64, 48, 12] },
          { t: 1.00, c: [64, 48, 12] }
        ],
        barrierBg: [
          { t: 0.00, c: [220, 215, 204] },
          { t: 0.44, c: [186, 162, 146] },
          { t: 0.80, c: [44, 53, 51] },
          { t: 1.00, c: [44, 53, 51] }
        ],
        barrierShade: [
          { t: 0.00, c: [188, 181, 166] },
          { t: 0.44, c: [148, 126, 114] },
          { t: 0.80, c: [32, 39, 38] },
          { t: 1.00, c: [32, 39, 38] }
        ],
        roadTop: [
          { t: 0.00, c: [118, 123, 128] },
          { t: 0.46, c: [92, 86, 90] },
          { t: 0.80, c: [28, 35, 38] },
          { t: 1.00, c: [28, 35, 38] }
        ],
        roadMid: [
          { t: 0.00, c: [103, 108, 113] },
          { t: 0.46, c: [78, 74, 78] },
          { t: 0.80, c: [22, 28, 31] },
          { t: 1.00, c: [22, 28, 31] }
        ],
        roadBot: [
          { t: 0.00, c: [86, 90, 95] },
          { t: 0.46, c: [64, 62, 66] },
          { t: 0.80, c: [16, 21, 24] },
          { t: 1.00, c: [16, 21, 24] }
        ],
        footerBg: [
          { t: 0.00, c: [231, 236, 239] },
          { t: 0.48, c: [46, 48, 52] },
          { t: 0.78, c: [11, 20, 18] },
          { t: 1.00, c: [11, 20, 18] }
        ],
        statusCol: [
          { t: 0.00, c: [26, 48, 42] },
          { t: 0.56, c: [216, 228, 224] },
          { t: 1.00, c: [176, 206, 198] }
        ],
        poleCol: [
          { t: 0.00, c: [228, 233, 238] },
          { t: 0.48, c: [198, 182, 172] },
          { t: 0.80, c: [72, 86, 94] },
          { t: 1.00, c: [72, 86, 94] }
        ]
      };

      function applyTimeOfDay(t) {
        cssRoot.setProperty('--sky-top', rgbStr(sampleStops(PAL.skyTop, t)));
        cssRoot.setProperty('--sky-mid', rgbStr(sampleStops(PAL.skyMid, t)));
        cssRoot.setProperty('--sky-bot', rgbStr(sampleStops(PAL.skyBot, t)));
        cssRoot.setProperty('--title-color', rgbStr(sampleStops(PAL.title, t)));
        cssRoot.setProperty('--subtitle-color', rgbStr(sampleStops(PAL.subtitle, t)));
        cssRoot.setProperty('--foliage-far', rgbStr(sampleStops(PAL.foliageFar, t)));
        cssRoot.setProperty('--foliage-near', rgbStr(sampleStops(PAL.foliageNear, t)));
        cssRoot.setProperty('--bridge-front', rgbStr(sampleStops(PAL.bridgeFront, t)));
        cssRoot.setProperty('--bridge-hi', rgbStr(sampleStops(PAL.bridgeHi, t)));
        cssRoot.setProperty('--bridge-shade', rgbStr(sampleStops(PAL.bridgeShade, t)));
        cssRoot.setProperty('--bridge-rear', rgbStr(sampleStops(PAL.bridgeRear, t)));
        cssRoot.setProperty('--rail-top', rgbStr(sampleStops(PAL.railTop, t)));
        cssRoot.setProperty('--rail-bot', rgbStr(sampleStops(PAL.railBot, t)));
        cssRoot.setProperty('--barrier-bg', rgbStr(sampleStops(PAL.barrierBg, t)));
        cssRoot.setProperty('--barrier-shade', rgbStr(sampleStops(PAL.barrierShade, t)));
        cssRoot.setProperty('--road-top', rgbStr(sampleStops(PAL.roadTop, t)));
        cssRoot.setProperty('--road-mid', rgbStr(sampleStops(PAL.roadMid, t)));
        cssRoot.setProperty('--road-bot', rgbStr(sampleStops(PAL.roadBot, t)));
        cssRoot.setProperty('--footer-bg', rgbStr(sampleStops(PAL.footerBg, t)));
        cssRoot.setProperty('--status-color', rgbStr(sampleStops(PAL.statusCol, t)));
        cssRoot.setProperty('--pole-color', rgbStr(sampleStops(PAL.poleCol, t)));

        // Factor nocturno suave (0 en día, 1 en noche)
        const nightFactor = clamp01((t - 0.54) / 0.34);

        // Sol: arco curvo de izquierda (18%, 36%) → desciende por detrás del puente en (84%, 94%)
        if (t <= 0.58) {
          const st = clamp01(t / 0.56);
          const sunX = lerp(18, 84, st);
          const sunY = 34 + Math.pow(st, 1.55) * 60;
          const sunOp = st > 0.80 ? 1 - (st - 0.80) / 0.20 : 1;
          sunOrb.style.left = sunX.toFixed(2) + '%';
          sunOrb.style.top = sunY.toFixed(2) + '%';
          sunOrb.style.opacity = clamp01(sunOp).toFixed(2);
        } else {
          sunOrb.style.opacity = '0';
        }

        // Luna creciente: emerge en la izquierda (20%, 88%) y sube a (24%, 34%) sin tocar el título
        if (t >= 0.52) {
          const mt = clamp01((t - 0.52) / 0.44);
          const easeMoon = 1 - Math.pow(1 - mt, 3);
          const moonX = lerp(20, 24, easeMoon);
          const moonY = lerp(88, 36, easeMoon);
          moonOrb.style.left = moonX.toFixed(2) + '%';
          moonOrb.style.top = moonY.toFixed(2) + '%';
          moonOrb.style.opacity = clamp01(mt * 1.4).toFixed(2);
        } else {
          moonOrb.style.opacity = '0';
        }

        // Nubes se desvanecen en el atardecer y estrellas aparecen en la noche
        const cloudOp = clamp01(1 - (t - 0.36) / 0.28) * 0.62;
        cloud1.style.opacity = cloudOp.toFixed(2);
        cloud2.style.opacity = (cloudOp * 0.88).toFixed(2);
        starsLayer.style.opacity = clamp01((t - 0.56) / 0.34).toFixed(2);

        // Barra de progreso cambia a degradado esmeralda/turquesa NYVORS en noche
        progressFill.style.background = nightFactor > 0.3
          ? 'linear-gradient(90deg, #10d98a 0%, #22d3c5 100%)'
          : 'linear-gradient(90deg, #0e6c49 0%, #10a36b 100%)';

        // Sombras diagonales del puente sobre la carretera se estiran y se apagan al anochecer
        const shadowOp = lerp(0.28, 0.0, clamp01((t - 0.42) / 0.26));
        const shadowSkew = lerp(-24, -52, clamp01(t / 0.55));
        cssRoot.setProperty('--road-shadow-op', shadowOp.toFixed(2));
        cssRoot.setProperty('--road-shadow-skew', shadowSkew.toFixed(1) + 'deg');

        // Luces del autobús y postes se encienden suavemente
        busNightLights.setAttribute('opacity', (nightFactor * 0.82).toFixed(2));
        cabinGlowDriver.setAttribute('opacity', (nightFactor * 0.78).toFixed(2));
        cabinGlowSide.setAttribute('opacity', (nightFactor * 0.68).toFixed(2));
        for (const p of poleNodes) {
          p.glow.setAttribute('opacity', (nightFactor * 0.92).toFixed(2));
        }

        return nightFactor;
      }

      // -------------------------------------------------------------------
      // 6. BUCLE PRINCIPAL DE ANIMACIÓN (60 FPS)
      // -------------------------------------------------------------------
      const WHEEL_RADIUS_SVG = 28;
      const SVG_VIEW_W = 720;

      let startTime = null; // arranca en el primer cuadro visible
      let prevTime = 0;
      let distPx = 0;
      let wheelDeg = 0;
      let currentStatus = '';

      function setStatus(txt) {
        if (txt !== currentStatus) {
          currentStatus = txt;
          statusText.textContent = txt;
        }
      }

      function tick(now) {
        if (dismissed) return;
        if (startTime === null) { startTime = now; prevTime = now; }

        const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;

        const elapsed = now - startTime;
        const t = clamp01(elapsed / TOTAL_DURATION);

        const nightFactor = applyTimeOfDay(t);

        // Barra de progreso y textos breves en español
        progressFill.style.width = (t * 100).toFixed(1) + '%';
        if (t < 0.34) setStatus('Iniciando...');
        else if (t < 0.96) setStatus('Cargando ruta Rioverde...');
        else setStatus('Listo');

        // Nubes con deriva lenta
        cloud1.style.transform = `translateX(${(elapsed * 0.004).toFixed(1)}px)`;
        cloud2.style.transform = `translateX(${(elapsed * 0.0028).toFixed(1)}px)`;

        // Puente con parallax sutil (-2.5% → +2.5%) durante los 3s para quedar siempre encuadrado
        const bridgeShiftPct = lerp(-2.5, 2.5, t);
        bridgeMover.style.transform = `translateX(${bridgeShiftPct.toFixed(2)}%)`;

        // Desplazamiento continuo de carretera, barandilla, barrera y postes (izq → der)
        const speedPx = 225;
        const deltaPx = speedPx * dt;
        distPx += deltaPx;

        roadDashes.style.transform = `translate3d(${(distPx % 134).toFixed(1)}px, -50%, 0)`;
        trussShadows.style.transform = `translate3d(${((distPx * 0.32) % 112).toFixed(1)}px, 0, 0) skewX(var(--road-shadow-skew))`;
        railPosts.style.transform = `translate3d(${((distPx * 0.78) % 73).toFixed(1)}px, 0, 0)`;
        barrierJoints.style.transform = `translate3d(${((distPx * 0.85) % 96).toFixed(1)}px, 0, 0)`;

        // Postes en parallax con detección para barrido cálido sobre el techo del autobús
        let nearestPole = 9999;
        for (const p of poleNodes) {
          const px = ((p.baseX + distPx * 0.74) % POLE_SPAN) - 160;
          p.el.style.transform = `translateX(${px.toFixed(1)}px)`;
          const d = Math.abs(px - window.innerWidth * 0.5);
          if (d < nearestPole) nearestPole = d;
        }
        if (nightFactor > 0.1 && nearestPole < 220) {
          const ratio = 1 - nearestPole / 220;
          const sheenX = 36 + (1 - ratio) * 620;
          sheenBar.setAttribute('x', sheenX.toFixed(1));
          sheenBar.setAttribute('opacity', (ratio * nightFactor * 0.55).toFixed(2));
        } else {
          sheenBar.setAttribute('opacity', '0');
        }

        // Sincronización matemática rueda ↔ asfalto (antihorario)
        const rect = busSvg.getBoundingClientRect();
        const scale = (rect.width > 0 ? rect.width : 360) / SVG_VIEW_W;
        const realRadiusPx = WHEEL_RADIUS_SVG * scale;
        wheelDeg = (wheelDeg - ((deltaPx / Math.max(8, realRadiusPx)) * 180) / Math.PI) % 360;
        const rot = `rotate(${wheelDeg.toFixed(2)})`;
        rimFrontSpin.setAttribute('transform', rot);
        rimRearSpin.setAttribute('transform', rot);

        // Suspensión amortiguada orgánica (~1px) solo en el chasis
        const sec = now * 0.001;
        const suspY = Math.sin(sec * 7.2) * 0.8 + Math.sin(sec * 12.1) * 0.32;
        const pitch = Math.sin(sec * 4.9) * 0.11;
        busChassis.setAttribute('transform', `translate(0, ${suspY.toFixed(2)}) rotate(${pitch.toFixed(3)} 360 140)`);
        shadowPenumbra.setAttribute('ry', (11 - suspY * 0.35).toFixed(2));

        // Al llegar a 3.0 s: fade-out en cuanto la app esté lista
        if (t >= 1) { animDone = true; maybeDismiss(); return; }
        rafId = requestAnimationFrame(tick);
      }

      if (reduceMotion) {
        applyTimeOfDay(1);
        progressFill.style.width = '100%';
        setStatus('Listo');
        for (const p of poleNodes) p.el.style.transform = `translateX(${p.baseX - 160}px)`;
        holdTimer = setTimeout(() => { animDone = true; maybeDismiss(); }, REDUCED_HOLD_MS);
      } else {
        applyTimeOfDay(0);
        rafId = requestAnimationFrame(tick);
      }
    })();
  

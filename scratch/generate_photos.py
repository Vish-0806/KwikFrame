import os

garba_photos = [
    {
        "id": "garba_01",
        "title": "Grand Aarti Circle",
        "tag": "CIRC-01",
        "bg_1": "#1a0826", "bg_2": "#4a044e", "bg_3": "#831843",
        "light_1": "#f59e0b", "light_2": "#fbbf24",
        "camera": "SONY A7R V • 50mm f/1.2 • 1/500s • ISO 400",
        "silhouette": """
          <!-- Central Diya / Aarti Lamp -->
          <g transform="translate(600, 520)">
            <!-- Radiant flame bloom -->
            <circle cx="0" cy="-60" r="140" fill="#f59e0b" opacity="0.25" filter="blur(30px)" />
            <circle cx="0" cy="-60" r="80" fill="#fbbf24" opacity="0.4" filter="blur(15px)" />
            <!-- Brass Aarti tiered stand -->
            <path d="M-60 40 L60 40 L40 70 L-40 70 Z" fill="#b45309" />
            <path d="M-45 10 L45 10 L35 38 L-35 38 Z" fill="#d97706" />
            <ellipse cx="0" cy="10" rx="45" ry="10" fill="#f59e0b" />
            <path d="M-15 10 L-8 -30 L8 -30 L15 10 Z" fill="#d97706" />
            <ellipse cx="0" cy="-30" rx="30" ry="8" fill="#f59e0b" />
            <!-- Flame -->
            <path d="M0 -110 Q-25 -70 -15 -40 Q0 -30 15 -40 Q25 -70 0 -110 Z" fill="#fef08a" />
            <path d="M0 -90 Q-15 -60 -8 -40 Q0 -35 8 -40 Q15 -60 0 -90 Z" fill="#ffffff" />
          </g>
          <!-- Devotees / Dancers in circular reverence -->
          <g fill="#180424" opacity="0.95">
            <!-- Left devotees -->
            <ellipse cx="260" cy="560" rx="28" ry="32" />
            <path d="M220 680 Q250 590 290 600 Q330 650 340 680 Z" />
            <ellipse cx="380" cy="530" rx="26" ry="30" />
            <path d="M340 660 Q370 560 410 570 Q440 630 450 660 Z" />
            <!-- Right devotees -->
            <ellipse cx="820" cy="530" rx="26" ry="30" />
            <path d="M780 660 Q810 560 850 570 Q880 630 890 660 Z" />
            <ellipse cx="940" cy="560" rx="28" ry="32" />
            <path d="M900 680 Q930 590 970 600 Q1000 650 1020 680 Z" />
          </g>
          <!-- Hanging festive lamps & marigold garlands -->
          <g stroke="#fbbf24" stroke-width="2" opacity="0.7">
            <path d="M100 0 Q350 160 600 80 Q850 160 1100 0" fill="none" />
            <circle cx="250" cy="115" r="8" fill="#f59e0b" />
            <circle cx="450" cy="130" r="10" fill="#f59e0b" />
            <circle cx="600" cy="80" r="12" fill="#fbbf24" />
            <circle cx="750" cy="130" r="10" fill="#f59e0b" />
            <circle cx="950" cy="115" r="8" fill="#f59e0b" />
          </g>
        """
    },
    {
        "id": "garba_02",
        "title": "Dandiya Raas Duo",
        "tag": "DANDIYA-12",
        "bg_1": "#0f172a", "bg_2": "#312e81", "bg_3": "#4c1d95",
        "light_1": "#ec4899", "light_2": "#f43f5e",
        "camera": "CANON EOS R5 • 85mm f/1.4 • 1/1000s • ISO 640",
        "silhouette": """
          <!-- Two Dancers Striking Dandiya Sticks in Mid-Air -->
          <g fill="#0b0f19" opacity="0.95">
            <!-- Dancer 1 (Left, Female with swirling lehenga) -->
            <ellipse cx="440" cy="380" rx="24" ry="28" />
            <!-- Raised Arms holding stick -->
            <path d="M430 400 L510 320 L530 335 L450 420 Z" />
            <!-- Torso & Swirling Chaniya Choli -->
            <path d="M420 410 L460 410 L480 480 L400 480 Z" />
            <path d="M400 480 Q320 660 260 700 L580 700 Q540 640 480 480 Z" />
            <!-- Dancer 2 (Right, Male in Kurta Kediyu) -->
            <ellipse cx="760" cy="360" rx="26" ry="30" />
            <!-- Raised Arms holding stick -->
            <path d="M750 380 L670 310 L650 325 L730 400 Z" />
            <!-- Torso & Kediyu skirt flare -->
            <path d="M720 390 L800 390 L820 480 L710 480 Z" />
            <path d="M710 480 Q640 600 620 680 L910 680 Q870 590 820 480 Z" />
          </g>
          <!-- Dandiya Sticks (Golden glow crossing at center) -->
          <g stroke="#fbbf24" stroke-width="8" stroke-linecap="round">
            <!-- Left stick pointing up-right -->
            <line x1="490" y1="340" x2="630" y2="270" />
            <!-- Right stick pointing up-left -->
            <line x1="710" y1="330" x2="570" y2="260" />
          </g>
          <!-- Spark of contact between dandiya sticks -->
          <circle cx="600" cy="265" r="45" fill="#fef08a" opacity="0.6" filter="blur(8px)" />
          <circle cx="600" cy="265" r="14" fill="#ffffff" />
          <!-- Swirling particle sparkles -->
          <circle cx="560" cy="230" r="4" fill="#fde047" />
          <circle cx="640" cy="240" r="5" fill="#fde047" />
          <circle cx="600" cy="210" r="6" fill="#fde047" />
          <circle cx="580" cy="310" r="4" fill="#fde047" />
          <circle cx="630" cy="300" r="3" fill="#fde047" />
        """
    },
    {
        "id": "garba_03",
        "title": "Synchronized Sticks Action",
        "tag": "DANDIYA-15",
        "bg_1": "#064e3b", "bg_2": "#065f46", "bg_3": "#047857",
        "light_1": "#10b981", "light_2": "#34d399",
        "camera": "SONY A7S III • 35mm f/1.4 • 1/800s • ISO 800",
        "silhouette": """
          <!-- Multi-dancer rhythm circle with raised sticks -->
          <g fill="#022c22" opacity="0.95">
            <ellipse cx="320" cy="420" rx="22" ry="26" />
            <path d="M280 540 Q310 440 340 450 Q360 510 380 540 Z" />
            <path d="M260 540 Q210 680 180 720 L440 720 Q400 650 380 540 Z" />
            
            <ellipse cx="510" cy="390" rx="24" ry="28" />
            <path d="M470 510 Q500 410 530 420 Q550 480 570 510 Z" />
            <path d="M450 510 Q400 660 370 700 L630 700 Q590 630 570 510 Z" />
            
            <ellipse cx="700" cy="390" rx="24" ry="28" />
            <path d="M660 510 Q690 410 720 420 Q740 480 760 510 Z" />
            <path d="M640 510 Q600 660 580 700 L820 700 Q780 630 760 510 Z" />

            <ellipse cx="880" cy="420" rx="22" ry="26" />
            <path d="M840 540 Q870 440 900 450 Q920 510 940 540 Z" />
            <path d="M820 540 Q790 680 760 720 L1020 720 Q980 650 940 540 Z" />
          </g>
          <!-- Raised Dandiya sticks in rhythmic wave -->
          <g stroke="#34d399" stroke-width="7" stroke-linecap="round">
            <line x1="330" y1="390" x2="390" y2="300" />
            <line x1="520" y1="360" x2="580" y2="280" />
            <line x1="680" y1="360" x2="620" y2="280" />
            <line x1="870" y1="390" x2="810" y2="300" />
          </g>
          <!-- Stage Lighting Trusses Overhead -->
          <g stroke="rgba(255,255,255,0.25)" stroke-width="2" fill="none">
            <line x1="0" y1="120" x2="1200" y2="120" />
            <line x1="0" y1="160" x2="1200" y2="160" />
            <path d="M0 120 L40 160 L80 120 L120 160 L160 120 L200 160 L240 120 L280 160 L320 120 L360 160 L400 120 L440 160 L480 120 L520 160 L560 120 L600 160 L640 120 L680 160 L720 120 L760 160 L800 120 L840 160 L880 120 L920 160 L960 120 L1000 160 L1040 120 L1080 160 L1120 120 L1160 160 L1200 120" />
          </g>
          <!-- Downward spotlight cones -->
          <polygon points="300,160 150,800 450,800" fill="url(#bokeh1_{p['id']})" opacity="0.35" />
          <polygon points="900,160 750,800 1050,800" fill="url(#bokeh2_{p['id']})" opacity="0.35" />
        """
    },
    {
        "id": "garba_04",
        "title": "Live Dhol &amp; Stage Percussion",
        "tag": "DHOL-04",
        "bg_1": "#450a0a", "bg_2": "#7f1d1d", "bg_3": "#991b1b",
        "light_1": "#f97316", "light_2": "#fb923c",
        "camera": "NIKON Z9 • 70-200mm f/2.8 • 1/1250s • ISO 500",
        "silhouette": """
          <!-- Dhol Player in high energy performance -->
          <g fill="#200505" opacity="0.95">
            <!-- Drummer Silhouette -->
            <ellipse cx="600" cy="340" rx="28" ry="32" />
            <!-- Arms swinging with dagga and tihli sticks -->
            <path d="M570 370 L480 380 L460 340 Z" />
            <path d="M630 370 L720 380 L740 340 Z" />
            <path d="M570 370 L630 370 L640 500 L560 500 Z" />
            <!-- Legs in dynamic stance -->
            <path d="M560 500 L520 700 L570 700 L600 560 L630 700 L680 700 L640 500 Z" />
          </g>
          <!-- Massive Dhol Barrel Drum -->
          <g transform="translate(600, 480)">
            <ellipse cx="0" cy="0" rx="160" ry="70" fill="#78350f" stroke="#d97706" stroke-width="4" />
            <ellipse cx="-130" cy="0" rx="30" ry="60" fill="#fef3c7" stroke="#92400e" stroke-width="3" />
            <ellipse cx="130" cy="0" rx="30" ry="60" fill="#fef3c7" stroke="#92400e" stroke-width="3" />
            <!-- Drum Rope Lacing (V-Pattern) -->
            <path d="M-130 0 L-60 -65 L0 0 L60 -65 L130 0 L60 65 L0 0 L-60 65 Z" stroke="#fbbf24" stroke-width="3" fill="none" />
            <!-- Drum strap across shoulder -->
            <path d="M-90 -120 L-60 -40 L-40 -40 L-70 -120 Z" fill="#b45309" />
          </g>
          <!-- Drum Sticks in Motion Blur -->
          <line x1="450" y1="360" x2="480" y2="470" stroke="#fbbf24" stroke-width="8" stroke-linecap="round" />
          <line x1="750" y1="350" x2="720" y2="470" stroke="#fbbf24" stroke-width="6" stroke-linecap="round" />
          <!-- Shockwave Acoustic Rings -->
          <ellipse cx="460" cy="480" rx="50" ry="70" fill="none" stroke="#fdba74" stroke-width="2" opacity="0.6" />
          <ellipse cx="460" cy="480" rx="80" ry="110" fill="none" stroke="#fdba74" stroke-width="1.5" stroke-dasharray="8 8" opacity="0.4" />
        """
    },
    {
        "id": "garba_05",
        "title": "Traditional Chaniya Choli Swirl",
        "tag": "ATTIRE-22",
        "bg_1": "#312e81", "bg_2": "#3730a3", "bg_3": "#4338ca",
        "light_1": "#8b5cf6", "light_2": "#a78bfa",
        "camera": "FUJIFILM GFX 100 II • 110mm f/2 • 1/1600s • ISO 320",
        "silhouette": """
          <!-- 360-Degree Swirling Chaniya Choli Skirt -->
          <!-- Flare of the skirt taking full frame -->
          <g fill="#1e1b4b" opacity="0.95">
            <!-- Dancer upper body -->
            <ellipse cx="600" cy="320" rx="24" ry="28" />
            <path d="M570 350 L630 350 L620 440 L580 440 Z" />
            <!-- Arms extended gracefully -->
            <path d="M570 360 Q460 340 400 390 L410 410 Q480 370 580 380 Z" />
            <path d="M630 360 Q740 340 800 390 L790 410 Q720 370 620 380 Z" />
            <!-- Giant circular spinning skirt umbrella -->
            <path d="M580 440 C420 450 200 580 160 740 L1040 740 C1000 580 780 450 620 440 Z" />
          </g>
          <!-- Traditional Mirrorwork (Abhla) & Gold Borders -->
          <g stroke="#fef08a" stroke-width="3" fill="none">
            <path d="M220 700 C400 660 600 660 980 700" />
            <path d="M260 660 C420 620 600 620 940 660" stroke-dasharray="6 6" />
            <path d="M300 620 C440 580 600 580 900 620" />
          </g>
          <!-- Shimmering mirror dots reflecting light -->
          <g fill="#ffffff" opacity="0.8">
            <circle cx="280" cy="690" r="6" />
            <circle cx="360" cy="675" r="7" />
            <circle cx="450" cy="665" r="8" />
            <circle cx="550" cy="660" r="9" />
            <circle cx="650" cy="660" r="9" />
            <circle cx="750" cy="665" r="8" />
            <circle cx="840" cy="675" r="7" />
            <circle cx="920" cy="690" r="6" />
          </g>
        """
    },
    {
        "id": "garba_06",
        "title": "Midnight Finale Celebration",
        "tag": "FINALE-99",
        "bg_1": "#1e1b4b", "bg_2": "#2e1065", "bg_3": "#581c87",
        "light_1": "#eab308", "light_2": "#fde047",
        "camera": "SONY A1 • 24-70mm f/2.8 • 1/2000s • ISO 1000",
        "silhouette": """
          <!-- Stadium Crowds with arms raised in celebration -->
          <g fill="#0f0728" opacity="0.95">
            <!-- Raised hands and silhouettes across bottom -->
            <path d="M0 620 Q60 560 120 620 Q180 540 240 620 Q300 530 360 620 Q420 520 480 620 Q540 500 600 620 Q660 510 720 620 Q780 530 840 620 Q900 540 960 620 Q1020 550 1080 620 Q1140 570 1200 620 L1200 900 L0 900 Z" />
            <!-- Prominent raised hands in foreground -->
            <path d="M220 540 L230 480 L245 480 L240 540 Z" />
            <path d="M470 510 L480 430 L495 430 L490 510 Z" />
            <path d="M590 490 L600 410 L615 410 L610 490 Z" />
            <path d="M720 500 L730 430 L745 430 L740 500 Z" />
            <path d="M950 530 L960 470 L975 470 L970 530 Z" />
          </g>
          <!-- Confetti Shower from Arena Roof -->
          <g fill="#fde047" opacity="0.8">
            <rect x="240" y="180" width="16" height="8" transform="rotate(25 240 180)" />
            <rect x="420" y="140" width="14" height="7" transform="rotate(-35 420 140)" />
            <rect x="620" y="120" width="18" height="9" transform="rotate(45 620 120)" />
            <rect x="800" y="170" width="15" height="8" transform="rotate(-15 800 170)" />
            <rect x="980" y="150" width="16" height="8" transform="rotate(30 980 150)" />
            <rect x="320" y="280" width="14" height="7" transform="rotate(-40 320 280)" />
            <rect x="520" y="240" width="18" height="9" transform="rotate(50 520 240)" />
            <rect x="740" y="270" width="15" height="8" transform="rotate(-20 740 270)" />
            <rect x="880" y="260" width="16" height="8" transform="rotate(35 880 260)" />
          </g>
          <!-- Arena Spotlight Beams criss-crossing -->
          <polygon points="0,0 450,750 650,750" fill="url(#bokeh1_{p['id']})" opacity="0.25" />
          <polygon points="1200,0 550,750 750,750" fill="url(#bokeh2_{p['id']})" opacity="0.25" />
        """
    }
]

marathon_photos = [
    {
        "id": "marathon_01",
        "title": "Dawn Start Line Surge",
        "tag": "START-01",
        "bg_1": "#0c4a6e", "bg_2": "#0369a1", "bg_3": "#0284c7",
        "light_1": "#38bdf8", "light_2": "#7dd3fc",
        "camera": "CANON EOS R3 • 24-70mm f/2.8 • 1/2000s • ISO 200",
        "silhouette": """
          <!-- Starting Arch Banner -->
          <path d="M120 720 L120 260 Q600 180 1080 260 L1080 720" stroke="#0284c7" stroke-width="40" fill="none" />
          <path d="M140 270 Q600 200 1060 270" stroke="#38bdf8" stroke-width="12" fill="none" />
          <text x="600" y="245" fill="#ffffff" font-family="system-ui, sans-serif" font-size="28" font-weight="900" letter-spacing="6" text-anchor="middle">
            BENGALURU 10K • START
          </text>
          <!-- Pack of Runners surging across the start line -->
          <g fill="#082f49" opacity="0.95">
            <!-- Center lead runner -->
            <ellipse cx="600" cy="460" rx="22" ry="26" />
            <path d="M580 485 L620 485 L630 570 L570 570 Z" />
            <!-- Arms and legs in sprint motion -->
            <path d="M570 500 L530 530 L550 540 Z" />
            <path d="M620 500 L660 520 L650 535 Z" />
            <path d="M580 570 L550 670 L585 670 L610 600 Z" />
            <path d="M620 570 L660 650 L685 640 L635 580 Z" />
            
            <!-- Left companion runners -->
            <ellipse cx="440" cy="480" rx="20" ry="24" />
            <path d="M420 505 L460 505 L470 580 L415 580 Z" />
            <path d="M420 580 L390 680 L425 680 L450 610 Z" />

            <!-- Right companion runners -->
            <ellipse cx="760" cy="480" rx="20" ry="24" />
            <path d="M740 505 L780 505 L790 580 L735 580 Z" />
            <path d="M740 580 L770 680 L805 680 L770 610 Z" />
          </g>
          <!-- Starting Line Timing Mats & Track Markings -->
          <rect x="0" y="690" width="1200" height="210" fill="#0369a1" opacity="0.4" />
          <line x1="0" y1="700" x2="1200" y2="700" stroke="#f8fafc" stroke-width="8" stroke-dasharray="30 20" />
        """
    },
    {
        "id": "marathon_02",
        "title": "Sea Link Bridge Crossing",
        "tag": "BIB-1042",
        "bg_1": "#042f2e", "bg_2": "#115e59", "bg_3": "#0d9488",
        "light_1": "#14b8a6", "light_2": "#2dd4bf",
        "camera": "SONY A7R V • 70-200mm f/2.8 • 1/1600s • ISO 160",
        "silhouette": """
          <!-- Cable Stayed Bridge Tower & Suspension Cables -->
          <g stroke="#2dd4bf" stroke-width="3" opacity="0.6">
            <!-- Main Bridge Pylon Tower -->
            <polygon points="600,60 560,700 640,700" fill="#134e4a" stroke="#14b8a6" stroke-width="4" />
            <!-- Fan of Suspension Cables -->
            <line x1="600" y1="120" x2="150" y2="680" />
            <line x1="600" y1="180" x2="250" y2="680" />
            <line x1="600" y1="240" x2="350" y2="680" />
            <line x1="600" y1="300" x2="450" y2="680" />
            
            <line x1="600" y1="120" x2="1050" y2="680" />
            <line x1="600" y1="180" x2="950" y2="680" />
            <line x1="600" y1="240" x2="850" y2="680" />
            <line x1="600" y1="300" x2="750" y2="680" />
          </g>
          <!-- Bridge Deck & Horizon Ocean -->
          <rect x="0" y="680" width="1200" height="220" fill="#042f2e" />
          <line x1="0" y1="680" x2="1200" y2="680" stroke="#5eead4" stroke-width="6" />
          <!-- Elite Runner on bridge deck -->
          <g fill="#021c1b" opacity="0.95">
            <ellipse cx="600" cy="530" rx="22" ry="26" />
            <path d="M580 555 L620 555 L630 630 L570 630 Z" />
            <path d="M580 630 L540 730 L570 730 L600 660 Z" />
            <path d="M620 630 L660 710 L685 700 L635 640 Z" />
          </g>
          <!-- Bib 1042 Badge on runner -->
          <rect x="588" y="575" width="24" height="18" fill="#ffffff" rx="2" />
          <text x="600" y="588" fill="#0f172a" font-family="monospace" font-size="8" font-weight="900" text-anchor="middle">1042</text>
        """
    },
    {
        "id": "marathon_03",
        "title": "21K Halfway Split Leader",
        "tag": "BIB-1042",
        "bg_1": "#1e1b4b", "bg_2": "#312e81", "bg_3": "#3730a3",
        "light_1": "#6366f1", "light_2": "#818cf8",
        "camera": "NIKON Z9 • 400mm f/2.8 • 1/2500s • ISO 250",
        "silhouette": """
          <!-- Halfway Split Digital Clock Gantry -->
          <rect x="420" y="100" width="360" height="90" rx="12" fill="#0f172a" stroke="#818cf8" stroke-width="3" />
          <text x="600" y="145" fill="#f43f5e" font-family="monospace" font-size="34" font-weight="900" text-anchor="middle" letter-spacing="4">
            01:04:22
          </text>
          <text x="600" y="175" fill="#818cf8" font-family="system-ui, sans-serif" font-size="14" font-weight="700" text-anchor="middle" letter-spacing="3">
            21.1 KM HALFWAY SPLIT
          </text>
          <!-- Leading Runner in powerful stride -->
          <g fill="#0b0b24" opacity="0.95">
            <ellipse cx="600" cy="430" rx="24" ry="28" />
            <path d="M575 460 L625 460 L635 560 L565 560 Z" />
            <!-- Running arms -->
            <path d="M575 470 L520 520 L535 535 L585 490 Z" />
            <path d="M625 470 L680 500 L670 515 L620 490 Z" />
            <!-- Forward driving knee -->
            <path d="M575 560 L520 630 L550 640 L600 580 Z" />
            <!-- Back trailing leg -->
            <path d="M625 560 L690 680 L720 670 L650 570 Z" />
          </g>
          <!-- Bib 1042 -->
          <rect x="585" y="485" width="30" height="22" fill="#ffffff" rx="3" />
          <text x="600" y="501" fill="#0f172a" font-family="monospace" font-size="11" font-weight="900" text-anchor="middle">1042</text>
        """
    },
    {
        "id": "marathon_04",
        "title": "Hydration Station High-Five",
        "tag": "AID-08",
        "bg_1": "#164e63", "bg_2": "#155e75", "bg_3": "#0e7490",
        "light_1": "#06b6d4", "light_2": "#22d3ee",
        "camera": "SONY A7 IV • 50mm f/1.4 • 1/1600s • ISO 320",
        "silhouette": """
          <!-- Volunteer Table with Water Cups -->
          <rect x="150" y="560" width="320" height="240" fill="#083344" stroke="#22d3ee" stroke-width="2" rx="6" />
          <!-- Water cups on table -->
          <g fill="#cffafe">
            <rect x="180" y="530" width="20" height="30" rx="2" />
            <rect x="220" y="530" width="20" height="30" rx="2" />
            <rect x="260" y="530" width="20" height="30" rx="2" />
            <rect x="300" y="530" width="20" height="30" rx="2" />
            <rect x="340" y="530" width="20" height="30" rx="2" />
            <rect x="380" y="530" width="20" height="30" rx="2" />
          </g>
          <!-- Volunteer (Left) & Runner (Right) High-Fiving -->
          <g fill="#04212c" opacity="0.95">
            <!-- Volunteer leaning forward -->
            <ellipse cx="380" cy="420" rx="22" ry="26" />
            <path d="M350 450 L410 450 L420 560 L350 560 Z" />
            <path d="M410 460 L520 400 L530 415 L420 480 Z" />
            <!-- Runner grabbing water & clapping hand -->
            <ellipse cx="720" cy="400" rx="24" ry="28" />
            <path d="M690 430 L750 430 L760 540 L690 540 Z" />
            <path d="M690 440 L540 400 L530 415 L680 460 Z" />
            <path d="M700 540 L660 670 L695 670 L730 570 Z" />
          </g>
          <!-- Water Splash Droplets -->
          <g fill="#67e8f9">
            <circle cx="530" cy="405" r="8" opacity="0.8" />
            <circle cx="510" cy="380" r="4" />
            <circle cx="550" cy="390" r="5" />
            <circle cx="520" cy="430" r="6" />
            <circle cx="560" cy="420" r="4" />
          </g>
        """
    },
    {
        "id": "marathon_05",
        "title": "Marine Drive Promenade Sprint",
        "tag": "BIB-1042",
        "bg_1": "#1c1917", "bg_2": "#292524", "bg_3": "#44403c",
        "light_1": "#f59e0b", "light_2": "#fbbf24",
        "camera": "LEICA SL2-S • 90mm f/2 • 1/2000s • ISO 100",
        "silhouette": """
          <!-- Golden Hour Sun Low on Ocean Horizon -->
          <circle cx="600" cy="440" r="160" fill="#f59e0b" opacity="0.3" filter="blur(25px)" />
          <circle cx="600" cy="440" r="90" fill="#fef08a" opacity="0.5" filter="blur(10px)" />
          <circle cx="600" cy="440" r="45" fill="#ffffff" />
          
          <!-- Marine Drive Sea Wall & Promenade -->
          <rect x="0" y="580" width="1200" height="320" fill="#141210" />
          <path d="M0 580 L1200 580" stroke="#f59e0b" stroke-width="4" />
          <!-- Art Deco Palm Trees on Promenade -->
          <g fill="#0c0a09" opacity="0.95">
            <path d="M180 580 Q200 400 240 280 L250 280 Q210 400 190 580 Z" />
            <path d="M245 280 Q160 240 100 260 L245 280 Q240 180 200 140 L245 280 Q320 180 340 220 L245 280 Q340 260 360 300 Z" />

            <path d="M1020 580 Q1000 400 960 280 L950 280 Q990 400 1010 580 Z" />
            <path d="M955 280 Q1040 240 1100 260 L955 280 Q960 180 1000 140 L955 280 Q880 180 860 220 L955 280 Q860 260 840 300 Z" />
          </g>
          <!-- Runner in golden silhouette -->
          <g fill="#080706" opacity="0.95">
            <ellipse cx="600" cy="450" rx="22" ry="26" />
            <path d="M580 475 L620 475 L630 550 L570 550 Z" />
            <path d="M580 550 L540 660 L570 660 L600 580 Z" />
            <path d="M620 550 L660 640 L690 630 L640 560 Z" />
          </g>
        """
    },
    {
        "id": "marathon_06",
        "title": "Finish Line Medal Ceremony",
        "tag": "FINISH-42K",
        "bg_1": "#14532d", "bg_2": "#166534", "bg_3": "#15803d",
        "light_1": "#22c55e", "light_2": "#4ade80",
        "camera": "CANON EOS R5 • 85mm f/1.2 • 1/1600s • ISO 200",
        "silhouette": """
          <!-- Finish Line Arch -->
          <path d="M150 720 L150 240 Q600 160 1050 240 L1050 720" stroke="#166534" stroke-width="36" fill="none" />
          <text x="600" y="225" fill="#f8fafc" font-family="system-ui, sans-serif" font-size="32" font-weight="900" letter-spacing="8" text-anchor="middle">
            FINISH LINE • 42.195 KM
          </text>
          <!-- Red Finish Ribbon snapping in half -->
          <path d="M150 480 Q400 500 590 490" stroke="#ef4444" stroke-width="12" fill="none" />
          <path d="M610 490 Q800 520 1050 480" stroke="#ef4444" stroke-width="12" fill="none" />
          <!-- Triumphant Runner Breaking Ribbon with Arms in Air -->
          <g fill="#052e16" opacity="0.95">
            <ellipse cx="600" cy="380" rx="24" ry="28" />
            <!-- Raised Arms V for Victory -->
            <path d="M580 400 L500 290 L520 280 L590 390 Z" />
            <path d="M620 400 L700 290 L680 280 L610 390 Z" />
            <!-- Body -->
            <path d="M575 410 L625 410 L635 520 L565 520 Z" />
            <path d="M575 520 L540 660 L580 660 L605 560 Z" />
            <path d="M625 520 L660 640 L695 630 L645 540 Z" />
          </g>
          <!-- Gold Medal with Tricolor Ribbon around neck -->
          <circle cx="600" cy="460" r="16" fill="#fbbf24" stroke="#d97706" stroke-width="3" />
          <path d="M585 410 L595 450 L605 450 L615 410 Z" fill="#f97316" />
        """
    }
]

def make_preview_svg(p):
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
  <defs>
    <linearGradient id="bg_{p['id']}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{p['bg_1']}" />
      <stop offset="45%" stop-color="{p['bg_2']}" />
      <stop offset="100%" stop-color="{p['bg_3']}" />
    </linearGradient>
    <radialGradient id="bokeh1_{p['id']}" cx="75%" cy="25%" r="60%">
      <stop offset="0%" stop-color="{p['light_2']}" stop-opacity="0.45" />
      <stop offset="50%" stop-color="{p['light_1']}" stop-opacity="0.15" />
      <stop offset="100%" stop-color="{p['bg_1']}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="bokeh2_{p['id']}" cx="20%" cy="70%" r="50%">
      <stop offset="0%" stop-color="{p['light_1']}" stop-opacity="0.35" />
      <stop offset="100%" stop-color="{p['bg_3']}" stop-opacity="0" />
    </radialGradient>
    <pattern id="wmPattern" width="280" height="140" patternTransform="rotate(-25 0 0)" patternUnits="userSpaceOnUse">
      <text x="15" y="45" fill="rgba(255,255,255,0.06)" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="16" letter-spacing="3">KWIKFRAME</text>
      <text x="30" y="85" fill="rgba(255,255,255,0.04)" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="12" letter-spacing="2">PREVIEW ONLY</text>
    </pattern>
  </defs>

  <!-- Photographic Background Atmosphere -->
  <rect width="1200" height="900" fill="url(#bg_{p['id']})" />
  <rect width="1200" height="900" fill="url(#bokeh1_{p['id']})" />
  <rect width="1200" height="900" fill="url(#bokeh2_{p['id']})" />

  <!-- Atmospheric Light Orbs & Stage Flares -->
  <circle cx="280" cy="180" r="160" fill="{p['light_2']}" opacity="0.12" />
  <circle cx="920" cy="280" r="220" fill="{p['light_1']}" opacity="0.16" />
  <circle cx="580" cy="620" r="140" fill="#ffffff" opacity="0.06" />

  <!-- Rich Event Scene Silhouette Artwork -->
  {p['silhouette']}

  <!-- Camera Viewfinder HUD Overlay (Clean, Minimalist, Pro Photography) -->
  <g stroke="rgba(255,255,255,0.4)" stroke-width="2" fill="none">
    <!-- Top-Left Corner -->
    <path d="M40 70 L40 40 L70 40" />
    <!-- Top-Right Corner -->
    <path d="M1130 40 L1160 40 L1160 70" />
    <!-- Bottom-Left Corner -->
    <path d="M40 830 L40 860 L70 860" />
    <!-- Bottom-Right Corner -->
    <path d="M1130 860 L1160 860 L1160 830" />
    <!-- Center Auto-Focus Brackets -->
    <path d="M570 430 L560 430 L560 470 L570 470" />
    <path d="M630 430 L640 430 L640 470 L630 470" />
    <circle cx="600" cy="450" r="4" fill="rgba(255,255,255,0.6)" />
  </g>

  <!-- Camera EXIF HUD Top Tag -->
  <g transform="translate(48, 52)">
    <text x="0" y="16" fill="rgba(255,255,255,0.7)" font-family="system-ui, monospace" font-size="13" font-weight="600" letter-spacing="1">
      {p['camera']}
    </text>
  </g>

  <!-- Subtle Repeating Watermark -->
  <rect width="1200" height="900" fill="url(#wmPattern)" pointer-events="none" />

  <!-- Refined Center Glass Watermark Pill -->
  <g transform="translate(600, 450)">
    <rect x="-170" y="-24" width="340" height="48" rx="24" fill="rgba(15, 23, 42, 0.72)" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" />
    <text x="0" y="7" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" letter-spacing="2" text-anchor="middle">
      KWIKFRAME • PREVIEW ONLY
    </text>
  </g>

  <!-- Vignette -->
  <rect width="1200" height="900" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="40" />
</svg>"""

def make_highres_svg(p):
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
  <defs>
    <linearGradient id="hr_bg_{p['id']}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="{p['bg_1']}" />
      <stop offset="45%" stop-color="{p['bg_2']}" />
      <stop offset="100%" stop-color="{p['bg_3']}" />
    </linearGradient>
    <radialGradient id="hr_bokeh1_{p['id']}" cx="75%" cy="25%" r="65%">
      <stop offset="0%" stop-color="{p['light_2']}" stop-opacity="0.55" />
      <stop offset="50%" stop-color="{p['light_1']}" stop-opacity="0.2" />
      <stop offset="100%" stop-color="{p['bg_1']}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="hr_bokeh2_{p['id']}" cx="20%" cy="70%" r="55%">
      <stop offset="0%" stop-color="{p['light_1']}" stop-opacity="0.4" />
      <stop offset="100%" stop-color="{p['bg_3']}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- High-Res Master Background -->
  <rect width="1600" height="1200" fill="url(#hr_bg_{p['id']})" />
  <rect width="1600" height="1200" fill="url(#hr_bokeh1_{p['id']})" />
  <rect width="1600" height="1200" fill="url(#hr_bokeh2_{p['id']})" />

  <!-- Stage Flares & Atmospheric Lighting -->
  <circle cx="350" cy="240" r="220" fill="{p['light_2']}" opacity="0.18" />
  <circle cx="1250" cy="380" r="300" fill="{p['light_1']}" opacity="0.22" />

  <!-- Rich Event Scene Silhouette Artwork (Scaled to 1600x1200) -->
  <g transform="scale(1.3333)">
    {p['silhouette']}
  </g>

  <!-- Official Unlocked Verification Seal -->
  <g transform="translate(1120, 60)">
    <rect width="420" height="52" rx="26" fill="rgba(16, 185, 129, 0.95)" stroke="#ffffff" stroke-width="2" />
    <text x="210" y="32" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="1.5" text-anchor="middle">
      ✓ VERIFIED ORIGINAL • 4K HIGH-RESOLUTION
    </text>
  </g>

  <!-- Camera EXIF HUD Top Tag -->
  <g transform="translate(60, 70)">
    <rect width="480" height="44" rx="8" fill="rgba(15, 23, 42, 0.75)" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
    <text x="20" y="27" fill="#F8FAFC" font-family="system-ui, monospace" font-size="14" font-weight="500">
      📷 {p['camera']}
    </text>
  </g>
</svg>"""

out_dirs = [
    "c:/Users/Vishal S Naik/MyProjects/KwikFrame/public/sample-photos",
    "c:/Users/Vishal S Naik/MyProjects/KwikFrame/dist/client/sample-photos"
]

all_photos = garba_photos + marathon_photos

for d in out_dirs:
    os.makedirs(d, exist_ok=True)
    for p in all_photos:
        p_path = os.path.join(d, f"{p['id']}_preview.svg")
        h_path = os.path.join(d, f"{p['id']}_highres.svg")
        
        with open(p_path, "w", encoding="utf-8") as f:
            f.write(make_preview_svg(p))
            
        with open(h_path, "w", encoding="utf-8") as f:
            f.write(make_highres_svg(p))

print("Successfully generated all 24 photographic SVGs with rich event silhouettes!")

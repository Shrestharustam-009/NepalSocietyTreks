export function FooterNepalSkyline() {
  return (
    <svg
      viewBox="0 0 1600 220"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="block w-full h-[120px] sm:h-[160px] md:h-[185px] lg:h-[210px] xl:h-[225px] select-none"
      role="img"
      aria-label="Artistic Nepali heritage skyline featuring the Himalayas, Pashupatinath, Boudhanath Stupa, and Nyatapola Pagoda"
    >
      <defs>
        <linearGradient id="nepal-halo-outer" x1="800" y1="22" x2="800" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8bb2c4" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#d9e8ef" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="nepal-halo-mid" x1="800" y1="54" x2="800" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7c7d6" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#e6f1f6" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="nepal-halo-inner" x1="800" y1="86" x2="800" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#c5dde8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f8fafc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="nepal-himalaya-fill" x1="800" y1="26" x2="800" y2="195" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#94b5cb" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#b8d0e0" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#dbe8f1" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="nepal-foothill-fill" x1="800" y1="108" x2="800" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5c7e98" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#1e3c59" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Subtle Pale-Blue Concentric Sunrise Halo Behind Boudhanath */}
      <path d="M510 200 A290 176 0 0 1 1090 200 Z" fill="url(#nepal-halo-outer)" />
      <path d="M565 200 A235 144 0 0 1 1035 200 Z" fill="url(#nepal-halo-mid)" />
      <path d="M622 200 A178 110 0 0 1 978 200 Z" fill="url(#nepal-halo-inner)" />

      {/* Full-Span Snow-Capped Himalayas (Annapurna / Machhapuchhre -> Langtang / Everest / Ama Dablam -> Kanchenjunga) */}
      <path
        d="M-10 192 L65 138 L128 156 L210 92 L268 122 L338 74 L388 112 L438 82 L505 134 L592 86 L675 118 L758 58 L826 102 L905 46 L965 92 L1022 68 L1102 126 L1182 82 L1264 114 L1352 54 L1418 104 L1492 78 L1555 124 L1610 108 L1610 200 L-10 200 Z"
        fill="url(#nepal-himalaya-fill)"
      />

      {/* Crisp Sunlit Snow Ridge Facets on Himalayan Peaks */}
      <g fill="#ffffff" fillOpacity="0.62">
        <path d="M210 92 L182 124 L204 118 L218 130 L234 114 Z" />
        <path d="M338 74 L304 114 L328 106 L346 122 L366 100 Z" />
        <path d="M438 82 L414 114 L434 106 L448 118 L462 104 Z" />
        <path d="M592 86 L558 122 L584 114 L602 126 L622 108 Z" />
        <path d="M758 58 L720 104 L748 94 L768 108 L792 86 Z" />
        <path d="M905 46 L864 98 L896 86 L918 102 L944 76 Z" />
        <path d="M1022 68 L992 104 L1016 96 L1032 108 L1052 90 Z" />
        <path d="M1182 82 L1152 114 L1176 106 L1192 118 L1212 100 Z" />
        <path d="M1352 54 L1312 102 L1342 90 L1362 106 L1388 82 Z" />
        <path d="M1492 78 L1464 112 L1486 104 L1502 116 L1520 100 Z" />
      </g>

      {/* Translucent Midground Kathmandu Valley Foothills */}
      <path
        d="M-10 194 Q120 144 270 166 Q430 184 580 156 Q720 132 880 158 Q1040 182 1190 152 Q1360 124 1500 156 L1610 174 L1610 202 L-10 202 Z"
        fill="url(#nepal-foothill-fill)"
      />

      {/* Continuous Deep #071526 Ground Horizon Seamlessly Blending Into Footer */}
      <path
        d="M-10 192 Q120 184 260 190 Q460 194 640 189 Q800 184 960 189 Q1160 194 1360 189 Q1500 185 1610 191 L1610 220 L-10 220 Z"
        fill="#071526"
      />

      {/* ─── FAR LEFT (0..175): Alpine Pines, Mani Wall & Himalayan Chorten ─── */}
      <g fill="#071526">
        {/* Pines */}
        <path d="M14 192 L24 156 L34 192 Z" />
        <path d="M30 192 L43 144 L56 192 Z" />
        <path d="M52 192 L62 162 L72 192 Z" />
        {/* Mani Wall */}
        <rect x="74" y="178" width="44" height="14" rx="1" />
        {/* Chorten */}
        <rect x="122" y="174" width="34" height="18" />
        <rect x="127" y="168" width="24" height="6" />
        <path d="M130 168 C130 154, 148 154, 148 168 Z" />
        <rect x="135" y="150" width="8" height="7" />
        <path d="M136 150 L139 135 L142 150 Z" />
        {/* Prayer Flag Pole */}
        <rect x="164" y="130" width="2" height="62" />
      </g>
      {/* Chorten & Mani Detail Lines + Prayer Flag Line */}
      <g stroke="#bae6fd" strokeOpacity="0.34" strokeWidth="1">
        <line x1="78" y1="184" x2="114" y2="184" />
        <line x1="126" y1="179" x2="152" y2="179" />
        <path d="M139 134 Q152 146 165 135" fill="none" />
      </g>

      {/* ─── LEFT (195..385): Pashupatinath Temple, Pancha Deval & Bagmati Arya Ghats ─── */}
      <g fill="#071526">
        {/* Stepped Bagmati Arya Ghat Plinth */}
        <rect x="192" y="182" width="194" height="12" />
        <rect x="204" y="176" width="170" height="7" />
        {/* Left Pancha Deval Stone Shrine */}
        <rect x="204" y="152" width="32" height="24" />
        <path d="M202 152 Q220 130 238 152 Z" />
        <circle cx="220" cy="136" r="2.2" />
        <line x1="220" y1="128" x2="220" y2="136" stroke="#071526" strokeWidth="1.6" />
        {/* Main Two-Tiered Pashupatinath Pagoda */}
        <rect x="252" y="138" width="76" height="38" />
        {/* Lower Curved Newari Roof */}
        <path d="M236 142 Q290 132 344 142 L334 126 Q290 119 246 126 Z" />
        {/* Upper Sanctum */}
        <rect x="266" y="110" width="48" height="18" />
        {/* Upper Curved Pagoda Roof */}
        <path d="M250 114 Q290 104 330 114 L318 96 Q290 90 262 96 Z" />
        {/* Bell Spire & Gajur Finial */}
        <path d="M282 94 L290 74 L298 94 Z" />
        <line x1="290" y1="64" x2="290" y2="76" stroke="#071526" strokeWidth="2" />
        <circle cx="290" cy="69" r="2.5" />
        {/* Sacred Trishul Beside Sanctuary */}
        <line x1="348" y1="118" x2="348" y2="176" stroke="#071526" strokeWidth="2" />
        <path d="M342 122 Q342 130 348 130 Q354 130 354 122" fill="none" stroke="#071526" strokeWidth="1.8" strokeLinecap="round" />
        {/* Right Bagmati Ghat Pavilion */}
        <rect x="356" y="154" width="26" height="22" />
        <path d="M352 154 L369 138 L386 154 Z" />
      </g>
      {/* Delicate Ice-Blue Architectural Linework on Pashupatinath & Ghats */}
      <g stroke="#bae6fd" strokeOpacity="0.42" strokeWidth="1" fill="none">
        {/* Bagmati Ghat Steps */}
        <line x1="198" y1="186" x2="380" y2="186" />
        <line x1="208" y1="180" x2="370" y2="180" />
        {/* Sanctum Pillars & Carved Torana Doorway */}
        <rect x="280" y="150" width="20" height="26" />
        <path d="M277 150 Q290 141 303 150" />
        <line x1="264" y1="143" x2="264" y2="174" />
        <line x1="316" y1="143" x2="316" y2="174" />
        {/* Roof Eave Struts */}
        <line x1="252" y1="138" x2="244" y2="142" />
        <line x1="328" y1="138" x2="336" y2="142" />
        <line x1="266" y1="110" x2="258" y2="114" />
        <line x1="314" y1="110" x2="322" y2="114" />
        {/* Gajur Gold-Accent Highlight */}
        <line x1="290" y1="64" x2="290" y2="75" stroke="#7dd3fc" strokeOpacity="0.6" />
      </g>

      {/* ─── MID-LEFT (410..585): Dharahara Tower, Meditating Buddha & Shikhara Spire ─── */}
      <g fill="#071526">
        {/* Dharahara Tower */}
        <rect x="414" y="168" width="20" height="24" />
        <path d="M417 168 L419 88 L429 88 L431 168 Z" />
        <rect x="415" y="108" width="18" height="4" />
        <path d="M418 88 Q424 72 430 88 Z" />
        <line x1="424" y1="64" x2="424" y2="76" stroke="#071526" strokeWidth="1.8" />
        {/* Seated Buddha Silhouette */}
        <rect x="454" y="176" width="32" height="16" rx="2" />
        <path d="M458 176 Q470 162 482 176 Z" />
        <path d="M463 166 C463 156, 477 156, 477 166 Z" />
        <circle cx="470" cy="153" r="5" />
        <circle cx="470" cy="147" r="2" />
        {/* Patan Krishna Mandir Style Stone Shikhara */}
        <rect x="506" y="162" width="66" height="30" />
        <rect x="514" y="148" width="50" height="14" />
        <path d="M522 148 Q528 112 539 98 Q550 112 556 148 Z" />
        <circle cx="539" cy="95" r="3" />
        <path d="M510 148 L516 130 L522 148 Z" />
        <path d="M556 148 L562 130 L568 148 Z" />
      </g>
      <g stroke="#bae6fd" strokeOpacity="0.38" strokeWidth="1" fill="none">
        <line x1="418" y1="128" x2="430" y2="128" />
        <line x1="418" y1="148" x2="430" y2="148" />
        <rect x="520" y="168" width="8" height="16" />
        <rect x="535" y="168" width="8" height="16" />
        <rect x="550" y="168" width="8" height="16" />
      </g>

      {/* ─── CENTER (625..975): Boudhanath Stupa with Wisdom Eyes, Prayer Flags, Birds & Yaks ─── */}
      <g fill="#071526">
        {/* Flanking Courtyard Prayer Shrines */}
        <rect x="614" y="166" width="26" height="26" />
        <path d="M610 166 L627 150 L644 166 Z" />
        <rect x="960" y="166" width="26" height="26" />
        <path d="M956 166 L973 150 L990 166 Z" />

        {/* Three-Tiered Whitewashed Mandala Base */}
        <rect x="688" y="176" width="224" height="16" />
        <rect x="706" y="166" width="188" height="11" />
        <rect x="724" y="157" width="152" height="10" />

        {/* Iconic Semicircular Boudhanath Dome */}
        <path d="M736 158 A64 56 0 0 1 864 158 Z" />

        {/* Square Harmika */}
        <rect x="783" y="96" width="34" height="16" rx="1" />

        {/* 13-Step Conical Spire (Bodhisattva Stages) */}
        <path d="M786 96 L800 58 L814 96 Z" />
        {/* Parasol & Golden Gajur */}
        <ellipse cx="800" cy="56" rx="8" ry="2.2" />
        <line x1="800" y1="45" x2="800" y2="58" stroke="#071526" strokeWidth="2" />
        <circle cx="800" cy="49" r="2.3" />
      </g>

      {/* Boudhanath Details: Buddha Wisdom Eyes, Spire Rings, Terraces & Catenary Prayer Flags */}
      <g stroke="#bae6fd" strokeOpacity="0.52" strokeWidth="1" fill="none">
        {/* Harmika Eyes of Buddha & Third Eye */}
        <path d="M789 104 Q793 101 797 104 Q793 106.5 789 104 Z" />
        <path d="M803 104 Q807 101 811 104 Q807 106.5 803 104 Z" />
        <circle cx="793" cy="104" r="0.9" fill="#bae6fd" fillOpacity="0.65" />
        <circle cx="807" cy="104" r="0.9" fill="#bae6fd" fillOpacity="0.65" />
        <circle cx="800" cy="100.5" r="1.2" fill="#7dd3fc" fillOpacity="0.7" />
        {/* Nose Question-Mark Symbol (Ek) */}
        <path d="M799.2 106 C798.5 108, 801.5 108.5, 800 110.5" strokeLinecap="round" />

        {/* 13 Spire Tier Lines */}
        <line x1="789" y1="90" x2="811" y2="90" strokeOpacity="0.4" />
        <line x1="791" y1="84" x2="809" y2="84" strokeOpacity="0.4" />
        <line x1="793" y1="78" x2="807" y2="78" strokeOpacity="0.4" />
        <line x1="795" y1="72" x2="805" y2="72" strokeOpacity="0.4" />
        <line x1="797" y1="66" x2="803" y2="66" strokeOpacity="0.4" />

        {/* Terrace Step Outlines */}
        <line x1="710" y1="171" x2="890" y2="171" strokeOpacity="0.32" />
        <line x1="728" y1="162" x2="872" y2="162" strokeOpacity="0.32" />
      </g>

      {/* Four Sweeping Catenary Prayer-Flag Strings Draped From Boudha Spire */}
      <g stroke="#0f2942" strokeOpacity="0.65" strokeWidth="1.2" fill="none">
        <path d="M796 68 Q715 118 627 152" />
        <path d="M794 76 Q736 122 692 176" />
        <path d="M804 68 Q885 118 973 152" />
        <path d="M806 76 Q864 122 908 176" />
      </g>
      {/* Subtle Traditional Flaglets Along the Garland Strings */}
      <g fill="#7dd3fc" fillOpacity="0.42">
        <rect x="656" y="138" width="4" height="5" transform="rotate(-18 656 138)" />
        <rect x="678" y="128" width="4" height="5" transform="rotate(-18 678 128)" />
        <rect x="702" y="117" width="4" height="5" transform="rotate(-20 702 117)" />
        <rect x="726" y="105" width="4" height="5" transform="rotate(-22 726 105)" />
        <rect x="750" y="92" width="4" height="5" transform="rotate(-24 750 92)" />
        <rect x="846" y="92" width="4" height="5" transform="rotate(24 846 92)" />
        <rect x="870" y="105" width="4" height="5" transform="rotate(22 870 105)" />
        <rect x="894" y="117" width="4" height="5" transform="rotate(20 894 117)" />
        <rect x="918" y="128" width="4" height="5" transform="rotate(18 918 128)" />
        <rect x="940" y="138" width="4" height="5" transform="rotate(18 940 138)" />
      </g>

      {/* Three Fine-Line Grazing Yaks Along the Foreground Slope */}
      <g stroke="#bae6fd" strokeOpacity="0.48" strokeWidth="1.1" fill="#071526" strokeLinejoin="round">
        {/* Yak 1 */}
        <path d="M846 196 L852 186 L868 186 L873 191 L871 199 L867 199 L866 195 L854 195 L853 199 L848 199 Z" />
        {/* Yak 2 */}
        <path d="M882 199 L888 189 L906 189 L912 195 L910 203 L905 203 L904 198 L890 198 L889 203 L884 203 Z" />
        {/* Yak 3 (small calf) */}
        <path d="M918 194 L922 187 L934 187 L938 191 L936 197 L933 197 L932 194 L923 194 L922 197 L919 197 Z" />
      </g>

      {/* ─── MID-RIGHT (1000..1205): Kathmandu / Patan Durbar Newari Courtyard Palace ─── */}
      <g fill="#071526">
        <rect x="1002" y="156" width="202" height="36" />
        {/* Left Wing Pavilion */}
        <rect x="1012" y="136" width="44" height="20" />
        <path d="M1004 138 L1034 118 L1064 138 Z" />
        <path d="M1014 122 L1034 108 L1054 122 Z" />
        {/* Central Taleju-Style Royal Wing */}
        <rect x="1064" y="128" width="76" height="28" />
        <path d="M1054 132 L1102 110 L1150 132 Z" />
        <rect x="1082" y="102" width="40" height="12" />
        <path d="M1072 106 L1102 84 L1132 106 Z" />
        <line x1="1102" y1="76" x2="1102" y2="86" stroke="#071526" strokeWidth="1.8" />
        {/* Right Wing Pavilion */}
        <rect x="1148" y="138" width="46" height="18" />
        <path d="M1140 140 L1171 120 L1202 140 Z" />
      </g>
      {/* Subtle Carved Newari Windows & Courtyard Colonnade Lines */}
      <g stroke="#bae6fd" strokeOpacity="0.38" strokeWidth="1" fill="none">
        <rect x="1022" y="164" width="12" height="16" />
        <rect x="1044" y="164" width="12" height="16" />
        <rect x="1076" y="162" width="14" height="18" />
        <rect x="1096" y="162" width="14" height="18" />
        <rect x="1116" y="162" width="14" height="18" />
        <rect x="1156" y="164" width="12" height="16" />
        <rect x="1176" y="164" width="12" height="16" />
        <line x1="1010" y1="154" x2="1194" y2="154" />
      </g>

      {/* ─── RIGHT (1235..1405): Iconic 5-Tiered Nyatapola Pagoda (Bhaktapur) ─── */}
      <g fill="#071526">
        {/* Five-Tiered Plinth Stairway Base */}
        <rect x="1244" y="180" width="152" height="12" />
        <rect x="1256" y="172" width="128" height="8" />
        <rect x="1268" y="164" width="104" height="8" />
        <rect x="1280" y="156" width="80" height="8" />
        {/* Tier 1 Core & Eave */}
        <rect x="1290" y="138" width="60" height="18" />
        <path d="M1260 140 Q1320 130 1380 140 L1366 126 Q1320 120 1274 126 Z" />
        {/* Tier 2 */}
        <rect x="1296" y="114" width="48" height="14" />
        <path d="M1270 116 Q1320 107 1370 116 L1358 103 Q1320 98 1282 103 Z" />
        {/* Tier 3 */}
        <rect x="1302" y="92" width="36" height="13" />
        <path d="M1280 94 Q1320 86 1360 94 L1349 82 Q1320 77 1291 82 Z" />
        {/* Tier 4 */}
        <rect x="1307" y="72" width="26" height="11" />
        <path d="M1290 74 Q1320 67 1350 74 L1341 63 Q1320 59 1299 63 Z" />
        {/* Tier 5 Roof & Finial */}
        <path d="M1298 56 Q1320 42 1342 56 L1334 48 L1320 35 L1306 48 Z" />
        <line x1="1320" y1="26" x2="1320" y2="37" stroke="#071526" strokeWidth="1.8" />
        <circle cx="1320" cy="31" r="2.2" />
      </g>
      <g stroke="#bae6fd" strokeOpacity="0.4" strokeWidth="1" fill="none">
        <rect x="1304" y="160" width="32" height="24" />
        <line x1="1304" y1="168" x2="1336" y2="168" />
        <line x1="1304" y1="176" x2="1336" y2="176" />
      </g>

      {/* ─── FAR RIGHT (1425..1600): Mountain Gompa, Darchok Prayer Pole & Pines ─── */}
      <g fill="#071526">
        <rect x="1434" y="166" width="54" height="26" />
        <path d="M1428 166 L1461 148 L1494 166 Z" />
        <rect x="1454" y="138" width="14" height="10" />
        {/* Darchok Tall Prayer Flag Pole */}
        <rect x="1508" y="122" width="2.2" height="70" />
        {/* Alpine Pines */}
        <path d="M1524 192 L1536 150 L1548 192 Z" />
        <path d="M1546 192 L1560 142 L1574 192 Z" />
        <path d="M1570 192 L1582 158 L1594 192 Z" />
      </g>
      <g stroke="#bae6fd" strokeOpacity="0.34" strokeWidth="1" fill="none">
        <rect x="1444" y="172" width="8" height="10" />
        <rect x="1457" y="172" width="8" height="10" />
        <rect x="1470" y="172" width="8" height="10" />
      </g>

      {/* Soaring Himalayan Birds */}
      <g stroke="#0f2942" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M686 92 Q690 87 694 92 Q698 87 702 92" />
        <path d="M708 82 Q711 78 714 82 Q717 78 720 82" />
        <path d="M876 88 Q880 83 884 88 Q888 83 892 88" />
        <path d="M898 96 Q901 92 904 96 Q907 92 910 96" />
        <path d="M1412 94 Q1416 90 1420 94 Q1424 90 1428 94" />
        <path d="M1432 86 Q1435 82 1438 86 Q1441 82 1444 86" />
      </g>
    </svg>
  );
}

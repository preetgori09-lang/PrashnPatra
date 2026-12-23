import DOMPurify from 'dompurify';

export type DiagramCategory = 'economics' | 'mathematics' | 'science';

export interface DiagramTemplate {
  id: string;
  category: DiagramCategory;
  title: string;
  caption: string;
  svg: string;
}

export function sanitizeDiagramSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover', 'onfocus'],
  });
}

export const SVG_DIAGRAM_TEMPLATES: DiagramTemplate[] = [
  // ECONOMICS
  {
    id: 'demand_supply',
    category: 'economics',
    title: 'Demand & Supply Equilibrium',
    caption: 'Fig: Market Equilibrium (Price vs. Quantity)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="320" height="196">
      <rect width="360" height="220" fill="#ffffff"/>
      <line x1="56" y1="24" x2="56" y2="182" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="56" y1="182" x2="328" y2="182" stroke="#0f172a" stroke-width="1.8"/>
      <polygon points="56,18 51,28 61,28" fill="#0f172a"/>
      <polygon points="334,182 324,177 324,187" fill="#0f172a"/>
      <line x1="86" y1="44" x2="292" y2="162" stroke="#0f172a" stroke-width="2"/>
      <line x1="86" y1="162" x2="292" y2="44" stroke="#0f172a" stroke-width="2" stroke-dasharray="6,3"/>
      <line x1="56" y1="103" x2="189" y2="103" stroke="#475569" stroke-width="1.1" stroke-dasharray="4,3"/>
      <line x1="189" y1="103" x2="189" y2="182" stroke="#475569" stroke-width="1.1" stroke-dasharray="4,3"/>
      <circle cx="189" cy="103" r="4.5" fill="#0f172a"/>
      <text x="197" y="99" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">E (Eq.)</text>
      <text x="296" y="166" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">D</text>
      <text x="74" y="42" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">D</text>
      <text x="296" y="46" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">S</text>
      <text x="73" y="168" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">S</text>
      <text x="34" y="107" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">P*</text>
      <text x="181" y="198" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Q*</text>
      <text x="12" y="114" font-family="Arial, sans-serif" font-size="11" fill="#0f172a" transform="rotate(-90 12 114)">Price (₹)</text>
      <text x="155" y="213" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">Quantity (Units)</text>
      <text x="42" y="196" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">O</text>
    </svg>`,
  },
  {
    id: 'ppf',
    category: 'economics',
    title: 'Production Possibility Frontier (PPF)',
    caption: 'Fig: Production Possibility Curve (PPC)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="320" height="196">
      <rect width="360" height="220" fill="#ffffff"/>
      <line x1="58" y1="24" x2="58" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="58" y1="180" x2="324" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <polygon points="58,18 53,28 63,28" fill="#0f172a"/>
      <polygon points="330,180 320,175 320,185" fill="#0f172a"/>
      <path d="M58 50 Q 210 58 274 180" fill="none" stroke="#0f172a" stroke-width="2.2"/>
      <circle cx="152" cy="75" r="3.5" fill="#0f172a"/>
      <circle cx="222" cy="117" r="3.5" fill="#0f172a"/>
      <circle cx="122" cy="136" r="3.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
      <circle cx="268" cy="74" r="3.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
      <text x="150" y="65" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">A</text>
      <text x="230" y="114" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">B</text>
      <text x="128" y="140" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">U (Inefficient)</text>
      <text x="230" y="68" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">V (Unattainable)</text>
      <text x="38" y="54" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">P</text>
      <text x="272" y="196" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">P'</text>
      <text x="16" y="112" font-family="Arial, sans-serif" font-size="11" fill="#0f172a" transform="rotate(-90 16 112)">Good Y (Wheat)</text>
      <text x="155" y="211" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">Good X (Cloth)</text>
      <text x="44" y="195" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">O</text>
    </svg>`,
  },
  {
    id: 'elasticity',
    category: 'economics',
    title: 'Elasticity of Demand Curves',
    caption: 'Fig: Price Elasticity of Demand (Ed = 0, ∞, 1, >1, <1)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="320" height="196">
      <rect width="360" height="220" fill="#ffffff"/>
      <line x1="54" y1="22" x2="54" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="54" y1="180" x2="328" y2="180" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="112" y1="36" x2="112" y2="180" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="54" y1="60" x2="294" y2="60" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="76" y1="34" x2="306" y2="96" stroke="#0f172a" stroke-width="1.5" stroke-dasharray="5,3"/>
      <path d="M 88 34 Q 130 132 296 160" fill="none" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="162" y1="34" x2="216" y2="180" stroke="#0f172a" stroke-width="1.5" stroke-dasharray="2,2"/>
      <text x="117" y="46" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">Ed = 0</text>
      <text x="298" y="64" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">Ed = ∞</text>
      <text x="290" y="109" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">Ed &gt; 1</text>
      <text x="256" y="150" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">Ed = 1</text>
      <text x="220" y="172" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">Ed &lt; 1</text>
      <text x="16" y="110" font-family="Arial, sans-serif" font-size="11" fill="#0f172a" transform="rotate(-90 16 110)">Price (P)</text>
      <text x="148" y="206" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">Quantity Demanded (Q)</text>
      <text x="41" y="194" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">O</text>
    </svg>`,
  },

  // MATHEMATICS
  {
    id: 'right_triangle',
    category: 'mathematics',
    title: 'Right-Angled Triangle (Pythagoras)',
    caption: 'Fig: Right-Angled Triangle △ABC (∠B = 90°)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 210" width="300" height="186">
      <rect width="340" height="210" fill="#ffffff"/>
      <polygon points="82,36 82,166 266,166" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/>
      <polyline points="82,148 100,148 100,166" fill="none" stroke="#0f172a" stroke-width="1.5"/>
      <path d="M 232 166 A 34 34 0 0 1 241 146" fill="none" stroke="#0f172a" stroke-width="1.4"/>
      <text x="72" y="28" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">A</text>
      <text x="66" y="176" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">B</text>
      <text x="274" y="176" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">C</text>
      <text x="106" y="159" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">90°</text>
      <text x="218" y="157" font-family="Arial, sans-serif" font-size="12" font-style="italic" fill="#0f172a">θ</text>
      <text x="18" y="106" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">Perp. (p)</text>
      <text x="150" y="186" font-family="Arial, sans-serif" font-size="11" fill="#0f172a">Base (b)</text>
      <text x="176" y="90" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a" transform="rotate(35 176 90)">Hypotenuse (h)</text>
      <text x="118" y="204" font-family="Arial, sans-serif" font-size="10.5" fill="#475569">h² = p² + b²</text>
    </svg>`,
  },
  {
    id: 'circle_tangent',
    category: 'mathematics',
    title: 'Circle with Tangent & Chord',
    caption: 'Fig: Circle with Centre O, Tangent PQ and Chord AB',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 210" width="300" height="186">
      <rect width="340" height="210" fill="#ffffff"/>
      <circle cx="152" cy="96" r="64" fill="none" stroke="#0f172a" stroke-width="2"/>
      <circle cx="152" cy="96" r="3" fill="#0f172a"/>
      <line x1="152" y1="96" x2="152" y2="160" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="60" y1="160" x2="262" y2="160" stroke="#0f172a" stroke-width="2"/>
      <polyline points="152,148 164,148 164,160" fill="none" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="99" y1="60" x2="207" y2="63" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="152" y1="96" x2="196" y2="142" stroke="#475569" stroke-width="1.3" stroke-dasharray="4,3"/>
      <text x="138" y="92" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">O</text>
      <text x="157" y="132" font-family="Arial, sans-serif" font-size="11" font-style="italic" fill="#0f172a">r</text>
      <text x="50" y="177" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">P</text>
      <text x="148" y="177" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">T</text>
      <text x="266" y="177" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Q</text>
      <text x="85" y="57" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">A</text>
      <text x="212" y="64" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">B</text>
      <text x="128" y="198" font-family="Arial, sans-serif" font-size="10.5" fill="#475569">Tangent PTQ ⊥ OT (90°)</text>
    </svg>`,
  },
  {
    id: 'coord_bar',
    category: 'mathematics',
    title: 'Coordinate Axes & Bar Chart',
    caption: 'Fig: Sample Bar Graph on Cartesian Axes',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="320" height="196">
      <rect width="360" height="220" fill="#ffffff"/>
      <line x1="56" y1="146" x2="320" y2="146" stroke="#cbd5e1" stroke-width="0.9"/>
      <line x1="56" y1="110" x2="320" y2="110" stroke="#cbd5e1" stroke-width="0.9"/>
      <line x1="56" y1="74" x2="320" y2="74" stroke="#cbd5e1" stroke-width="0.9"/>
      <line x1="56" y1="38" x2="320" y2="38" stroke="#cbd5e1" stroke-width="0.9"/>
      <line x1="56" y1="24" x2="56" y2="182" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="56" y1="182" x2="326" y2="182" stroke="#0f172a" stroke-width="1.8"/>
      <rect x="82" y="110" width="38" height="72" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="140" y="64" width="38" height="118" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="198" y="88" width="38" height="94" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="256" y="46" width="38" height="136" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
      <text x="36" y="185" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">0</text>
      <text x="32" y="149" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">20</text>
      <text x="32" y="113" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">40</text>
      <text x="32" y="77" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">60</text>
      <text x="32" y="41" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">80</text>
      <text x="95" y="198" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">A</text>
      <text x="155" y="198" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">B</text>
      <text x="213" y="198" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">C</text>
      <text x="271" y="198" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">D</text>
      <text x="16" y="115" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a" transform="rotate(-90 16 115)">Frequency</text>
      <text x="165" y="213" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">Categories (X)</text>
    </svg>`,
  },

  // SCIENCE
  {
    id: 'electric_circuit',
    category: 'science',
    title: 'Simple Electric Circuit',
    caption: 'Fig: Closed Electric Circuit with Battery, Key, Ammeter & Resistor',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" width="320" height="186">
      <rect width="360" height="210" fill="#ffffff"/>
      <polyline points="145,56 72,56 72,158 156,158" fill="none" stroke="#0f172a" stroke-width="2"/>
      <polyline points="205,56 292,56 292,158 208,158" fill="none" stroke="#0f172a" stroke-width="2"/>
      <polyline points="145,56 153,45 162,67 171,45 180,67 189,45 198,67 205,56" fill="none" stroke="#0f172a" stroke-width="2"/>
      <text x="169" y="36" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">R</text>
      <circle cx="292" cy="107" r="15" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
      <text x="287" y="111" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">A</text>
      <line x1="156" y1="158" x2="173" y2="158" stroke="#0f172a" stroke-width="2"/>
      <line x1="173" y1="142" x2="173" y2="174" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="181" y1="150" x2="181" y2="166" stroke="#0f172a" stroke-width="3.2"/>
      <line x1="189" y1="142" x2="189" y2="174" stroke="#0f172a" stroke-width="2.2"/>
      <line x1="197" y1="150" x2="197" y2="166" stroke="#0f172a" stroke-width="3.2"/>
      <line x1="197" y1="158" x2="208" y2="158" stroke="#0f172a" stroke-width="2"/>
      <text x="158" y="138" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">+</text>
      <text x="200" y="138" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">−</text>
      <text x="163" y="191" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">Battery (V)</text>
      <circle cx="72" cy="107" r="14" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
      <text x="67" y="111" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">K</text>
      <polygon points="105,56 115,51 115,61" fill="#0f172a"/>
      <text x="104" y="45" font-family="Arial, sans-serif" font-size="10.5" font-style="italic" fill="#0f172a">I</text>
    </svg>`,
  },
  {
    id: 'ray_diagram',
    category: 'science',
    title: 'Concave Mirror Ray Diagram',
    caption: 'Fig: Ray Diagram for Concave Mirror (Object beyond C)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200" width="320" height="178">
      <rect width="360" height="200" fill="#ffffff"/>
      <line x1="20" y1="108" x2="328" y2="108" stroke="#0f172a" stroke-width="1.4"/>
      <path d="M 278 32 Q 308 108 278 184" fill="none" stroke="#0f172a" stroke-width="2.4"/>
      <line x1="283" y1="42" x2="292" y2="36" stroke="#475569" stroke-width="1.2"/>
      <line x1="288" y1="68" x2="297" y2="62" stroke="#475569" stroke-width="1.2"/>
      <line x1="292" y1="98" x2="301" y2="92" stroke="#475569" stroke-width="1.2"/>
      <line x1="291" y1="130" x2="300" y2="124" stroke="#475569" stroke-width="1.2"/>
      <line x1="285" y1="162" x2="294" y2="156" stroke="#475569" stroke-width="1.2"/>
      <line x1="88" y1="108" x2="88" y2="56" stroke="#0f172a" stroke-width="2"/>
      <polygon points="88,52 83,61 93,61" fill="#0f172a"/>
      <line x1="88" y1="56" x2="285" y2="56" stroke="#0f172a" stroke-width="1.4"/>
      <line x1="285" y1="56" x2="152" y2="162" stroke="#0f172a" stroke-width="1.4" stroke-dasharray="5,3"/>
      <line x1="88" y1="56" x2="225" y2="162" stroke="#0f172a" stroke-width="1.4"/>
      <circle cx="152" cy="108" r="3" fill="#0f172a"/>
      <circle cx="222" cy="108" r="3" fill="#0f172a"/>
      <circle cx="293" cy="108" r="3" fill="#0f172a"/>
      <text x="148" y="124" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">C</text>
      <text x="219" y="124" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">F</text>
      <text x="301" y="124" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">P</text>
      <text x="80" y="45" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">A</text>
      <text x="80" y="124" font-family="Arial, sans-serif" font-size="10.5" fill="#0f172a">B</text>
      <text x="180" y="108" font-family="Arial, sans-serif" font-size="9" fill="#475569"> </text>
    </svg>`,
  },
  {
    id: 'ph_scale',
    category: 'science',
    title: 'pH Scale (0 to 14)',
    caption: 'Fig: pH Scale — Acidic (0–6), Neutral (7), Basic (8–14)',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 150" width="320" height="133">
      <rect width="360" height="150" fill="#ffffff"/>
      <rect x="20" y="54" width="149" height="32" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="169" y="54" width="22" height="32" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
      <rect x="191" y="54" width="149" height="32" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
      <text x="64" y="42" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#0f172a">← ACIDIC</text>
      <text x="159" y="42" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">NEUTRAL</text>
      <text x="242" y="42" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#0f172a">BASIC →</text>
      <text x="25" y="104" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">0</text>
      <text x="68" y="104" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">2</text>
      <text x="114" y="104" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">4</text>
      <text x="176" y="104" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">7</text>
      <text x="234" y="104" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">10</text>
      <text x="280" y="104" font-family="Arial, sans-serif" font-size="10" fill="#0f172a">12</text>
      <text x="326" y="104" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#0f172a">14</text>
      <text x="24" y="128" font-family="Arial, sans-serif" font-size="9.5" fill="#475569">Strong Acid (HCl)</text>
      <text x="148" y="128" font-family="Arial, sans-serif" font-size="9.5" fill="#475569">Pure Water</text>
      <text x="258" y="128" font-family="Arial, sans-serif" font-size="9.5" fill="#475569">Strong Base (NaOH)</text>
      <text x="148" y="22" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#0f172a">pH Scale (0 – 14)</text>
    </svg>`,
  },
];

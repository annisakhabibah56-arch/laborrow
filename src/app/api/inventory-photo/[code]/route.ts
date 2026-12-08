import { NextRequest } from 'next/server';

type Theme = { bg: string; accent: string; secondary: string; label: string; icon: string };

function getVisualSpec(code: string): Theme {
  // PERANGKAT JARINGAN & SERVER
  if (code === 'INV-KOM1-001' || code === 'INV-KOM2-001') {
    return {
      bg: '#fff7ed',
      accent: '#ea580c',
      secondary: '#f97316',
      label: code === 'INV-KOM1-001' ? 'Router MikroTik' : 'Managed Switch 24P',
      icon: `
        <rect x="118" y="92" width="164" height="46" rx="7" fill="#090d16" stroke="#ea580c" stroke-width="3"/>
        <circle cx="138" cy="115" r="5" fill="#f97316"/>
        <circle cx="154" cy="115" r="5" fill="#fb923c"/>
        <rect x="176" y="106" width="18" height="18" rx="2" fill="#27272a" stroke="#f97316" stroke-width="1.5"/>
        <rect x="200" y="106" width="18" height="18" rx="2" fill="#27272a" stroke="#f97316" stroke-width="1.5"/>
        <rect x="224" y="106" width="18" height="18" rx="2" fill="#f97316"/>
        <rect x="248" y="106" width="18" height="18" rx="2" fill="#27272a" stroke="#f97316" stroke-width="1.5"/>
      `,
    };
  }
  if (code === 'INV-KOM2-002') {
    return {
      bg: '#fafafa',
      accent: '#090d16',
      secondary: '#f97316',
      label: 'Access Point UniFi',
      icon: `
        <circle cx="200" cy="116" r="46" fill="#090d16" stroke="#ea580c" stroke-width="4"/>
        <circle cx="200" cy="116" r="24" fill="none" stroke="#f97316" stroke-width="4"/>
        <circle cx="200" cy="116" r="7" fill="#fb923c"/>
      `,
    };
  }
  if (code === 'INV-SRV-001') {
    return {
      bg: '#fff7ed',
      accent: '#ea580c',
      secondary: '#f97316',
      label: 'Optical Power Meter',
      icon: `
        <rect x="158" y="68" width="84" height="106" rx="10" fill="#090d16" stroke="#ea580c" stroke-width="3"/>
        <rect x="172" y="82" width="56" height="34" rx="4" fill="#18181b"/>
        <text x="200" y="104" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold" fill="#f97316">-14.2 dBm</text>
        <circle cx="184" cy="138" r="6" fill="#f97316"/>
        <circle cx="216" cy="138" r="6" fill="#fb923c"/>
      `,
    };
  }

  // MIKROKONTROLER & ELEKTRONIKA
  if (code === 'INV-KOM3-001' || code === 'INV-KOM4-001') {
    return {
      bg: '#fff7ed',
      accent: '#ea580c',
      secondary: '#f97316',
      label: code === 'INV-KOM3-001' ? 'Kit Arduino Uno R3' : 'Kit IoT ESP32',
      icon: `
        <rect x="132" y="78" width="136" height="88" rx="8" fill="#090d16" stroke="#ea580c" stroke-width="3"/>
        <rect x="124" y="92" width="18" height="24" rx="2" fill="#f97316"/>
        <rect x="172" y="104" width="46" height="34" rx="3" fill="#27272a" stroke="#f97316" stroke-width="2"/>
        <circle cx="244" cy="96" r="5" fill="#f97316"/>
        <circle cx="244" cy="114" r="5" fill="#fb923c"/>
        <line x1="150" y1="84" x2="246" y2="84" stroke="#a1a1aa" stroke-width="3" stroke-dasharray="4 4"/>
        <line x1="150" y1="158" x2="246" y2="158" stroke="#a1a1aa" stroke-width="3" stroke-dasharray="4 4"/>
      `,
    };
  }
  if (code === 'INV-KOM4-002') {
    return {
      bg: '#fafafa',
      accent: '#ea580c',
      secondary: '#090d16',
      label: 'Multimeter Digital',
      icon: `
        <rect x="160" y="68" width="80" height="106" rx="10" fill="#f97316" stroke="#090d16" stroke-width="3"/>
        <rect x="172" y="80" width="56" height="32" rx="4" fill="#090d16"/>
        <circle cx="200" cy="140" r="18" fill="#090d16" stroke="#fb923c" stroke-width="3"/>
        <line x1="200" y1="126" x2="200" y2="154" stroke="#f97316" stroke-width="4"/>
      `,
    };
  }

  // LABORATORIUM BIOLOGI
  if (code === 'INV-BIO-001' || code === 'INV-BIO-002') {
    return {
      bg: '#fafafa',
      accent: '#090d16',
      secondary: '#f97316',
      label: code === 'INV-BIO-001' ? 'Mikroskop Binokuler' : 'Mikroskop Monokuler',
      icon: `
        <rect x="152" y="164" width="96" height="12" rx="5" fill="#090d16"/>
        <path d="M 218 164 Q 244 125 214 92" fill="none" stroke="#27272a" stroke-width="10" stroke-linecap="round"/>
        <rect x="184" y="66" width="18" height="48" rx="4" transform="rotate(-22 193 90)" fill="#f97316"/>
        <rect x="164" y="132" width="56" height="6" rx="2" fill="#090d16"/>
        <circle cx="222" cy="134" r="8" fill="#ea580c"/>
      `,
    };
  }
  if (code.startsWith('INV-BIO')) {
    return {
      bg: '#fff7ed',
      accent: '#ea580c',
      secondary: '#f97316',
      label: code === 'INV-BIO-003' ? 'Torso Anatomi' : 'Kit Bedah & Preparat',
      icon: `
        <rect x="138" y="80" width="124" height="82" rx="8" fill="#090d16" stroke="#ea580c" stroke-width="3"/>
        <circle cx="176" cy="121" r="20" fill="#27272a" stroke="#f97316" stroke-width="3"/>
        <circle cx="176" cy="121" r="7" fill="#fb923c"/>
        <line x1="210" y1="106" x2="246" y2="106" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
        <line x1="210" y1="121" x2="240" y2="121" stroke="#fb923c" stroke-width="4" stroke-linecap="round"/>
        <line x1="210" y1="136" x2="246" y2="136" stroke="#a1a1aa" stroke-width="4" stroke-linecap="round"/>
      `,
    };
  }

  // LABORATORIUM FISIKA
  if (code === 'INV-FIS-001' || code === 'INV-FIS-002') {
    return {
      bg: '#fff7ed',
      accent: '#ea580c',
      secondary: '#f97316',
      label: code === 'INV-FIS-001' ? 'Osiloskop Digital' : 'Power Supply AC/DC',
      icon: `
        <rect x="130" y="76" width="140" height="90" rx="10" fill="#090d16"/>
        <rect x="144" y="90" width="112" height="44" rx="4" fill="#18181b" stroke="#ea580c" stroke-width="2"/>
        <path d="M 150 112 Q 166 94 182 112 T 214 112 T 248 112" fill="none" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="162" cy="150" r="7" fill="#f97316"/>
        <circle cx="186" cy="150" r="7" fill="#fb923c"/>
        <rect x="216" y="144" width="38" height="12" rx="3" fill="#52525b"/>
      `,
    };
  }
  if (code.startsWith('INV-FIS')) {
    return {
      bg: '#fafafa',
      accent: '#090d16',
      secondary: '#f97316',
      label: code === 'INV-FIS-003' ? 'Kit Bangku Optik' : code === 'INV-FIS-004' ? 'Jangka Sorong Digital' : 'Kit Mekanika',
      icon: `
        <rect x="120" y="106" width="160" height="22" rx="4" fill="#090d16" stroke="#ea580c" stroke-width="2.5"/>
        <rect x="144" y="84" width="28" height="62" rx="4" fill="#f97316"/>
        <rect x="150" y="94" width="16" height="16" rx="2" fill="#090d16"/>
        <line x1="184" y1="117" x2="266" y2="117" stroke="#fb923c" stroke-width="2" stroke-dasharray="4 4"/>
      `,
    };
  }

  // LABORATORIUM KIMIA
  if (code === 'INV-KIM-001' || code === 'INV-KIM-005') {
    return {
      bg: '#fafafa',
      accent: '#090d16',
      secondary: '#f97316',
      label: code === 'INV-KIM-001' ? 'Neraca Analitik 0.001g' : 'Hot Plate Stirrer',
      icon: `
        <rect x="142" y="72" width="116" height="62" rx="6" fill="#f4f4f5" stroke="#ea580c" stroke-width="2.5"/>
        <rect x="132" y="134" width="136" height="36" rx="7" fill="#090d16"/>
        <rect x="164" y="144" width="72" height="16" rx="3" fill="#27272a"/>
        <circle cx="148" cy="152" r="5" fill="#f97316"/>
        <circle cx="252" cy="152" r="5" fill="#f97316"/>
      `,
    };
  }
  return {
    bg: '#fff7ed',
    accent: '#ea580c',
    secondary: '#090d16',
    label: code === 'INV-KIM-002' ? 'pH Meter Digital' : code === 'INV-KIM-003' ? 'Set Buret Titrasi' : 'Peralatan Gelas Kimia',
    icon: `
      <path d="M 168 72 L 184 72 L 184 98 L 206 154 Q 210 166 196 166 L 156 166 Q 142 166 146 154 L 168 98 Z" fill="#ffffff" stroke="#090d16" stroke-width="3.5"/>
      <path d="M 153 138 L 199 138 L 204 154 Q 207 163 196 163 L 156 163 Q 145 163 148 154 Z" fill="#f97316"/>
      <rect x="224" y="78" width="28" height="88" rx="4" fill="#ffffff" stroke="#090d16" stroke-width="3"/>
      <rect x="227" y="114" width="22" height="49" rx="2" fill="#27272a"/>
    `,
  };
}

function escapeXml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function GET(_req: NextRequest, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const spec = getVisualSpec(code.toUpperCase());

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
    <defs>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="9" cy="9" r="1.2" fill="${spec.accent}" opacity="0.16"/>
      </pattern>
    </defs>
    <rect width="400" height="240" fill="${spec.bg}"/>
    <rect width="400" height="240" fill="url(#dots)"/>
    ${spec.icon}
    <rect x="105" y="192" width="190" height="24" rx="12" fill="#090d16" stroke="${spec.secondary}" stroke-width="1.5"/>
    <text x="200" y="208" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#ffffff">
      ${escapeXml(spec.label)}
    </text>
  </svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'no-store',
    },
  });
}
/**
 * @module src/components/landing/ExploreIllustration
 * @responsibility Ilustraciones vectoriales con brillo verde para cada herramienta de Explorar.
 */

const ILLUSTRATIONS = {
  'breidy-asistente': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="34" fill="#132a1e" stroke="#4ade80" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Sloth face */}
      <ellipse cx="48" cy="46" rx="22" ry="19" fill="#8b6f56" />
      <ellipse cx="48" cy="48" rx="18" ry="15" fill="#d6c2ae" />
      {/* Eye patches */}
      <ellipse cx="40" cy="44" rx="5.5" ry="4.5" transform="rotate(-12 40 44)" fill="#4a3728" />
      <ellipse cx="56" cy="44" rx="5.5" ry="4.5" transform="rotate(12 56 44)" fill="#4a3728" />
      {/* Happy eyes */}
      <path d="M37.5 44c1.2-1.5 3.8-1.5 5 0" stroke="#f5f6f1" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M53.5 44c1.2-1.5 3.8-1.5 5 0" stroke="#f5f6f1" strokeWidth="1.8" strokeLinecap="round" />
      {/* Nose & smile */}
      <ellipse cx="48" cy="49" rx="2.8" ry="2" fill="#2d2016" />
      <path d="M44.5 53c1.8 1.8 5.2 1.8 7 0" stroke="#2d2016" strokeWidth="1.6" strokeLinecap="round" />
      {/* AI chip badge */}
      <rect x="41" y="61" width="14" height="12" rx="3" fill="#0f291e" stroke="#6ee7b7" strokeWidth="1.4" />
      <path d="M45 65h6M45 69h6" stroke="#6ee7b7" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  'lector-facturas': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M30 22h36v52l-6-4-6 4-6-4-6 4-6-4-6 4V22z" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <path d="M38 34h20M38 42h14M38 50h18" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" />
      {/* Scan laser */}
      <line x1="22" y1="47" x2="74" y2="47" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
      <rect x="24" y="42" width="48" height="10" fill="#4ade80" fillOpacity="0.16" />
      {/* Sparkles */}
      <path d="M70 26l1.5 3.5L75 31l-3.5 1.5L70 36l-1.5-3.5L65 31l3.5-1.5L70 26z" fill="#6ee7b7" />
    </svg>
  ),
  'analista-margen': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="24" y="54" width="9" height="18" rx="2" fill="#264f3b" stroke="#6ee7b7" strokeWidth="1.4" />
      <rect x="38" y="44" width="9" height="28" rx="2" fill="#264f3b" stroke="#6ee7b7" strokeWidth="1.4" />
      <rect x="52" y="34" width="9" height="38" rx="2" fill="#347254" stroke="#6ee7b7" strokeWidth="1.4" />
      <path d="M24 44l14-11 11 6 17-15" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M58 24h8v8" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="62" cy="58" r="10" fill="#0f2419" stroke="#a7f3d0" strokeWidth="2" />
      <line x1="69" y1="65" x2="77" y2="73" stroke="#a7f3d0" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
  'narrador-reportes': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M28 24h28l10 10v38H28V24z" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <path d="M56 24v10h10" stroke="#6ee7b7" strokeWidth="1.6" />
      <path d="M36 42h22M36 50h18M36 58h12" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" />
      <rect x="50" y="48" width="24" height="18" rx="4" fill="#10291d" stroke="#4ade80" strokeWidth="1.6" />
      <path d="M56 55h12M56 60h8" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  'cumplimiento-ley8968': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M48 20l22 8v18c0 15-9.5 25-22 30-12.5-5-22-15-22-30V28l22-8z" fill="#173828" stroke="#6ee7b7" strokeWidth="1.8" />
      <path d="M39 48l6 6 13-13" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="65" cy="63" r="9" fill="#0f2419" stroke="#a7f3d0" strokeWidth="1.6" />
      <path d="M61.5 63l2.5 2.5 4.5-4.5" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  'pulso-sereno': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M18 52h14l6-16 8 28 7-18 5 6h18" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M62 34c8-2 14 2 14 10-6 2-12 0-14-10z" fill="#2d6a4f" stroke="#a7f3d0" strokeWidth="1.5" />
      <path d="M52 28l1.2 2.8L56 32l-2.8 1.2L52 36l-1.2-2.8L48 32l2.8-1.2L52 28z" fill="#6ee7b7" />
    </svg>
  ),
  'mapa-csv': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="20" y="34" width="22" height="28" rx="4" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <text x="31" y="52" textAnchor="middle" fill="#a7f3d0" fontSize="9" fontWeight="700" fontFamily="sans-serif">CSV</text>
      <path d="M42 48h12M54 34v28M54 34h10M54 48h10M54 62h10" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="64" y="28" width="14" height="10" rx="2.5" fill="#264f3b" stroke="#4ade80" strokeWidth="1.4" />
      <rect x="64" y="43" width="14" height="10" rx="2.5" fill="#264f3b" stroke="#4ade80" strokeWidth="1.4" />
      <rect x="64" y="58" width="14" height="10" rx="2.5" fill="#264f3b" stroke="#4ade80" strokeWidth="1.4" />
    </svg>
  ),
  'asistente-soporte': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M28 50v-4a20 20 0 0 1 40 0v4" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="22" y="46" width="8" height="16" rx="4" fill="#264f3b" stroke="#6ee7b7" strokeWidth="1.6" />
      <rect x="66" y="46" width="8" height="16" rx="4" fill="#264f3b" stroke="#6ee7b7" strokeWidth="1.6" />
      <circle cx="48" cy="52" r="13" fill="#173828" stroke="#a7f3d0" strokeWidth="1.5" />
      <circle cx="43.5" cy="50" r="1.6" fill="#a7f3d0" />
      <circle cx="52.5" cy="50" r="1.6" fill="#a7f3d0" />
      <path d="M44 55.5c2 2 6 2 8 0" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M68 62c0 6-6 9-14 9" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  'consulta-contribuyentes': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="22" y="28" width="46" height="34" rx="5" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <circle cx="35" cy="43" r="5" fill="#2d6a4f" stroke="#a7f3d0" strokeWidth="1.4" />
      <path d="M29 54c1.5-4 10.5-4 12 0" stroke="#a7f3d0" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M46 40h16M46 48h12" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="62" cy="58" r="10" fill="#0f2419" stroke="#4ade80" strokeWidth="2" />
      <path d="M58 58l3 3 5-5" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="69" y1="65" x2="77" y2="73" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
  'tipos-cambio': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="35" cy="46" r="14" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <text x="35" y="50" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">CRC</text>
      <circle cx="61" cy="46" r="14" fill="#264f3b" stroke="#4ade80" strokeWidth="1.6" />
      <text x="61" y="50" textAnchor="middle" fill="#ecfdf5" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">USD</text>
      <path d="M42 26c4-3 8-3 12 0" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M52 23l3 3-3 3" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M54 66c-4 3-8 3-12 0" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M44 63l-3 3 3 3" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  'reporte-iva': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="26" y="22" width="36" height="48" rx="4" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <text x="44" y="38" textAnchor="middle" fill="#a7f3d0" fontSize="11" fontWeight="800" fontFamily="sans-serif">IVA</text>
      <path d="M34 46h20M34 54h14" stroke="#6ee7b7" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="52" y="46" width="22" height="28" rx="4" fill="#0f2419" stroke="#4ade80" strokeWidth="1.6" />
      <rect x="56" y="51" width="14" height="5" rx="1.5" fill="#264f3b" />
      <circle cx="58" cy="62" r="1.5" fill="#6ee7b7" />
      <circle cx="63" cy="62" r="1.5" fill="#6ee7b7" />
      <circle cx="68" cy="62" r="1.5" fill="#6ee7b7" />
      <circle cx="58" cy="68" r="1.5" fill="#6ee7b7" />
      <circle cx="63" cy="68" r="1.5" fill="#6ee7b7" />
      <circle cx="68" cy="68" r="1.5" fill="#4ade80" />
    </svg>
  ),
  'cierre-mensual': (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="22" y="26" width="48" height="44" rx="5" fill="#173828" stroke="#6ee7b7" strokeWidth="1.6" />
      <path d="M22 38h48" stroke="#6ee7b7" strokeWidth="1.6" />
      <path d="M35 21v9M57 21v9" stroke="#a7f3d0" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="30" y="45" width="7" height="7" rx="1.5" fill="#264f3b" />
      <rect x="42" y="45" width="7" height="7" rx="1.5" fill="#264f3b" />
      <rect x="54" y="45" width="7" height="7" rx="1.5" fill="#264f3b" />
      <rect x="30" y="56" width="7" height="7" rx="1.5" fill="#264f3b" />
      <circle cx="65" cy="63" r="10" fill="#0f2419" stroke="#4ade80" strokeWidth="1.8" />
      <path d="M60.5 63l3 3 5.5-5.5" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
};

export default function ExploreIllustration({ slug }) {
  return (
    <div className="land-explore__illustration">
      {ILLUSTRATIONS[slug] ?? ILLUSTRATIONS['breidy-asistente']}
    </div>
  );
}

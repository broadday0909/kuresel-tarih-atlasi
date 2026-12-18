// Geodesic math, antimeridian-safe Great-Circle arcs, war phase builder & SVG cover fallback
(function () {
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const EARTH_RADIUS_KM = 6371;

  function haversineKm(lat1, lng1, lat2, lng2) {
    const dLat = (lat2 - lat1) * DEG2RAD;
    const dLng = (lng2 - lng1) * DEG2RAD;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatTravelMetrics(km, lang) {
    const caravanDays = Math.max(1, Math.round(km / 35));
    const shipDays = Math.max(1, Math.round(km / 180));
    const roundedKm = Math.round(km).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR');
    return {
      kmText: `${roundedKm} km`,
      caravanText: lang === 'en' ? `~${caravanDays} days` : `~${caravanDays} gün`,
      shipText: lang === 'en' ? `~${shipDays} days` : `~${shipDays} gün`
    };
  }

  function toVec3(lat, lng) {
    const phi = lat * DEG2RAD;
    const lam = lng * DEG2RAD;
    return [
      Math.cos(phi) * Math.cos(lam),
      Math.cos(phi) * Math.sin(lam),
      Math.sin(phi)
    ];
  }

  function toLatLng(v) {
    const lat = Math.asin(Math.max(-1, Math.min(1, v[2]))) * RAD2DEG;
    const lng = Math.atan2(v[1], v[0]) * RAD2DEG;
    return [lng, lat];
  }

  // Produces GeoJSON MultiLineString coordinates split cleanly across the +-180 antimeridian
  function greatCircleArc(startLng, startLat, endLng, endLat, segments = 44) {
    const a = toVec3(startLat, startLng);
    const b = toVec3(endLat, endLng);
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const omega = Math.acos(dot);

    const pts = [];
    if (omega < 1e-5) {
      pts.push([startLng, startLat], [endLng, endLat]);
    } else {
      const sinO = Math.sin(omega);
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const w1 = Math.sin((1 - t) * omega) / sinO;
        const w2 = Math.sin(t * omega) / sinO;
        const v = [
          w1 * a[0] + w2 * b[0],
          w1 * a[1] + w2 * b[1],
          w1 * a[2] + w2 * b[2]
        ];
        pts.push(toLatLng(v));
      }
    }

    // Split if consecutive longitudes cross +-180
    const lines = [[]];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i];
      const active = lines[lines.length - 1];
      if (active.length > 0) {
        const prev = active[active.length - 1];
        if (Math.abs(cur[0] - prev[0]) > 180) {
          lines.push([cur]);
          continue;
        }
      }
      active.push(cur);
    }
    return lines.filter(l => l.length >= 2);
  }

  function splitPolylineAntimeridian(coordsLatLng) {
    const lines = [[]];
    for (let i = 0; i < coordsLatLng.length; i++) {
      const p = coordsLatLng[i];
      const pt = [Number(p[1]), Number(p[0])]; // [lng, lat]
      const active = lines[lines.length - 1];
      if (active.length > 0) {
        const prev = active[active.length - 1];
        if (Math.abs(pt[0] - prev[0]) > 180) {
          lines.push([pt]);
          continue;
        }
      }
      active.push(pt);
    }
    return lines.filter(l => l.length >= 2);
  }

  // Radial positions for country war branches sprouting around a selected city
  function radialOffset(centerLat, centerLng, index, total, radiusDeg = 2.6) {
    const angle = (Math.PI * 2 * index) / Math.max(1, total) - Math.PI / 2;
    const cosLat = Math.max(0.35, Math.cos(centerLat * DEG2RAD));
    return {
      lat: Math.max(-80, Math.min(80, centerLat + Math.sin(angle) * radiusDeg * 0.72)),
      lng: centerLng + (Math.cos(angle) * radiusDeg) / cosLat
    };
  }

  // Resolves 3-phase battle simulation data for any selected war
  function buildBattlePhases(stop, war) {
    const DATA = window.AtlasData || {};
    const curatedMap = DATA.CURATED_BATTLE_SIMULATIONS || {};
    const textPool = `${war.short_tr || ''} ${war.title_tr || ''} ${war.desc_tr || ''}`.toLowerCase();

    // Check known curated key matches
    const keywordMap = [
      ['canakkale', 'canakkale', 'çanakkale', 'gelibolu', 'gallipoli'],
      ['istanbul', 'istanbul', 'fetih', '1453'],
      ['ankara', 'sakarya', 'polatlı', 'ankara'],
      ['kutahya', 'dumlupınar', 'büyük taarruz'],
      ['kars', 'malazgirt', 'ani', '1071'],
      ['konya', 'miryokefalon', 'selçuklu'],
      ['edirne', 'kosova', 'niğbolu', 'edirne'],
      ['londra', 'waterloo', 'trafalgar', 'britanya', 'armada'],
      ['paris', 'normandiya', 'd-day', 'bastille', 'valmy', 'verdun', 'marne'],
      ['roma', 'cannae', 'rubicon', 'sezar', 'actium'],
      ['atina', 'maraton', 'termopil', 'salamis', 'peloponez', 'iskender'],
      ['moskova', 'borodino', 'stalingrad', 'leningrad'],
      ['viyana', 'viyana'],
      ['kahire', 'kadeş'],
      ['turkistan', 'talas'],
      ['semerkant', 'cengiz', 'buhara', 'terek'],
      ['pekin', 'chibi', 'kızıl kayalar'],
      ['kyoto', 'sekigahara'],
      ['seul', 'myeongnyang'],
      ['meksiko', 'tenochtitlan'],
      ['newyork', 'gettysburg', 'lexington', 'saratoga'],
      ['kartaca', 'zama']
    ];

    let curatedKey = null;
    for (const [key, ...kws] of keywordMap) {
      if (kws.some(kw => textPool.includes(kw)) && curatedMap[key]) {
        curatedKey = key;
        break;
      }
    }
    if (!curatedKey && stop && curatedMap[stop.id]) {
      curatedKey = stop.id;
    }

    if (curatedKey && curatedMap[curatedKey] && Array.isArray(curatedMap[curatedKey].phases)) {
      return curatedMap[curatedKey].phases;
    }

    // Dynamic 3-phase tactical generator when curated entry is absent
    const baseLat = Number(war.lat || (stop && stop.lat) || 39);
    const baseLng = Number(war.lng || (stop && stop.lng) || 35);
    const titleTr = war.title_tr || war.short_tr || (stop ? stop.title : 'Tarihsel Harekât');
    const titleEn = war.title_en || war.short_en || titleTr;
    const descTr = war.desc_tr || (stop ? stop.description : '');
    const descEn = war.desc_en || (stop ? stop.description_en : descTr);

    return [
      {
        btn_tr: '1. İntikal & Yığınak',
        btn_en: '1. Mobilization',
        title_tr: `${titleTr} — Cephe Açılışı`,
        title_en: `${titleEn} — Opening Deployment`,
        desc_tr: descTr,
        desc_en: descEn,
        forces_tr: war.forces_tr || 'Ana Kuvvetler & Stratejik Hatlar',
        forces_en: war.forces_en || 'Primary Forces & Strategic Lines',
        outcome_tr: war.outcome_tr || 'Stratejik mevzilenme tamamlandı.',
        outcome_en: war.outcome_en || 'Strategic positioning established.',
        focusLat: baseLat,
        focusLng: baseLng,
        vectors: [
          { startLat: baseLat - 1.6, startLng: baseLng - 2.2, endLat: baseLat, endLng: baseLng, type: 'attack', label: 'Ana Taarruz Kolu' },
          { startLat: baseLat + 1.1, startLng: baseLng + 1.8, endLat: baseLat + 0.1, endLng: baseLng + 0.2, type: 'defense', label: 'Savunma Hattı' }
        ],
        rings: [{ lat: baseLat, lng: baseLng, maxR: 0.7 }],
        markers: [{ lat: baseLat, lng: baseLng, icon: '⚔️', label: titleTr, label_en: titleEn, tacColor: '#ef4444' }]
      },
      {
        btn_tr: '2. Ana Çarpışma',
        btn_en: '2. Main Clash',
        title_tr: `${titleTr} — Kırılma Anı`,
        title_en: `${titleEn} — Decisive Engagement`,
        desc_tr: descTr,
        desc_en: descEn,
        forces_tr: war.forces_tr || 'Merkez ve Kanat Birlikleri',
        forces_en: war.forces_en || 'Center & Flank Formations',
        outcome_tr: war.outcome_tr || 'Cephede üstünlük sağlandı.',
        outcome_en: war.outcome_en || 'Tactical superiority achieved.',
        focusLat: baseLat,
        focusLng: baseLng,
        vectors: [
          { startLat: baseLat + 1.5, startLng: baseLng - 1.9, endLat: baseLat, endLng: baseLng, type: 'attack', label: 'Kuşatma Manevrası' },
          { startLat: baseLat - 1.3, startLng: baseLng + 1.6, endLat: baseLat, endLng: baseLng, type: 'defense', label: 'Karşı Harekât' }
        ],
        rings: [{ lat: baseLat, lng: baseLng, maxR: 0.9 }],
        markers: [{ lat: baseLat, lng: baseLng, icon: '💥', label: 'Merkez Muharebe Alanı', label_en: 'Central Battlefield', tacColor: '#f59e0b' }]
      },
      {
        btn_tr: '3. Stratejik Sonuç',
        btn_en: '3. Strategic Outcome',
        title_tr: `${titleTr} — Tarihsel Sonuç`,
        title_en: `${titleEn} — Historical Resolution`,
        desc_tr: war.outcome_tr || descTr,
        desc_en: war.outcome_en || descEn,
        forces_tr: war.forces_tr || 'Taraflar',
        forces_en: war.forces_en || 'Belligerents',
        outcome_tr: war.outcome_tr || 'Dönemin jeopolitik dengesi yeniden şekillendi.',
        outcome_en: war.outcome_en || 'Regional geopolitical balance reshaped.',
        focusLat: baseLat,
        focusLng: baseLng,
        vectors: [
          { startLat: baseLat, startLng: baseLng, endLat: baseLat + 1.4, endLng: baseLng + 2.1, type: 'defense', label: 'Hâkimiyet & Sonuç Hattı' }
        ],
        rings: [{ lat: baseLat, lng: baseLng, maxR: 0.8 }],
        markers: [{ lat: baseLat, lng: baseLng, icon: '🏆', label: war.outcome_tr || titleTr, label_en: war.outcome_en || titleEn, tacColor: '#fbbf24' }]
      }
    ];
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const coverCache = new Map();
  function createMuseumCoverSvgDataUri(stop, lang = 'tr') {
    if (!stop) return '';
    const cacheKey = `${stop.id}:${lang}`;
    if (coverCache.has(cacheKey)) return coverCache.get(cacheKey);

    const theme = stop.coverTheme || {};
    const primary = theme.primaryColor || '#1e293b';
    const secondary = theme.secondaryColor || '#04070f';
    const accent = theme.accentColor || '#d4af37';
    const cityName = escapeXml((lang === 'en' && stop.city_en ? stop.city_en : stop.city) || '');
    const title = escapeXml((lang === 'en' && stop.title_en ? stop.title_en : stop.title) || '').slice(0, 56);
    const era = escapeXml((lang === 'en' && stop.year_en ? stop.year_en : stop.year) || '');
    const icon = escapeXml(stop.icon || '🏛️');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#04070f"/>
          <stop offset="55%" stop-color="${primary}"/>
          <stop offset="100%" stop-color="${secondary}"/>
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="42%" r="48%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="#04070f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#bg)"/>
      <circle cx="480" cy="220" r="240" fill="url(#halo)"/>
      <path d="M0,440 L140,360 L290,410 L460,315 L640,395 L810,335 L960,390 L960,540 L0,540 Z" fill="#030712" opacity="0.72"/>
      <g transform="translate(480,195)">
        <circle r="78" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.75"/>
        <circle r="58" fill="rgba(4,7,15,0.6)" stroke="rgba(255,255,255,0.22)" stroke-width="1.4"/>
      </g>
      <text x="480" y="212" text-anchor="middle" font-size="44">${icon}</text>
      <text x="480" y="88" text-anchor="middle" fill="${accent}" font-family="sans-serif" font-size="13" font-weight="bold" letter-spacing="3">${cityName.toUpperCase()} • ${era}</text>
      <text x="480" y="330" text-anchor="middle" fill="#f8fafc" font-family="Georgia, serif" font-size="26" font-weight="bold">${title}</text>
      <line x1="380" y1="358" x2="580" y2="358" stroke="${accent}" stroke-width="1.5" opacity="0.65"/>
    </svg>`;
    const uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    coverCache.set(cacheKey, uri);
    return uri;
  }

  window.GeoUtils = {
    haversineKm,
    formatTravelMetrics,
    greatCircleArc,
    splitPolylineAntimeridian,
    radialOffset,
    buildBattlePhases,
    createMuseumCoverSvgDataUri
  };
})();

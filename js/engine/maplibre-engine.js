// MapLibre GL JS v5.3+ 3D Globe & 2D Mercator GPU Spatial Engine (Zero DOM Pins)
(function () {
  const COUNTRY_LABELS_DATA = [
    [35.2, 39.0, 'TÜRKİYE', 'TÜRKİYE'], [22.9, 39.2, 'YUNANİSTAN', 'GREECE'], [25.4, 42.7, 'BULGARİSTAN', 'BULGARIA'],
    [12.6, 42.8, 'İTALYA', 'ITALY'], [2.4, 46.6, 'FRANSA', 'FRANCE'], [-3.7, 40.3, 'İSPANYA', 'SPAIN'],
    [-8.2, 39.6, 'PORTEKİZ', 'PORTUGAL'], [-2.4, 54.2, 'BİRLEŞİK KRALLIK', 'UNITED KINGDOM'], [-8.2, 53.3, 'İRLANDA', 'IRELAND'],
    [10.4, 51.1, 'ALMANYA', 'GERMANY'], [19.1, 52.1, 'POLONYA', 'POLAND'], [15.4, 49.8, 'ÇEKYA', 'CZECHIA'],
    [14.5, 47.6, 'AVUSTURYA', 'AUSTRIA'], [19.5, 47.2, 'MACARİSTAN', 'HUNGARY'], [24.9, 45.9, 'ROMANYA', 'ROMANIA'],
    [31.2, 48.9, 'UKRAYNA', 'UKRAINE'], [20.9, 44.1, 'SIRBİSTAN', 'SERBIA'], [17.7, 44.1, 'BOSNA-HERSEK', 'BOSNIA & HERZ.'],
    [5.3, 52.2, 'HOLLANDA', 'NETHERLANDS'], [8.2, 46.8, 'İSVİÇRE', 'SWITZERLAND'], [9.5, 61.2, 'NORVEÇ', 'NORWAY'],
    [16.3, 62.5, 'İSVEÇ', 'SWEDEN'], [26.0, 64.5, 'FİNLANDİYA', 'FINLAND'], [-18.9, 64.9, 'İZLANDA', 'ICELAND'],
    [95.0, 62.0, 'RUSYA', 'RUSSIA'], [43.5, 42.2, 'GÜRCİSTAN', 'GEORGIA'], [47.5, 40.3, 'AZERBAYCAN', 'AZERBAIJAN'],
    [38.9, 35.0, 'SURİYE', 'SYRIA'], [43.7, 33.2, 'IRAK', 'IRAQ'], [53.7, 32.4, 'İRAN', 'IRAN'],
    [45.1, 24.0, 'SUUDİ ARABİSTAN', 'SAUDI ARABIA'], [30.8, 26.8, 'MISIR', 'EGYPT'], [17.2, 27.0, 'LİBYA', 'LIBYA'],
    [9.5, 34.0, 'TUNUS', 'TUNISIA'], [2.6, 28.0, 'CEZAYİR', 'ALGERIA'], [-6.5, 31.8, 'FAS', 'MOROCCO'],
    [66.9, 48.0, 'KAZAKİSTAN', 'KAZAKHSTAN'], [64.5, 41.3, 'ÖZBEKİSTAN', 'UZBEKISTAN'], [59.5, 39.0, 'TÜRKMENİSTAN', 'TURKMENISTAN'],
    [66.0, 33.9, 'AFGANİSTAN', 'AFGHANISTAN'], [69.3, 30.3, 'PAKİSTAN', 'PAKISTAN'], [78.9, 22.0, 'HİNDİSTAN', 'INDIA'],
    [104.2, 35.8, 'ÇİN', 'CHINA'], [103.8, 46.8, 'MOĞOLİSTAN', 'MONGOLIA'], [138.2, 36.5, 'JAPONYA', 'JAPAN'],
    [127.8, 36.2, 'GÜNEY KORE', 'SOUTH KOREA'], [101.0, 15.8, 'TAYLAND', 'THAILAND'], [106.5, 16.0, 'VİETNAM', 'VIETNAM'],
    [113.9, -2.2, 'ENDONEZYA', 'INDONESIA'], [133.7, -25.2, 'AVUSTRALYA', 'AUSTRALIA'], [172.5, -42.5, 'YENİ ZELANDA', 'NEW ZEALAND'],
    [-98.5, 39.8, 'ABD', 'UNITED STATES'], [-106.3, 56.1, 'KANADA', 'CANADA'], [-102.5, 23.6, 'MEKSİKA', 'MEXICO'],
    [-77.8, 21.5, 'KÜBA', 'CUBA'], [-74.3, 4.6, 'KOLOMBİYA', 'COLOMBIA'], [-75.0, -9.2, 'PERU', 'PERU'],
    [-51.9, -14.2, 'BREZİLYA', 'BRAZIL'], [-63.6, -34.6, 'ARJANTİN', 'ARGENTINA'], [-71.5, -35.6, 'ŞİLİ', 'CHILE'],
    [39.6, 9.1, 'ETİYOPYA', 'ETHIOPIA'], [37.9, 0.5, 'KENYA', 'KENYA'], [34.9, -6.3, 'TANZANYA', 'TANZANIA'],
    [8.7, 9.1, 'NİJERYA', 'NIGERIA'], [-3.9, 17.5, 'MALİ', 'MALI'], [24.0, -29.0, 'GÜNEY AFRİKA', 'SOUTH AFRICA'],
    [46.8, -19.0, 'MADAGASKAR', 'MADAGASCAR'], [29.5, -19.0, 'ZİMBABVE', 'ZIMBABWE'], [30.2, 15.5, 'SUDAN', 'SUDAN']
  ];

  function buildCountryLabelsFC(lang) {
    const isEn = lang === 'en';
    return {
      type: 'FeatureCollection',
      features: COUNTRY_LABELS_DATA.map(([lng, lat, tr, en]) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: { name: isEn ? en : tr }
      }))
    };
  }

  const BASEMAPS = {
    hybrid: {
      visibleLayers: ['basemap-google-sat'],
      bg: 'rgba(2, 6, 18, 0)',
      skyBlend: ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 0.9, 7.5, 0],
      horizonColor: '#4cc9f0'
    },
    obsidian: {
      visibleLayers: ['basemap-obsidian'],
      bg: 'rgba(2, 4, 12, 0)',
      skyBlend: ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.7, 7, 0],
      horizonColor: '#d4af37'
    },
    parchment: {
      visibleLayers: ['basemap-parchment'],
      bg: 'rgba(20, 15, 10, 0)',
      skyBlend: ['interpolate', ['linear'], ['zoom'], 0, 0.65, 5, 0.45, 7, 0],
      horizonColor: '#f59e0b'
    },
    blueprint: {
      visibleLayers: ['basemap-blueprint'],
      bg: 'rgba(2, 9, 22, 0)',
      skyBlend: ['interpolate', ['linear'], ['zoom'], 0, 0.95, 5, 0.75, 7, 0],
      horizonColor: '#38bdf8'
    }
  };

  function emptyFC() {
    return { type: 'FeatureCollection', features: [] };
  }

  function makePinImageData(fillOuter, fillInner, ringColor, size = 56, doubleRing = false) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    // Bright radial beacon aura
    const grad = ctx.createRadialGradient(cx, cy, size * 0.12, cx, cy, size * 0.48);
    grad.addColorStop(0, fillOuter + 'dd');
    grad.addColorStop(0.55, fillOuter + '55');
    grad.addColorStop(1, fillOuter + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast dark rim so pin stands out over bright snow/desert/ocean satellite imagery
    ctx.fillStyle = 'rgba(2, 6, 18, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy, size * (doubleRing ? 0.34 : 0.28), 0, Math.PI * 2);
    ctx.fill();

    if (doubleRing) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Vivid colored core + crisp white/bright border
    ctx.fillStyle = fillInner;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * (doubleRing ? 0.25 : 0.21), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright center jewel specular dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, size * (doubleRing ? 0.095 : 0.075), 0, Math.PI * 2);
    ctx.fill();

    return ctx.getImageData(0, 0, size, size);
  }

  function makeTacticalImageData(color, symbolChar, size = 44) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = 'rgba(6, 10, 22, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbolChar, cx, cy + 1);

    return ctx.getImageData(0, 0, size, size);
  }

  function makeArrowSdfImageData(size = 24) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(20, 12);
    ctx.lineTo(4, 20);
    ctx.lineTo(8, 12);
    ctx.closePath();
    ctx.fill();
    return ctx.getImageData(0, 0, size, size);
  }

  class MapLibreGlobeEngine {
    constructor(container, callbacks) {
      this.container = container;
      this.cb = callbacks || {};
      this.map = null;
      this.ready = false;
      this.projectionType = 'globe';
      this.basemap = 'hybrid';
      this.autoRotate = false;
      this.isInteracting = false;
      this.animRaf = null;
      this.lastAnimTs = 0;
      this.hasActiveRings = false;
      this.pendingData = {
        stops: emptyFC(),
        empires: emptyFC(),
        tradeRoutes: emptyFC(),
        litArcs: emptyFC(),
        battleVectors: emptyFC(),
        battleRings: emptyFC(),
        tacticalNodes: emptyFC(),
        measureLines: emptyFC(),
        measurePoints: emptyFC()
      };
    }

    init(initialOpts = {}) {
      if (typeof window.maplibregl === 'undefined') {
        return Promise.reject(new Error('MapLibre GL JS not loaded'));
      }
      this.projectionType = initialOpts.projection === 'mercator' ? 'mercator' : 'globe';
      this.basemap = initialOpts.basemap || 'hybrid';

      const gov = window.AtlasCore.PerformanceGovernor;
      const style = {
        version: 8,
        projection: { type: this.projectionType },
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          'src-google-sat': {
            type: 'raster',
            tiles: [
              'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
              'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
              'https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
              'https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'
            ],
            tileSize: 256,
            maxzoom: 19
          },
          'src-country-labels': { type: 'geojson', data: buildCountryLabelsFC(window.AtlasCore?.state?.lang || 'tr') },
          'src-carto-dark': {
            type: 'raster',
            tiles: ['https://basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 18
          },
          'src-carto-voyager': {
            type: 'raster',
            tiles: ['https://basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 18
          },
          'src-empires': { type: 'geojson', data: emptyFC() },
          'src-trade-routes': { type: 'geojson', data: emptyFC() },
          'src-lit-arcs': { type: 'geojson', data: emptyFC() },
          'src-measure-lines': { type: 'geojson', data: emptyFC() },
          'src-measure-points': { type: 'geojson', data: emptyFC() },
          'src-battle-rings': { type: 'geojson', data: emptyFC() },
          'src-battle-vectors': { type: 'geojson', data: emptyFC() },
          'src-stops': { type: 'geojson', data: emptyFC() },
          'src-tactical-nodes': { type: 'geojson', data: emptyFC() }
        },
        layers: [
          {
            id: 'background-layer',
            type: 'background',
            paint: { 'background-color': '#020612', 'background-opacity': 0 }
          },
          {
            id: 'basemap-google-sat',
            type: 'raster',
            source: 'src-google-sat',
            layout: { visibility: this.basemap === 'hybrid' ? 'visible' : 'none' },
            paint: { 'raster-fade-duration': 150, 'raster-contrast': 0.06, 'raster-saturation': 0.08 }
          },
          {
            id: 'basemap-obsidian',
            type: 'raster',
            source: 'src-carto-dark',
            layout: { visibility: this.basemap === 'obsidian' ? 'visible' : 'none' },
            paint: { 'raster-fade-duration': 180 }
          },
          {
            id: 'basemap-parchment',
            type: 'raster',
            source: 'src-carto-voyager',
            layout: { visibility: this.basemap === 'parchment' ? 'visible' : 'none' },
            paint: {
              'raster-saturation': -0.35,
              'raster-contrast': 0.1,
              'raster-brightness-max': 0.9,
              'raster-hue-rotate': 18
            }
          },
          {
            id: 'basemap-blueprint',
            type: 'raster',
            source: 'src-carto-dark',
            layout: { visibility: this.basemap === 'blueprint' ? 'visible' : 'none' },
            paint: {
              'raster-hue-rotate': 195,
              'raster-saturation': 0.6,
              'raster-contrast': 0.25,
              'raster-brightness-min': 0.06
            }
          },
          // 0. Crisp Vector Country Names (Always visible, never blocks stop labels)
          {
            id: 'country-labels-layer',
            type: 'symbol',
            source: 'src-country-labels',
            layout: {
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 1.2, 9.5, 4, 13, 7, 16],
              'text-letter-spacing': 0.2,
              'text-allow-overlap': true,
              'text-ignore-placement': true
            },
            paint: {
              'text-color': 'rgba(241, 245, 249, 0.55)',
              'text-halo-color': 'rgba(2, 6, 18, 0.78)',
              'text-halo-width': 1.6
            }
          },
          // 1. Empires
          {
            id: 'empires-fill',
            type: 'fill',
            source: 'src-empires',
            paint: {
              'fill-color': ['coalesce', ['get', 'color'], '#f59e0b'],
              'fill-opacity': 0.22
            }
          },
          {
            id: 'empires-line',
            type: 'line',
            source: 'src-empires',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#fbbf24'],
              'line-width': 2,
              'line-opacity': 0.88
            }
          },
          // 2. Trade Routes
          {
            id: 'trade-routes-glow',
            type: 'line',
            source: 'src-trade-routes',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#f59e0b'],
              'line-width': 6,
              'line-opacity': 0.28,
              'line-blur': 4
            }
          },
          {
            id: 'trade-routes-core',
            type: 'line',
            source: 'src-trade-routes',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#fbbf24'],
              'line-width': 2.4,
              'line-dasharray': [2, 1.5],
              'line-opacity': 0.95
            }
          },
          // 3. Literature Great-Circle Arcs
          {
            id: 'lit-arcs-glow',
            type: 'line',
            source: 'src-lit-arcs',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#2dd4bf'],
              'line-width': 4.5,
              'line-opacity': 0.22,
              'line-blur': 3
            }
          },
          {
            id: 'lit-arcs-core',
            type: 'line',
            source: 'src-lit-arcs',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#14b8a6'],
              'line-width': 1.5,
              'line-dasharray': [3, 2],
              'line-opacity': 0.85
            }
          },
          // 4. Geodesic Ruler & Compare Arc
          {
            id: 'measure-line-glow',
            type: 'line',
            source: 'src-measure-lines',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#34d399'],
              'line-width': 6,
              'line-opacity': 0.26,
              'line-blur': 3
            }
          },
          {
            id: 'measure-line-core',
            type: 'line',
            source: 'src-measure-lines',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#10b981'],
              'line-width': 2.6,
              'line-dasharray': [2, 1.5]
            }
          },
          {
            id: 'measure-points-circle',
            type: 'circle',
            source: 'src-measure-points',
            paint: {
              'circle-radius': 6,
              'circle-color': '#34d399',
              'circle-stroke-width': 2,
              'circle-stroke-color': '#04070f'
            }
          },
          {
            id: 'measure-points-label',
            type: 'symbol',
            source: 'src-measure-points',
            layout: {
              'text-field': ['get', 'label'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 12,
              'text-offset': [0, -1.2],
              'text-allow-overlap': true
            },
            paint: {
              'text-color': '#a7f3d0',
              'text-halo-color': '#04070f',
              'text-halo-width': 1.8
            }
          },
          // 5. Battle Rings & Vectors
          {
            id: 'battle-rings-circle',
            type: 'circle',
            source: 'src-battle-rings',
            paint: {
              'circle-radius': 16,
              'circle-color': 'rgba(244,63,94,0.16)',
              'circle-stroke-width': 2.2,
              'circle-stroke-color': ['coalesce', ['get', 'color'], '#f43f5e'],
              'circle-opacity': 0.75
            }
          },
          {
            id: 'battle-vectors-glow',
            type: 'line',
            source: 'src-battle-vectors',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#ef4444'],
              'line-width': 7,
              'line-opacity': 0.3,
              'line-blur': 4
            }
          },
          {
            id: 'battle-vectors-core',
            type: 'line',
            source: 'src-battle-vectors',
            paint: {
              'line-color': ['coalesce', ['get', 'color'], '#ef4444'],
              'line-width': 3,
              'line-opacity': 0.96
            }
          },
          // 6. Stops Halo + GPU Symbol Layer (Zero DOM Pins, High-Visibility Clickable Beacons)
          {
            id: 'stops-halo',
            type: 'circle',
            source: 'src-stops',
            paint: {
              'circle-radius': [
                'interpolate', ['linear'], ['zoom'],
                1, ['case', ['boolean', ['get', 'selected'], false], 22, 10],
                5, ['case', ['boolean', ['get', 'selected'], false], 26, 14],
                8, ['case', ['boolean', ['get', 'selected'], false], 28, 17]
              ],
              'circle-color': [
                'case',
                ['boolean', ['get', 'selected'], false], 'rgba(253, 224, 71, 0.36)',
                ['==', ['get', 'pinType'], 'savas'], 'rgba(244, 63, 94, 0.28)',
                ['==', ['get', 'pinType'], 'edebiyat'], 'rgba(20, 184, 166, 0.28)',
                'rgba(245, 158, 11, 0.28)'
              ],
              'circle-stroke-width': ['case', ['boolean', ['get', 'selected'], false], 2.6, 1.5],
              'circle-stroke-color': [
                'case',
                ['boolean', ['get', 'selected'], false], '#fef08a',
                ['==', ['get', 'pinType'], 'savas'], 'rgba(253, 164, 175, 0.85)',
                ['==', ['get', 'pinType'], 'edebiyat'], 'rgba(94, 234, 212, 0.85)',
                'rgba(253, 224, 71, 0.82)'
              ]
            }
          },
          {
            id: 'stops-symbol',
            type: 'symbol',
            source: 'src-stops',
            layout: {
              'icon-image': [
                'case',
                ['boolean', ['get', 'selected'], false], 'pin-selected',
                ['==', ['get', 'pinType'], 'savas'], 'pin-savas',
                ['==', ['get', 'pinType'], 'edebiyat'], 'pin-edebiyat',
                'pin-tarih'
              ],
              'icon-size': [
                'interpolate', ['linear'], ['zoom'],
                1, ['case', ['boolean', ['get', 'selected'], false], 1.15, 0.82],
                5, ['case', ['boolean', ['get', 'selected'], false], 1.25, 1.0],
                8, ['case', ['boolean', ['get', 'selected'], false], 1.32, 1.15]
              ],
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
              'text-field': ['get', 'label'],
              'text-font': ['Noto Sans Bold'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 1.2, 11.5, 4.5, 13.5, 8, 15],
              'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
              'text-radial-offset': 1.1,
              'text-padding': 1,
              'text-optional': true,
              'text-allow-overlap': false,
              'symbol-sort-key': ['get', 'sortKey']
            },
            paint: {
              'text-color': [
                'case',
                ['boolean', ['get', 'selected'], false], '#fef08a',
                ['==', ['get', 'pinType'], 'savas'], '#ffe4e6',
                ['==', ['get', 'pinType'], 'edebiyat'], '#ccfbf1',
                '#ffffff'
              ],
              'text-halo-color': 'rgba(2, 6, 18, 0.98)',
              'text-halo-width': 2.5,
              'text-halo-blur': 0.35
            }
          },
          // 7. Radial War Branches & Tactical Nodes
          {
            id: 'tactical-nodes-symbol',
            type: 'symbol',
            source: 'src-tactical-nodes',
            layout: {
              'icon-image': ['coalesce', ['get', 'iconName'], 'pin-war-branch'],
              'icon-size': 0.85,
              'icon-allow-overlap': true,
              'text-field': ['get', 'label'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 11,
              'text-offset': [0, 1.55],
              'text-max-width': 14,
              'text-allow-overlap': true
            },
            paint: {
              'text-color': ['coalesce', ['get', 'textColor'], '#fecdd3'],
              'text-halo-color': 'rgba(4, 7, 15, 0.96)',
              'text-halo-width': 2
            }
          }
        ],
        sky: {
          'atmosphere-blend': BASEMAPS[this.basemap].skyBlend
        }
      };

      return new Promise((resolve, reject) => {
        let settled = false;
        try {
          this.map = new window.maplibregl.Map({
            container: this.container,
            style,
            center: [30.0, 28.0],
            zoom: gov.isMobile ? 0.92 : 1.45,
            minZoom: 0.35,
            maxZoom: 18,
            pixelRatio: gov.getTargetDPR(),
            maxTileCacheSize: gov.getMaxTileCache(),
            attributionControl: false,
            pitchWithRotate: true,
            dragRotate: true,
            renderWorldCopies: true,
            fadeDuration: 0,
            canvasContextAttributes: { alpha: true, antialias: !gov.isMobile }
          });
        } catch (err) {
          return reject(err);
        }

        const failTimer = setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('MapLibre init timeout'));
          }
        }, window.location.protocol === 'file:' ? 3500 : 12000);

        this.map.on('error', (e) => {
          const msg = e && e.error ? (e.error.message || String(e.error)) : String(e);
          console.error('[MapLibre]', msg);
          if (!this.ready && /webgl|worker|security/i.test(msg)) {
            if (!settled) {
              settled = true;
              clearTimeout(failTimer);
              reject(e.error || new Error(msg));
            }
          }
        });

        const onReady = () => {
          if (settled) return;
          settled = true;
          clearTimeout(failTimer);
          try {
            this.map.setProjection({ type: this.projectionType });
            this.map.setSky({
              'sky-color': '#020612',
              'horizon-color': BASEMAPS[this.basemap].horizonColor || '#4cc9f0',
              'sky-horizon-blend': 0.6,
              'atmosphere-blend': BASEMAPS[this.basemap].skyBlend
            });
          } catch { /* ignore if sky unsupported */ }
          this.registerSprites();
          this.ready = true;

          // Flush any pending sources
          this.applyAllPendingSources();
          this.wireEvents();
          resolve(this);
        };

        this.map.on('style.load', onReady);
        this.map.on('load', onReady);
        if (typeof this.map.isStyleLoaded === 'function' && this.map.isStyleLoaded()) {
          queueMicrotask(onReady);
        }
      });
    }

    registerSprites() {
      if (!this.map) return;
      const sprites = [
        ['pin-tarih', makePinImageData('#f59e0b', '#fbbf24', '#ffffff', 56, false), false],
        ['pin-edebiyat', makePinImageData('#14b8a6', '#2dd4bf', '#ffffff', 56, false), false],
        ['pin-savas', makePinImageData('#f43f5e', '#fb7185', '#ffffff', 56, false), false],
        ['pin-selected', makePinImageData('#f59e0b', '#fef08a', '#ffffff', 64, true), true],
        ['pin-war-branch', makeTacticalImageData('#f43f5e', '⚔', 44), false],
        ['pin-war-branch-active', makeTacticalImageData('#fbbf24', '⚔', 48), false],
        ['pin-tactical-attack', makeTacticalImageData('#ef4444', '⚡', 46), false],
        ['pin-tactical-defense', makeTacticalImageData('#fbbf24', '🛡', 46), false],
        ['vec-arrow', makeArrowSdfImageData(24), false]
      ];

      for (const [name, imgData, isSelected] of sprites) {
        if (!this.map.hasImage(name)) {
          this.map.addImage(name, imgData, { pixelRatio: isSelected ? 1.8 : 2, sdf: name === 'vec-arrow' });
        }
      }

      // Add directional arrow layer along battle vectors & trade routes now that vec-arrow is registered
      if (!this.map.getLayer('battle-vectors-arrows')) {
        this.map.addLayer({
          id: 'battle-vectors-arrows',
          type: 'symbol',
          source: 'src-battle-vectors',
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 70,
            'icon-image': 'vec-arrow',
            'icon-size': 0.72,
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            'text-field': ['get', 'label'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 10.5,
            'text-offset': [0, -1],
            'text-optional': true
          },
          paint: {
            'icon-color': ['coalesce', ['get', 'color'], '#ef4444'],
            'text-color': '#fef3c7',
            'text-halo-color': '#04070f',
            'text-halo-width': 1.8
          }
        }, 'stops-halo');
      }
    }

    wireEvents() {
      const m = this.map;
      if (!m) return;

      const setPointer = (on) => {
        m.getCanvas().style.cursor = on ? 'pointer' : '';
      };

      const interactiveLayers = ['stops-symbol', 'stops-halo', 'tactical-nodes-symbol'];
      for (const lyr of interactiveLayers) {
        m.on('mouseenter', lyr, (e) => {
          setPointer(true);
          const f = e.features && e.features[0];
          if (f && this.cb.onHoverStop) {
            this.cb.onHoverStop(f.properties, e.point);
          }
        });
        m.on('mouseleave', lyr, () => {
          setPointer(false);
          if (this.cb.onHoverStop) this.cb.onHoverStop(null);
        });
      }

      m.on('click', (e) => {
        const tacHits = m.queryRenderedFeatures(e.point, { layers: ['tactical-nodes-symbol'] });
        if (tacHits && tacHits.length) {
          const p = tacHits[0].properties || {};
          if (p.isWarBranch && typeof p.warIndex === 'number' && this.cb.onSelectWarBranch) {
            this.cb.onSelectWarBranch(p.warIndex);
            return;
          }
        }

        const stopHits = m.queryRenderedFeatures(e.point, { layers: ['stops-symbol', 'stops-halo'] });
        if (stopHits && stopHits.length) {
          const p = stopHits[0].properties || {};
          if (this.cb.onClickStop) {
            this.cb.onClickStop(p.id, e.lngLat.lat, e.lngLat.lng);
            return;
          }
        }

        if (this.cb.onClickEmpty) {
          this.cb.onClickEmpty(e.lngLat.lat, e.lngLat.lng);
        }
      });

      m.on('movestart', () => { this.isInteracting = true; });
      m.on('moveend', () => {
        this.isInteracting = false;
        if (this.cb.onCameraMove) {
          const c = m.getCenter();
          this.cb.onCameraMove({ lat: c.lat, lng: c.lng, zoom: m.getZoom(), bearing: m.getBearing() });
        }
      });
    }

    setSource(id, fc) {
      this.pendingData[id] = fc;
      if (!this.ready || !this.map) return;
      const src = this.map.getSource(id);
      if (src) src.setData(fc);
    }

    applyAllPendingSources() {
      if (!this.map) return;
      const mapIds = {
        stops: 'src-stops',
        empires: 'src-empires',
        tradeRoutes: 'src-trade-routes',
        litArcs: 'src-lit-arcs',
        battleVectors: 'src-battle-vectors',
        battleRings: 'src-battle-rings',
        tacticalNodes: 'src-tactical-nodes',
        measureLines: 'src-measure-lines',
        measurePoints: 'src-measure-points'
      };
      for (const [k, srcId] of Object.entries(mapIds)) {
        const src = this.map.getSource(srcId);
        if (src && this.pendingData[k]) src.setData(this.pendingData[k]);
      }
    }

    setStops(fc) {
      this.setSource('src-stops', fc);
      this.pendingData.stops = fc;
      if (this.ready && this.map && this.map.getSource('src-country-labels')) {
        this.map.getSource('src-country-labels').setData(buildCountryLabelsFC(window.AtlasCore?.state?.lang || 'tr'));
      }
    }
    setEmpires(fc) { this.setSource('src-empires', fc); this.pendingData.empires = fc; }
    setTradeRoutes(fc) { this.setSource('src-trade-routes', fc); this.pendingData.tradeRoutes = fc; }
    setLitArcs(fc) { this.setSource('src-lit-arcs', fc); this.pendingData.litArcs = fc; }

    setBattleOverlay({ vectorsFC, ringsFC, nodesFC }) {
      this.setSource('src-battle-vectors', vectorsFC || emptyFC());
      this.setSource('src-battle-rings', ringsFC || emptyFC());
      this.setSource('src-tactical-nodes', nodesFC || emptyFC());
      this.pendingData.battleVectors = vectorsFC || emptyFC();
      this.pendingData.battleRings = ringsFC || emptyFC();
      this.pendingData.tacticalNodes = nodesFC || emptyFC();
      this.hasActiveRings = !!(ringsFC && ringsFC.features && ringsFC.features.length > 0);
      this.syncAnimationLoop();
    }

    setMeasureArc(linesFC, pointsFC) {
      this.setSource('src-measure-lines', linesFC || emptyFC());
      this.setSource('src-measure-points', pointsFC || emptyFC());
      this.pendingData.measureLines = linesFC || emptyFC();
      this.pendingData.measurePoints = pointsFC || emptyFC();
    }

    setBasemap(theme) {
      if (!BASEMAPS[theme]) return;
      this.basemap = theme;
      if (!this.ready || !this.map) return;
      const allLayers = [
        'basemap-google-sat',
        'basemap-obsidian',
        'basemap-parchment',
        'basemap-blueprint'
      ];
      const activeSet = new Set(BASEMAPS[theme].visibleLayers);
      for (const lyr of allLayers) {
        if (this.map.getLayer(lyr)) {
          this.map.setLayoutProperty(lyr, 'visibility', activeSet.has(lyr) ? 'visible' : 'none');
        }
      }
      try {
        this.map.setSky({
          'sky-color': '#020612',
          'horizon-color': BASEMAPS[theme].horizonColor || '#4cc9f0',
          'sky-horizon-blend': 0.6,
          'atmosphere-blend': BASEMAPS[theme].skyBlend
        });
      } catch { /* ignore */ }
    }

    setProjectionMode(type) {
      this.projectionType = type === 'mercator' ? 'mercator' : 'globe';
      if (!this.ready || !this.map) return;
      this.map.setProjection({ type: this.projectionType });
      if (this.projectionType === 'mercator') {
        this.map.easeTo({ pitch: 0, duration: 500 });
      }
    }

    setAutoRotate(enabled) {
      this.autoRotate = !!enabled;
      this.syncAnimationLoop();
    }

    setPixelRatio(dpr) {
      if (this.map && typeof this.map.setPixelRatio === 'function') {
        this.map.setPixelRatio(dpr);
      }
    }

    syncAnimationLoop() {
      const gov = window.AtlasCore.PerformanceGovernor;
      const needsAnim = this.autoRotate || (this.hasActiveRings && gov.allowContinuousAnimations());
      if (needsAnim && !this.animRaf) {
        this.lastAnimTs = performance.now();
        const tick = (now) => {
          const dt = Math.min(0.08, Math.max(0.008, (now - this.lastAnimTs) / 1000));
          this.lastAnimTs = now;

          if (!this.ready || !this.map) {
            this.animRaf = null;
            return;
          }

          if (this.autoRotate && !this.isInteracting && this.map.getZoom() < 5) {
            const c = this.map.getCenter();
            this.map.setCenter([c.lng + dt * 5.2, c.lat]);
          }

          if (this.hasActiveRings && gov.allowContinuousAnimations() && this.map.getLayer('battle-rings-circle')) {
            const phase = (now % 1600) / 1600;
            const radius = 10 + phase * 22;
            const op = Math.max(0.05, 0.85 * (1 - phase));
            this.map.setPaintProperty('battle-rings-circle', 'circle-radius', radius);
            this.map.setPaintProperty('battle-rings-circle', 'circle-opacity', op);
          }

          if (this.autoRotate || (this.hasActiveRings && gov.allowContinuousAnimations())) {
            this.animRaf = requestAnimationFrame(tick);
          } else {
            this.animRaf = null;
          }
        };
        this.animRaf = requestAnimationFrame(tick);
      } else if (!needsAnim && this.animRaf) {
        cancelAnimationFrame(this.animRaf);
        this.animRaf = null;
      }
    }

    flyTo({ lat, lng, zoom = 4.5, pitch, duration = 1150 }) {
      if (!this.ready || !this.map) return;
      const gov = window.AtlasCore.PerformanceGovernor;
      const dur = gov.resolvedTier === 'lite' ? Math.min(duration, 450) : duration;
      const opts = {
        center: [lng, lat],
        zoom,
        duration: dur,
        essential: true
      };
      if (typeof pitch === 'number' && this.projectionType === 'globe') {
        opts.pitch = pitch;
      }
      this.map.flyTo(opts);
    }

    zoomIn() {
      if (this.map) this.map.zoomIn({ duration: 280 });
    }

    zoomOut() {
      if (this.map) this.map.zoomOut({ duration: 280 });
    }

    resetNorth() {
      if (!this.map) return;
      const gov = window.AtlasCore.PerformanceGovernor;
      this.map.flyTo({
        center: [30, 28],
        zoom: gov.isMobile ? 0.92 : 1.35,
        bearing: 0,
        pitch: 0,
        duration: 900
      });
    }

    resize() {
      if (this.map) this.map.resize();
    }

    destroy() {
      if (this.animRaf) {
        cancelAnimationFrame(this.animRaf);
        this.animRaf = null;
      }
      if (this.map) {
        this.map.remove();
        this.map = null;
      }
      this.ready = false;
    }
  }

  window.MapLibreGlobeEngine = MapLibreGlobeEngine;
})();

// Zero-WebGL / Offline 60 FPS 3D Orthographic Earth Globe & 2D Flat Vector Engine
(function () {
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  const THEME_PALETTES = {
    hybrid: {
      space: '#020612',
      oceanCenter: '#0f3b68',
      oceanEdge: '#041226',
      atmos: 'rgba(56, 189, 248, 0.42)',
      land: '#1e4d3a',
      landStroke: '#4ea885',
      grid: 'rgba(148, 197, 255, 0.12)'
    },
    obsidian: {
      space: '#02040a',
      oceanCenter: '#0b152c',
      oceanEdge: '#03060f',
      atmos: 'rgba(212, 175, 55, 0.34)',
      land: '#1b263d',
      landStroke: '#475569',
      grid: 'rgba(212, 175, 55, 0.1)'
    },
    parchment: {
      space: '#110d08',
      oceanCenter: '#3b2e1e',
      oceanEdge: '#1d150c',
      atmos: 'rgba(245, 196, 105, 0.36)',
      land: '#695335',
      landStroke: '#c9a66b',
      grid: 'rgba(245, 210, 140, 0.16)'
    },
    blueprint: {
      space: '#010712',
      oceanCenter: '#07224a',
      oceanEdge: '#020b1d',
      atmos: 'rgba(56, 189, 248, 0.5)',
      land: '#0d366b',
      landStroke: '#38bdf8',
      grid: 'rgba(56, 189, 248, 0.18)'
    }
  };

  // Pre-generated deterministic starfield (zero per-frame random allocations)
  const STARS = Array.from({ length: 140 }, (_, i) => {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 1.7) * 24634.6345;
    const s3 = Math.sin(i * 45.164 + 3.1) * 19283.1234;
    return {
      nx: s1 - Math.floor(s1),
      ny: s2 - Math.floor(s2),
      r: 0.6 + (s3 - Math.floor(s3)) * 1.4,
      a: 0.25 + (s3 - Math.floor(s3)) * 0.6
    };
  });

  class Canvas2DFallbackEngine {
    constructor(container, callbacks) {
      this.container = container;
      this.cb = callbacks || {};
      this.canvas = null;
      this.ctx = null;
      this.width = 800;
      this.height = 600;
      this.dpr = 1;
      this.centerLng = 30;
      this.centerLat = 28;
      this.zoom = 1.0;
      this.projectionMode = 'globe'; // 'globe' (3D Orthographic Sphere) | 'mercator' (2D Flat)
      this.basemap = 'hybrid';
      this.autoRotate = false;
      this.dirty = true;
      this.rafId = null;
      this.animStart = null;
      this.dragging = false;
      this.dragMoved = false;
      this.lastPt = null;
      this.screenPoints = [];
      this.tacticalPoints = [];

      this.data = {
        stops: [],
        empires: [],
        tradeRoutes: [],
        litArcs: [],
        battleVectors: [],
        battleRings: [],
        tacticalNodes: [],
        measureLines: [],
        measurePoints: []
      };
    }

    init(opts = {}) {
      this.basemap = opts.basemap || 'hybrid';
      this.projectionMode = opts.projection === 'mercator' ? 'mercator' : 'globe';
      this.autoRotate = !!opts.autoRotate;
      this.container.innerHTML = '';
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'w-full h-full block';
      this.canvas.style.touchAction = 'none';
      this.container.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.resize();
      this.bindInputs();
      this.requestDraw();
      return Promise.resolve(this);
    }

    resize() {
      if (!this.canvas || !this.container) return;
      const rect = this.container.getBoundingClientRect();
      this.width = Math.max(1, rect.width || window.innerWidth);
      this.height = Math.max(1, rect.height || window.innerHeight);
      const gov = window.AtlasCore.PerformanceGovernor;
      this.dpr = Math.min(gov.getTargetDPR(), 1.5);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.requestDraw();
    }

    getGlobeRadius() {
      return Math.min(this.width, this.height) * 0.37 * this.zoom;
    }

    // Projects [lng, lat] -> [x, y, visible]
    project(lng, lat) {
      if (this.projectionMode === 'mercator') {
        const worldW = Math.min(this.width, this.height * 1.95) * this.zoom * 1.35;
        const worldH = worldW * 0.54;
        let dLng = lng - this.centerLng;
        while (dLng > 180) dLng -= 360;
        while (dLng < -180) dLng += 360;
        const x = this.width / 2 + (dLng / 360) * worldW;
        const clampedLat = Math.max(-82, Math.min(82, lat));
        const y = this.height / 2 - ((clampedLat - this.centerLat) / 180) * worldH;
        return [x, y, true];
      }

      // True 3D Orthographic Sphere Projection
      const R = this.getGlobeRadius();
      const phi = lat * DEG2RAD;
      const lam = lng * DEG2RAD;
      const phi0 = this.centerLat * DEG2RAD;
      const lam0 = this.centerLng * DEG2RAD;
      const dLam = lam - lam0;

      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      const sinPhi0 = Math.sin(phi0);
      const cosPhi0 = Math.cos(phi0);
      const cosDLam = Math.cos(dLam);

      const cosC = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDLam;
      const x = this.width / 2 + R * cosPhi * Math.sin(dLam);
      const y = this.height / 2 - R * (cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDLam);
      return [x, y, cosC >= -0.02];
    }

    unproject(x, y) {
      if (this.projectionMode === 'mercator') {
        const worldW = Math.min(this.width, this.height * 1.95) * this.zoom * 1.35;
        const worldH = worldW * 0.54;
        const lng = this.centerLng + ((x - this.width / 2) / worldW) * 360;
        const lat = this.centerLat - ((y - this.height / 2) / worldH) * 180;
        return { lat: Math.max(-85, Math.min(85, lat)), lng: ((lng + 540) % 360) - 180 };
      }

      const R = this.getGlobeRadius();
      const nx = (x - this.width / 2) / R;
      const ny = (this.height / 2 - y) / R;
      const rho = Math.hypot(nx, ny);
      if (rho > 1) return null;
      const c = Math.asin(Math.min(1, rho));
      const sinC = Math.sin(c);
      const cosC = Math.cos(c);
      const phi0 = this.centerLat * DEG2RAD;
      const lam0 = this.centerLng * DEG2RAD;

      const lat = rho === 0
        ? this.centerLat
        : Math.asin(cosC * Math.sin(phi0) + (ny * sinC * Math.cos(phi0)) / rho) * RAD2DEG;
      const lng = rho === 0
        ? this.centerLng
        : (lam0 + Math.atan2(nx * sinC, rho * Math.cos(phi0) * cosC - ny * Math.sin(phi0) * sinC)) * RAD2DEG;
      return { lat, lng: ((lng + 540) % 360) - 180 };
    }

    bindInputs() {
      const c = this.canvas;
      if (!c) return;

      c.addEventListener('pointerdown', (e) => {
        this.dragging = true;
        this.dragMoved = false;
        this.lastPt = { x: e.clientX, y: e.clientY };
        c.setPointerCapture(e.pointerId);
      });

      c.addEventListener('pointermove', (e) => {
        const rect = c.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        if (this.dragging && this.lastPt) {
          const dx = e.clientX - this.lastPt.x;
          const dy = e.clientY - this.lastPt.y;
          if (Math.abs(dx) + Math.abs(dy) > 3) this.dragMoved = true;

          const sens = this.projectionMode === 'globe' ? (115 / Math.max(120, this.getGlobeRadius())) : (180 / Math.max(200, this.width * this.zoom));
          this.centerLng = ((this.centerLng - dx * sens + 540) % 360) - 180;
          this.centerLat = Math.max(-78, Math.min(78, this.centerLat + dy * sens));
          this.lastPt = { x: e.clientX, y: e.clientY };
          this.requestDraw();
          return;
        }

        const hit = this.hitTest(px, py);
        c.style.cursor = hit ? 'pointer' : 'grab';
        if (this.cb.onHoverStop) {
          this.cb.onHoverStop(hit && hit.props ? hit.props : null, { x: px, y: py });
        }
      });

      c.addEventListener('pointerup', (e) => {
        const wasDrag = this.dragMoved;
        this.dragging = false;
        this.lastPt = null;
        if (!wasDrag) {
          const rect = c.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;
          const tacHit = this.hitTestTactical(px, py);
          if (tacHit && tacHit.props && tacHit.props.isWarBranch && this.cb.onSelectWarBranch) {
            this.cb.onSelectWarBranch(tacHit.props.warIndex);
            return;
          }
          const hit = this.hitTest(px, py);
          if (hit && hit.props && this.cb.onClickStop) {
            this.cb.onClickStop(hit.props.id, hit.props.lat, hit.props.lng);
            return;
          }
          if (this.cb.onClickEmpty) {
            const ll = this.unproject(px, py);
            if (ll) this.cb.onClickEmpty(ll.lat, ll.lng);
          }
        }
      });

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.16 : 0.86;
        this.zoom = Math.max(0.65, Math.min(9.5, this.zoom * factor));
        this.requestDraw();
      }, { passive: false });
    }

    hitTest(px, py) {
      let best = null;
      let bestDist = 18;
      for (let i = 0; i < this.screenPoints.length; i++) {
        const pt = this.screenPoints[i];
        const d = Math.hypot(pt.x - px, pt.y - py);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
      return best;
    }

    hitTestTactical(px, py) {
      for (let i = 0; i < this.tacticalPoints.length; i++) {
        const pt = this.tacticalPoints[i];
        if (Math.hypot(pt.x - px, pt.y - py) < 20) return pt;
      }
      return null;
    }

    setStops(fc) { this.data.stops = (fc && fc.features) || []; this.requestDraw(); }
    setEmpires(fc) { this.data.empires = (fc && fc.features) || []; this.requestDraw(); }
    setTradeRoutes(fc) { this.data.tradeRoutes = (fc && fc.features) || []; this.requestDraw(); }
    setLitArcs(fc) { this.data.litArcs = (fc && fc.features) || []; this.requestDraw(); }
    setBattleOverlay({ vectorsFC, ringsFC, nodesFC }) {
      this.data.battleVectors = (vectorsFC && vectorsFC.features) || [];
      this.data.battleRings = (ringsFC && ringsFC.features) || [];
      this.data.tacticalNodes = (nodesFC && nodesFC.features) || [];
      this.requestDraw();
    }
    setMeasureArc(linesFC, pointsFC) {
      this.data.measureLines = (linesFC && linesFC.features) || [];
      this.data.measurePoints = (pointsFC && pointsFC.features) || [];
      this.requestDraw();
    }
    setBasemap(theme) { this.basemap = theme; this.requestDraw(); }
    setProjectionMode(type) {
      this.projectionMode = type === 'mercator' ? 'mercator' : 'globe';
      this.requestDraw();
    }
    setAutoRotate(enabled) {
      this.autoRotate = !!enabled;
      this.requestDraw();
    }
    setPixelRatio() { this.resize(); }

    flyTo({ lat, lng, zoom = 4.5, duration = 650 }) {
      const targetZoom = Math.max(0.85, Math.min(5.5, 0.8 + (zoom - 1.2) * 0.45));
      const startLat = this.centerLat;
      const startLng = this.centerLng;
      const startZoom = this.zoom;
      const dLng = ((lng - startLng + 540) % 360) - 180;
      const t0 = performance.now();
      const dur = Math.min(duration, 700);

      const step = (now) => {
        const p = Math.min(1, (now - t0) / Math.max(1, dur));
        const ease = 1 - Math.pow(1 - p, 3);
        this.centerLat = startLat + (lat - startLat) * ease;
        this.centerLng = ((startLng + dLng * ease + 540) % 360) - 180;
        this.zoom = startZoom + (targetZoom - startZoom) * ease;
        this.draw();
        if (p < 1) {
          this.animStart = requestAnimationFrame(step);
        }
      };
      if (this.animStart) cancelAnimationFrame(this.animStart);
      this.animStart = requestAnimationFrame(step);
    }

    zoomIn() { this.zoom = Math.min(9.5, this.zoom * 1.28); this.requestDraw(); }
    zoomOut() { this.zoom = Math.max(0.65, this.zoom * 0.78); this.requestDraw(); }
    resetNorth() {
      this.flyTo({ lat: 28, lng: 30, zoom: 1.5, duration: 550 });
    }

    requestDraw() {
      this.dirty = true;
      if (!this.rafId) {
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          if (this.dirty || this.autoRotate) {
            if (this.autoRotate && !this.dragging) {
              this.centerLng = ((this.centerLng + 0.16 + 540) % 360) - 180;
            }
            this.dirty = false;
            this.draw();
            if (this.autoRotate) this.requestDraw();
          }
        });
      }
    }

    drawGeoLines(features, defaultColor, width, dashed) {
      const ctx = this.ctx;
      ctx.save();
      if (dashed) ctx.setLineDash([6, 4]);
      for (const f of features) {
        if (!f || !f.geometry) continue;
        const color = (f.properties && f.properties.color) || defaultColor;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        const lines = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
        for (const line of lines) {
          if (!line || line.length < 2) continue;
          ctx.beginPath();
          let penDown = false;
          for (let i = 0; i < line.length; i++) {
            const [x, y, vis] = this.project(line[i][0], line[i][1]);
            if (!vis) {
              penDown = false;
              continue;
            }
            if (!penDown) {
              ctx.moveTo(x, y);
              penDown = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawStarfield() {
      const ctx = this.ctx;
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.nx * this.width, s.ny * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawGlobeSphereBase(pal) {
      const ctx = this.ctx;
      const cx = this.width / 2;
      const cy = this.height / 2;
      const R = this.getGlobeRadius();

      // Outer atmospheric Fresnel glow
      const atmosGrad = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.24);
      atmosGrad.addColorStop(0, pal.atmos);
      atmosGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
      atmosGrad.addColorStop(1, 'rgba(2, 6, 18, 0)');
      ctx.fillStyle = atmosGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.24, 0, Math.PI * 2);
      ctx.fill();

      // 3D Ocean Sphere with directional sunlight shading
      const oceanGrad = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.28, R * 0.1, cx, cy, R);
      oceanGrad.addColorStop(0, pal.oceanCenter);
      oceanGrad.addColorStop(0.72, pal.oceanEdge);
      oceanGrad.addColorStop(1, '#020610');
      ctx.fillStyle = oceanGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
    }

    drawGlobeGraticule(pal) {
      const ctx = this.ctx;
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 0.8;

      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lng = -180; lng <= 180; lng += 6) {
          const [x, y, vis] = this.project(lng, lat);
          if (!vis) { pen = false; continue; }
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let lng = -180; lng < 180; lng += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lat = -84; lat <= 84; lat += 6) {
          const [x, y, vis] = this.project(lng, lat);
          if (!vis) { pen = false; continue; }
          if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    draw() {
      const ctx = this.ctx;
      if (!ctx) return;
      const pal = THEME_PALETTES[this.basemap] || THEME_PALETTES.hybrid;
      const isGlobe = this.projectionMode === 'globe';
      const cx = this.width / 2;
      const cy = this.height / 2;
      const R = this.getGlobeRadius();

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = isGlobe ? pal.space : pal.oceanEdge;
      ctx.fillRect(0, 0, this.width, this.height);

      if (isGlobe) {
        this.drawStarfield();
        this.drawGlobeSphereBase(pal);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();
        this.drawGlobeGraticule(pal);
      } else {
        // 2D Graticule
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        for (let lat = -60; lat <= 60; lat += 30) {
          const [, y] = this.project(0, lat);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
        }
        for (let lng = -150; lng <= 150; lng += 30) {
          const [x] = this.project(lng, 0);
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
        }
      }

      // Continents
      const land = (window.AtlasData && window.AtlasData.WORLD_LAND_LITE) || [];
      ctx.fillStyle = pal.land;
      ctx.strokeStyle = pal.landStroke;
      ctx.lineWidth = 1.1;
      for (const poly of land) {
        let anyVis = false;
        ctx.beginPath();
        for (let i = 0; i < poly.length; i++) {
          const [x, y, vis] = this.project(poly[i][0], poly[i][1]);
          if (vis) anyVis = true;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        if (anyVis) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Empires
      for (const emp of this.data.empires) {
        if (!emp.geometry || !emp.geometry.coordinates) continue;
        const ring = emp.geometry.coordinates[0];
        if (!ring || ring.length < 3) continue;
        const color = (emp.properties && emp.properties.color) || '#f59e0b';
        ctx.fillStyle = color + '38';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        let anyVis = false;
        ctx.beginPath();
        for (let i = 0; i < ring.length; i++) {
          const [x, y, vis] = this.project(ring[i][0], ring[i][1]);
          if (vis) anyVis = true;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        if (anyVis) {
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Arcs & Routes
      this.drawGeoLines(this.data.tradeRoutes, '#f59e0b', 2.2, true);
      this.drawGeoLines(this.data.litArcs, '#14b8a6', 1.4, true);
      this.drawGeoLines(this.data.measureLines, '#10b981', 2.4, true);
      this.drawGeoLines(this.data.battleVectors, '#ef4444', 2.8, false);

      // Battle Rings
      for (const r of this.data.battleRings) {
        const [lng, lat] = r.geometry.coordinates;
        const [x, y, vis] = this.project(lng, lat);
        if (!vis) continue;
        ctx.strokeStyle = (r.properties && r.properties.color) || '#f43f5e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isGlobe) {
        // Subtle 3D rim light & limb darkening over sphere
        const limbGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.55, cx, cy, R);
        limbGrad.addColorStop(0, 'rgba(255,255,255,0)');
        limbGrad.addColorStop(0.86, 'rgba(2, 6, 18, 0.22)');
        limbGrad.addColorStop(1, 'rgba(56, 189, 248, 0.35)');
        ctx.fillStyle = limbGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore(); // end sphere clip so labels can extend cleanly
      }

      // Ruler Points
      for (const mp of this.data.measurePoints) {
        const [lng, lat] = mp.geometry.coordinates;
        const [x, y, vis] = this.project(lng, lat);
        if (!vis) continue;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        if (mp.properties && mp.properties.label) {
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText(mp.properties.label, x + 8, y - 6);
        }
      }

      // Stops with greedy priority label decluttering (front hemisphere only in 3D!)
      this.screenPoints = [];
      const placedBoxes = [];
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';

      const sortedStops = [...this.data.stops].sort((a, b) => {
        const selA = a.properties.selected ? 1 : 0;
        const selB = b.properties.selected ? 1 : 0;
        if (selA !== selB) return selB - selA;
        return (a.properties.sortKey || 0) - (b.properties.sortKey || 0);
      });

      for (const f of sortedStops) {
        const [lng, lat] = f.geometry.coordinates;
        const [x, y, vis] = this.project(lng, lat);
        if (!vis) continue;
        if (x < -30 || x > this.width + 30 || y < -30 || y > this.height + 30) continue;

        const p = f.properties;
        const isSel = !!p.selected;
        const color = isSel ? '#fde68a' : (p.pinType === 'savas' ? '#fb7185' : (p.pinType === 'edebiyat' ? '#2dd4bf' : '#fbbf24'));

        ctx.fillStyle = color;
        ctx.strokeStyle = '#04070f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, isSel ? 7 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isSel) {
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.stroke();
        }

        this.screenPoints.push({ x, y, props: { ...p, lat, lng } });

        const label = p.label || '';
        const w = ctx.measureText(label).width + 8;
        const box = { l: x + 7, t: y - 10, r: x + 7 + w, b: y + 5 };
        const collides = !isSel && placedBoxes.some(q => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t);
        if (!collides) {
          placedBoxes.push(box);
          ctx.fillStyle = 'rgba(4,7,15,0.88)';
          ctx.fillText(label, x + 8, y + 4);
          ctx.fillStyle = isSel ? '#fef3c7' : '#f1f5f9';
          ctx.fillText(label, x + 7, y + 3);
        }
      }

      // Tactical / War Branch Nodes
      this.tacticalPoints = [];
      for (const n of this.data.tacticalNodes) {
        const [lng, lat] = n.geometry.coordinates;
        const [x, y, vis] = this.project(lng, lat);
        if (!vis) continue;
        const p = n.properties || {};
        ctx.fillStyle = p.textColor || '#fbbf24';
        ctx.strokeStyle = '#04070f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (p.label) {
          ctx.font = 'bold 10.5px sans-serif';
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(p.label, x + 9, y + 3);
        }
        this.tacticalPoints.push({ x, y, props: p });
      }

      ctx.restore();
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.animStart) cancelAnimationFrame(this.animStart);
      this.rafId = null;
      this.animStart = null;
      if (this.canvas) {
        this.canvas.remove();
        this.canvas = null;
      }
      this.ctx = null;
    }
  }

  window.Canvas2DFallbackEngine = Canvas2DFallbackEngine;
})();

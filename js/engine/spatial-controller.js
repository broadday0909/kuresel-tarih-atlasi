// SpatialController: Bridges AtlasStore with MapLibreGlobeEngine (3D/2D) & Canvas2DFallbackEngine (Lite 2D)
(function () {
  const Geo = window.GeoUtils;
  const Store = window.AtlasCore;
  const DATA = window.AtlasData || {};

  let activeEngine = null;
  let containerEl = null;
  let tooltipEl = null;
  let initialized = false;
  let battleTimer = null;

  function buildStopsFC() {
    const stops = Store.getFilteredStops();
    const { lang, category, selectedStopId } = Store.state;
    return {
      type: 'FeatureCollection',
      features: stops.map(s => {
        const isLit = (s.category === 'edebiyat' && category !== 'savaslar') ||
                      (category === 'edebiyat' && s.secondaryCategory === 'edebiyat');
        const pinType = category === 'savaslar' ? 'savas' : (isLit ? 'edebiyat' : 'tarih');
        const label = (lang === 'en' && s.city_en) ? s.city_en : s.city;
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
          properties: {
            id: s.id,
            label,
            title: (lang === 'en' && s.title_en) ? s.title_en : s.title,
            year: (lang === 'en' && s.year_en) ? s.year_en : s.year,
            flag: s.flag,
            pinType,
            selected: s.id === selectedStopId,
            sortKey: s.id === selectedStopId ? -1 : s.priority
          }
        };
      })
    };
  }

  function buildLitArcsFC() {
    if (Store.state.category !== 'edebiyat') {
      return { type: 'FeatureCollection', features: [] };
    }
    const visible = new Map(
      Store.getFilteredStops()
        .filter(s => s.category === 'edebiyat' || s.secondaryCategory === 'edebiyat')
        .map(s => [s.id, s])
    );
    const routes = DATA.LITERATURE_ROUTES || [];
    const colors = ['#2dd4bf', '#10b981', '#38bdf8', '#34d399'];
    const features = [];

    routes.forEach((r, idx) => {
      const a = visible.get(r.from);
      const b = visible.get(r.to);
      if (!a || !b) return;
      const lines = Geo.greatCircleArc(a.lng, a.lat, b.lng, b.lat, 36);
      features.push({
        type: 'Feature',
        geometry: { type: 'MultiLineString', coordinates: lines },
        properties: {
          color: colors[idx % colors.length],
          label: Store.state.lang === 'en' ? (r.label_en || r.label) : r.label
        }
      });
    });
    return { type: 'FeatureCollection', features };
  }

  function buildTradeRoutesFC() {
    const activeIds = Store.state.activeTradeRouteIds;
    if (!activeIds || !activeIds.length) return { type: 'FeatureCollection', features: [] };
    const all = DATA.HISTORIC_TRADE_ROUTES || [];
    const selected = activeIds.includes('all') ? all : all.filter(r => activeIds.includes(r.id));
    const features = selected.map(r => ({
      type: 'Feature',
      geometry: { type: 'MultiLineString', coordinates: Geo.splitPolylineAntimeridian(r.coords) },
      properties: {
        id: r.id,
        color: r.color || '#f59e0b',
        label: Store.state.lang === 'en' ? (r.name_en || r.name_tr) : r.name_tr
      }
    }));
    return { type: 'FeatureCollection', features };
  }

  function buildEmpiresFC() {
    const activeIds = Store.state.activeEmpireIds;
    if (!activeIds || !activeIds.length) return { type: 'FeatureCollection', features: [] };
    const all = DATA.HISTORIC_EMPIRES_DATABASE || [];
    const selected = activeIds.includes('all') ? all : all.filter(e => activeIds.includes(e.id));
    const features = selected.map(e => ({
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: [e.coords.map(p => [p[1], p[0]])]
      },
      properties: {
        id: e.id,
        color: e.color || '#f59e0b',
        label: Store.state.lang === 'en' ? (e.name_en || e.name_tr) : e.name_tr
      }
    }));
    return { type: 'FeatureCollection', features };
  }

  function buildBattleOverlayFC() {
    const stop = Store.getStopById(Store.state.selectedStopId);
    const empty = { type: 'FeatureCollection', features: [] };
    if (!stop) return { vectorsFC: empty, ringsFC: empty, nodesFC: empty };

    const wars = Store.getWarsForStop(stop);
    const warIdx = Store.state.activeWarIndex;
    const phaseIdx = Store.state.activePhaseIndex;
    const lang = Store.state.lang;

    const vectorFeatures = [];
    const ringFeatures = [];
    const nodeFeatures = [];

    // Country war branches sprouting radially from selected city
    if (wars.length > 0) {
      wars.forEach((w, idx) => {
        const offset = Geo.radialOffset(stop.lat, stop.lng, idx, wars.length, wars.length > 3 ? 3.2 : 2.3);
        const isSel = idx === warIdx;
        const lines = Geo.greatCircleArc(stop.lng, stop.lat, offset.lng, offset.lat, 20);
        vectorFeatures.push({
          type: 'Feature',
          geometry: { type: 'MultiLineString', coordinates: lines },
          properties: {
            color: isSel ? '#fbbf24' : '#fb7185',
            label: ''
          }
        });
        nodeFeatures.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [offset.lng, offset.lat] },
          properties: {
            isWarBranch: true,
            warIndex: idx,
            iconName: isSel ? 'pin-war-branch-active' : 'pin-war-branch',
            textColor: isSel ? '#fef08a' : '#fecdd3',
            label: lang === 'en' ? (w.short_en || w.short_tr) : w.short_tr
          }
        });
      });
    }

    // Active war phase vectors, rings & tactical markers
    if (warIdx >= 0 && wars[warIdx]) {
      const phases = Geo.buildBattlePhases(stop, wars[warIdx]);
      const phase = phases[phaseIdx] || phases[0];
      if (phase) {
        (phase.vectors || []).forEach(v => {
          const isDef = v.type === 'defense';
          const lines = Geo.greatCircleArc(v.startLng, v.startLat, v.endLng, v.endLat, 28);
          vectorFeatures.push({
            type: 'Feature',
            geometry: { type: 'MultiLineString', coordinates: lines },
            properties: {
              color: isDef ? '#fbbf24' : '#ef4444',
              label: (lang === 'en' && v.label_en) ? v.label_en : (v.label || '')
            }
          });
        });
        (phase.rings || []).forEach(r => {
          ringFeatures.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [r.lng, r.lat] },
            properties: { color: '#f43f5e' }
          });
        });
        (phase.markers || []).forEach(m => {
          const isDef = m.tacColor === '#fbbf24';
          nodeFeatures.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [m.lng, m.lat] },
            properties: {
              isTacticalMarker: true,
              iconName: isDef ? 'pin-tactical-defense' : 'pin-tactical-attack',
              textColor: isDef ? '#fef08a' : '#fecdd3',
              label: (lang === 'en' && m.label_en) ? m.label_en : (m.label || '')
            }
          });
        });
      }
    }

    return {
      vectorsFC: { type: 'FeatureCollection', features: vectorFeatures },
      ringsFC: { type: 'FeatureCollection', features: ringFeatures },
      nodesFC: { type: 'FeatureCollection', features: nodeFeatures }
    };
  }

  function buildMeasureFC() {
    const { ruler, compare, lang } = Store.state;
    const lines = [];
    const pts = [];

    if (ruler.active && ruler.pointA) {
      pts.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [ruler.pointA.lng, ruler.pointA.lat] },
        properties: { label: ruler.pointA.name || 'A' }
      });
      if (ruler.pointB) {
        pts.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [ruler.pointB.lng, ruler.pointB.lat] },
          properties: { label: ruler.pointB.name || 'B' }
        });
        const arc = Geo.greatCircleArc(ruler.pointA.lng, ruler.pointA.lat, ruler.pointB.lng, ruler.pointB.lat, 44);
        lines.push({
          type: 'Feature',
          geometry: { type: 'MultiLineString', coordinates: arc },
          properties: { color: '#34d399' }
        });
      }
    }

    if (compare.active && compare.stopAId && compare.stopBId) {
      const a = Store.getStopById(compare.stopAId);
      const b = Store.getStopById(compare.stopBId);
      if (a && b) {
        const arc = Geo.greatCircleArc(a.lng, a.lat, b.lng, b.lat, 44);
        lines.push({
          type: 'Feature',
          geometry: { type: 'MultiLineString', coordinates: arc },
          properties: { color: '#38bdf8' }
        });
        pts.push(
          { type: 'Feature', geometry: { type: 'Point', coordinates: [a.lng, a.lat] }, properties: { label: lang === 'en' ? a.city_en : a.city } },
          { type: 'Feature', geometry: { type: 'Point', coordinates: [b.lng, b.lat] }, properties: { label: lang === 'en' ? b.city_en : b.city } }
        );
      }
    }

    return {
      linesFC: { type: 'FeatureCollection', features: lines },
      pointsFC: { type: 'FeatureCollection', features: pts }
    };
  }

  function showTooltip(props, pt) {
    if (!tooltipEl) return;
    if (!props || !props.title || !pt) {
      tooltipEl.classList.add('hidden');
      return;
    }
    tooltipEl.innerHTML = `
      <div class="font-bold text-amber-200 text-xs flex items-center gap-1.5">
        <span>${props.flag || '📍'}</span>
        <span>${props.label || ''}</span>
        <span class="text-[10px] font-mono text-slate-400">${props.year || ''}</span>
      </div>
      <div class="text-[11px] text-slate-200 line-clamp-1">${props.title || ''}</div>
    `;
    tooltipEl.style.transform = `translate3d(${Math.round(pt.x + 14)}px, ${Math.round(pt.y - 14)}px, 0)`;
    tooltipEl.classList.remove('hidden');
  }

  function syncAllLayers() {
    if (!activeEngine) return;
    activeEngine.setStops(buildStopsFC());
    activeEngine.setLitArcs(buildLitArcsFC());
    activeEngine.setTradeRoutes(buildTradeRoutesFC());
    activeEngine.setEmpires(buildEmpiresFC());
    activeEngine.setBattleOverlay(buildBattleOverlayFC());
    const m = buildMeasureFC();
    activeEngine.setMeasureArc(m.linesFC, m.pointsFC);
  }

  async function mountEngine(mode) {
    if (!containerEl) return;
    const targetMode = mode || Store.state.engineMode;

    // If switching between globe3d and flat2d while MapLibre is already active, just toggle projection!
    if (activeEngine && activeEngine instanceof window.MapLibreGlobeEngine && (targetMode === 'globe3d' || targetMode === 'flat2d')) {
      activeEngine.setProjectionMode(targetMode === 'flat2d' ? 'mercator' : 'globe');
      return;
    }
    // If Canvas engine is active and toggling between globe3d/lite2d vs flat2d, switch its 3D/2D projection smoothly
    if (activeEngine && activeEngine instanceof window.Canvas2DFallbackEngine && targetMode === 'lite2d') {
      activeEngine.setProjectionMode('globe');
      return;
    }

    if (activeEngine) {
      activeEngine.destroy();
      activeEngine = null;
    }

    const callbacks = {
      onHoverStop: showTooltip,
      onClickStop: (id, lat, lng) => {
        if (Store.state.ruler.active) {
          const stop = Store.getStopById(id);
          const name = stop ? (Store.state.lang === 'en' ? stop.city_en : stop.city) : undefined;
          handleRulerClick(stop ? stop.lat : lat, stop ? stop.lng : lng, name);
          return;
        }
        window.AtlasAudio?.playTone('select');
        Store.selectStop(id);
      },
      onClickEmpty: (lat, lng) => {
        if (Store.state.ruler.active) {
          handleRulerClick(lat, lng);
        }
      },
      onSelectWarBranch: (warIdx) => {
        window.AtlasAudio?.playTone('battle');
        Store.setWarSelection(warIdx, 0, false);
      }
    };

    if (targetMode !== 'lite2d' && typeof window.MapLibreGlobeEngine === 'function' && typeof window.maplibregl !== 'undefined') {
      try {
        const ml = new window.MapLibreGlobeEngine(containerEl, callbacks);
        activeEngine = ml;
        await ml.init({
          projection: targetMode === 'flat2d' ? 'mercator' : 'globe',
          basemap: Store.state.basemap
        });
        ml.setAutoRotate(Store.state.autoRotate);
        syncAllLayers();
        return;
      } catch (err) {
        activeEngine = null;
        console.warn('[SpatialController] WebGL/MapLibre unavailable, engaging 3D Canvas Globe fallback:', err);
        document.dispatchEvent(new CustomEvent('atlas:engine-fallback', { detail: { reason: err.message } }));
      }
    }

    const c2d = new window.Canvas2DFallbackEngine(containerEl, callbacks);
    await c2d.init({
      basemap: Store.state.basemap,
      projection: targetMode === 'flat2d' ? 'mercator' : 'globe',
      autoRotate: Store.state.autoRotate
    });
    activeEngine = c2d;
    syncAllLayers();
  }

  function handleRulerClick(lat, lng, name) {
    const { ruler } = Store.state;
    window.AtlasAudio?.playTone('click');
    if (!ruler.pointA || (ruler.pointA && ruler.pointB)) {
      Store.setRuler({ pointA: { lat, lng, name: name || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°` }, pointB: null });
    } else {
      Store.setRuler({ pointB: { lat, lng, name: name || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°` } });
    }
  }

  function stopBattlePlayLoop() {
    if (battleTimer) {
      clearInterval(battleTimer);
      battleTimer = null;
    }
  }

  const SpatialController = {
    async init(mapContainerId, tooltipId) {
      containerEl = document.getElementById(mapContainerId);
      tooltipEl = document.getElementById(tooltipId);
      if (initialized) return;
      initialized = true;

      await mountEngine(Store.state.engineMode);

      Store.on('filters:changed', syncAllLayers);
      Store.on('lang:changed', syncAllLayers);
      Store.on('layers:changed', syncAllLayers);
      Store.on('ruler:changed', syncAllLayers);
      Store.on('compare:changed', syncAllLayers);

      Store.on('stop:selected', ({ stop, skipFly }) => {
        stopBattlePlayLoop();
        if (stop && Store.state.autoRotate) {
          Store.setAutoRotate(false);
        }
        syncAllLayers();
        if (stop && activeEngine && !skipFly) {
          activeEngine.flyTo({ lat: stop.lat, lng: stop.lng, zoom: 5.0, pitch: 28, duration: 1150 });
        }
      });

      Store.on('battle:changed', ({ stop, warIndex, phaseIndex, playing }) => {
        syncAllLayers();
        if (!stop || warIndex < 0) {
          stopBattlePlayLoop();
          return;
        }
        const wars = Store.getWarsForStop(stop);
        const war = wars[warIndex];
        if (!war) return;
        const phases = Geo.buildBattlePhases(stop, war);
        const phase = phases[phaseIndex] || phases[0];
        if (phase && activeEngine) {
          activeEngine.flyTo({
            lat: phase.focusLat || stop.lat,
            lng: phase.focusLng || stop.lng,
            zoom: 6.2,
            pitch: 36,
            duration: 950
          });
        }
        stopBattlePlayLoop();
        if (playing) {
          battleTimer = setInterval(() => {
            if (!Store.state.isBattlePlaying) {
              stopBattlePlayLoop();
              return;
            }
            const next = (Store.state.activePhaseIndex + 1) % phases.length;
            Store.setWarSelection(Store.state.activeWarIndex, next, true);
          }, 3400);
        }
      });

      Store.on('basemap:changed', (theme) => {
        if (activeEngine) activeEngine.setBasemap(theme);
      });

      Store.on('engine:changed', async (mode) => {
        await mountEngine(mode);
      });

      Store.on('perf:changed', () => {
        if (activeEngine) {
          activeEngine.setPixelRatio(Store.PerformanceGovernor.getTargetDPR());
          if (activeEngine.syncAnimationLoop) activeEngine.syncAnimationLoop();
        }
      });

      Store.on('autorotate:changed', (on) => {
        if (activeEngine) activeEngine.setAutoRotate(on);
      });

      window.addEventListener('resize', () => {
        if (activeEngine) activeEngine.resize();
      });
    },

    flyTo(opts) {
      if (activeEngine) activeEngine.flyTo(opts);
    },
    zoomIn() {
      if (activeEngine) activeEngine.zoomIn();
    },
    zoomOut() {
      if (activeEngine) activeEngine.zoomOut();
    },
    resetNorth() {
      if (activeEngine) activeEngine.resetNorth();
    },
    getEngine() {
      return activeEngine;
    }
  };

  window.SpatialController = SpatialController;
})();

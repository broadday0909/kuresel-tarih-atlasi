// Core state management, PerformanceGovernor, and war/stop lookup selectors
(function () {
  const DATA = window.AtlasData || {};
  const STOPS = DATA.STOPS || [];
  const STOP_MAP = new Map(STOPS.map(s => [s.id, s]));

  // Pre-flatten country wars for O(1) stop-to-wars resolution
  const COUNTRY_WARS_DB = DATA.COUNTRY_WARS_DATABASE || {};
  const WAR_CITY_MAP = DATA.WAR_CITY_MAP || {};
  const CURATED_BATTLES = DATA.CURATED_BATTLE_SIMULATIONS || {};
  const ALL_COUNTRY_WARS = Object.values(COUNTRY_WARS_DB).flat();
  const CITY_WARS_CACHE = new Map();

  function getWarsForStop(stop) {
    if (!stop || !stop.id) return [];
    const cid = String(stop.id).toLowerCase();
    if (CITY_WARS_CACHE.has(cid)) return CITY_WARS_CACHE.get(cid);

    const matchedTitles = WAR_CITY_MAP[cid] || [];
    const mapWars = matchedTitles.map(st => {
      const found = ALL_COUNTRY_WARS.find(w => w.short_tr === st || w.short_tr.includes(st) || st.includes(w.short_tr));
      return found ? { ...found, lat: found.lat || stop.lat, lng: found.lng || stop.lng } : null;
    }).filter(Boolean);

    const directWars = Array.isArray(stop.warsAndEvents) ? stop.warsAndEvents.map(w => ({
      ...w,
      year: w.year || (stop.year ? String(stop.year) : ''),
      lat: w.lat || stop.lat,
      lng: w.lng || stop.lng
    })) : [];

    const seen = new Set();
    const out = [];
    for (const w of [...mapWars, ...directWars]) {
      const key = (w.short_tr || w.title_tr || '').toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        out.push({ ...w, warIndex: out.length });
      }
    }

    CITY_WARS_CACHE.set(cid, out);
    return out;
  }

  function foldTr(str) {
    if (!str) return '';
    return String(str)
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u').replace(/ü/g, 'u')
      .replace(/Ş/g, 's').replace(/ş/g, 's')
      .replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c')
      .toLowerCase();
  }

  // Hardware-aware Performance Governor
  const PerformanceGovernor = {
    mode: 'auto', // 'auto' | 'lite' | 'cinematic'
    resolvedTier: 'balanced', // 'lite' | 'balanced' | 'cinematic'
    isMobile: false,
    isLowSpec: false,
    prefersReducedMotion: false,

    detect() {
      const ua = navigator.userAgent || '';
      this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth < 768;
      const mem = navigator.deviceMemory || 4;
      const cores = navigator.hardwareConcurrency || 4;
      this.prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.isLowSpec = mem <= 2 || cores <= 2 || this.prefersReducedMotion;
      this.applyMode(this.mode);
      return this.resolvedTier;
    },

    applyMode(mode) {
      this.mode = mode || 'auto';
      if (this.mode === 'lite') {
        this.resolvedTier = 'lite';
      } else if (this.mode === 'cinematic') {
        this.resolvedTier = 'cinematic';
      } else {
        if (this.isLowSpec) this.resolvedTier = 'lite';
        else if (this.isMobile) this.resolvedTier = 'balanced';
        else this.resolvedTier = 'cinematic';
      }
      document.documentElement.dataset.perf = this.resolvedTier;
      return this.resolvedTier;
    },

    getTargetDPR() {
      const raw = window.devicePixelRatio || 1;
      if (this.resolvedTier === 'lite') return 1;
      if (this.isMobile) return Math.min(raw, 1.5); // Strict <= 1.5 mobile thermal & fillrate cap
      if (this.resolvedTier === 'balanced') return Math.min(raw, 1.5);
      return Math.min(raw, 2);
    },

    getMaxTileCache() {
      if (this.resolvedTier === 'lite') return 32;
      if (this.isMobile) return 48;
      return 120;
    },

    allowContinuousAnimations() {
      return this.resolvedTier !== 'lite' && !this.prefersReducedMotion;
    }
  };

  PerformanceGovernor.detect();

  // Persistent favorites
  const FAV_STORAGE_KEY = 'chronosphere_v2_favorites';
  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAV_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }
  function saveFavorites(set) {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify([...set]));
    } catch { /* ignore storage quota errors */ }
  }

  // Pub/Sub Store
  const listeners = new Map();
  let cachedFilteredKey = null;
  let cachedFilteredStops = STOPS;

  const state = {
    lang: 'tr',
    region: 'all',
    category: 'all',
    era: 'all',
    searchQuery: '',
    selectedStopId: null,
    activeWarIndex: -1,
    activePhaseIndex: 0,
    isBattlePlaying: false,
    activeTour: null, // { id, stepIndex }
    activeTradeRouteIds: [], // [] or ['all'] or [id, ...]
    activeEmpireIds: [], // [] or ['all'] or [id, ...]
    ruler: { active: false, pointA: null, pointB: null },
    compare: { active: false, stopAId: 'istanbul', stopBId: 'roma' },
    engineMode: 'globe3d', // 'globe3d' | 'flat2d' | 'lite2d'
    basemap: 'hybrid', // 'hybrid' | 'obsidian' | 'parchment' | 'blueprint'
    autoRotate: true,
    soundEnabled: true,
    favorites: loadFavorites(),
    perfMode: PerformanceGovernor.mode
  };

  function emit(topic, payload) {
    const set = listeners.get(topic);
    if (set) set.forEach(fn => { try { fn(payload, state); } catch (e) { console.error('[Store]', e); } });
    const allSet = listeners.get('*');
    if (allSet) allSet.forEach(fn => { try { fn(topic, payload, state); } catch (e) { console.error('[Store]', e); } });
  }

  const AtlasStore = {
    state,
    PerformanceGovernor,
    STOPS,
    getStopById(id) {
      return id ? STOP_MAP.get(id) || null : null;
    },
    getWarsForStop,
    getCuratedBattle(key) {
      return key ? CURATED_BATTLES[key] || null : null;
    },
    foldTr,

    on(topic, fn) {
      if (!listeners.has(topic)) listeners.set(topic, new Set());
      listeners.get(topic).add(fn);
      return () => listeners.get(topic)?.delete(fn);
    },

    t(key, ...args) {
      const dict = (DATA.I18N && DATA.I18N[state.lang]) || (DATA.I18N && DATA.I18N.tr) || {};
      const val = dict[key];
      if (typeof val === 'function') return val(...args);
      return val !== undefined ? val : key;
    },

    getFilteredStops() {
      const key = `${state.region}|${state.category}|${state.era}|${state.searchQuery}`;
      if (key === cachedFilteredKey) return cachedFilteredStops;

      const q = foldTr(state.searchQuery.trim());
      const out = STOPS.filter(stop => {
        if (state.region !== 'all' && stop.region !== state.region) return false;
        if (state.category !== 'all') {
          if (state.category === 'savaslar') {
            if (!stop.isWarStop) return false;
          } else if (state.category === 'edebiyat') {
            if (stop.category !== 'edebiyat' && stop.secondaryCategory !== 'edebiyat') return false;
          } else if (stop.category !== state.category) {
            return false;
          }
        }
        if (state.era !== 'all' && stop.era !== state.era) return false;
        if (q && !stop.searchKey.includes(q)) return false;
        return true;
      });

      cachedFilteredKey = key;
      cachedFilteredStops = out;
      return out;
    },

    setFilter(patch) {
      let changed = false;
      for (const k of ['region', 'category', 'era', 'searchQuery']) {
        if (patch[k] !== undefined && state[k] !== patch[k]) {
          state[k] = patch[k];
          changed = true;
        }
      }
      if (changed) emit('filters:changed', this.getFilteredStops());
    },

    setLang(lang) {
      if (lang !== 'tr' && lang !== 'en') return;
      if (state.lang === lang) return;
      state.lang = lang;
      document.documentElement.lang = lang;
      emit('lang:changed', lang);
    },

    selectStop(id, opts = {}) {
      if (!id || !STOP_MAP.has(id)) {
        state.selectedStopId = null;
        state.activeWarIndex = -1;
        state.activePhaseIndex = 0;
        state.isBattlePlaying = false;
        emit('stop:selected', { stop: null, ...opts });
        return;
      }
      state.selectedStopId = id;
      state.activeWarIndex = -1;
      state.activePhaseIndex = 0;
      state.isBattlePlaying = false;
      try { window.history.replaceState(null, '', '#' + id); } catch { /* ignore */ }
      emit('stop:selected', { stop: STOP_MAP.get(id), ...opts });
    },

    setWarSelection(warIndex, phaseIndex = 0, playing = false) {
      state.activeWarIndex = warIndex;
      state.activePhaseIndex = phaseIndex;
      state.isBattlePlaying = playing;
      emit('battle:changed', {
        stop: this.getStopById(state.selectedStopId),
        warIndex,
        phaseIndex,
        playing
      });
    },

    setBasemap(theme) {
      if (!['hybrid', 'obsidian', 'parchment', 'blueprint'].includes(theme)) return;
      state.basemap = theme;
      document.documentElement.dataset.theme = theme;
      emit('basemap:changed', theme);
    },

    setEngineMode(mode) {
      if (!['globe3d', 'flat2d', 'lite2d'].includes(mode)) return;
      state.engineMode = mode;
      emit('engine:changed', mode);
    },

    setPerfMode(mode) {
      PerformanceGovernor.applyMode(mode);
      state.perfMode = mode;
      if (mode === 'lite' && state.engineMode === 'globe3d') {
        state.autoRotate = false;
      }
      emit('perf:changed', PerformanceGovernor.resolvedTier);
    },

    setAutoRotate(enabled) {
      state.autoRotate = !!enabled;
      emit('autorotate:changed', state.autoRotate);
    },

    toggleFavorite(id) {
      if (!id) return false;
      if (state.favorites.has(id)) state.favorites.delete(id);
      else state.favorites.add(id);
      saveFavorites(state.favorites);
      emit('favorites:changed', state.favorites);
      return state.favorites.has(id);
    },

    setActiveTradeRoutes(ids) {
      state.activeTradeRouteIds = Array.isArray(ids) ? ids : [];
      emit('layers:changed', { type: 'trade', ids: state.activeTradeRouteIds });
    },

    setActiveEmpires(ids) {
      state.activeEmpireIds = Array.isArray(ids) ? ids : [];
      emit('layers:changed', { type: 'empires', ids: state.activeEmpireIds });
    },

    setTour(tourState) {
      state.activeTour = tourState;
      emit('tour:changed', tourState);
    },

    setRuler(patch) {
      Object.assign(state.ruler, patch);
      emit('ruler:changed', state.ruler);
    },

    setCompare(patch) {
      Object.assign(state.compare, patch);
      emit('compare:changed', state.compare);
    }
  };

  window.AtlasCore = AtlasStore;
})();

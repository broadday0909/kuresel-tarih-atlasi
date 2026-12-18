// ChronoSphere v2 Main Application Bootstrap & HUD Controller
(function () {
  const Store = window.AtlasCore;
  const Geo = window.GeoUtils;
  const DATA = window.AtlasData || {};

  let timelineTimer = null;
  let timelineStepIdx = 0;
  let searchActiveIdx = -1;

  const ENGINE_CYCLE = ['globe3d', 'flat2d', 'lite2d'];
  const THEME_CYCLE = ['hybrid', 'obsidian', 'parchment', 'blueprint'];

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyI18n() {
    const mapText = {
      introBadge: 'introBadge',
      introTitle: 'introTitle',
      introSubtitle: 'introSubtitle',
      introAdvisor: 'introAdvisor',
      introLead: 'introLead',
      introHelp: 'introHelp',
      introHelperName: 'introHelperName',
      perfPickerLabel: 'perfLabel',
      perfBtnAuto: 'perfAuto',
      perfBtnLite: 'perfLite',
      perfBtnCinematic: 'perfCinematic',
      startExploreLabel: 'exploreBtn',
      introReadyStatus: 'introReady',
      brandProjectBadge: 'brandProject',
      brandTitleText: 'brandTitle',
      brandAdvisorText: 'brandAdvisor',
      brandCreditsText: 'brandCredits',
      openHubLabel: 'hubBtn',
      catAllBtn: 'catAll',
      catHistBtn: 'catHist',
      catLitBtn: 'catLit',
      catWarBtn: 'catWars',
      eraAllBtn: 'eraAll',
      eraAntikBtn: 'eraAntik',
      eraOrtacagBtn: 'eraOrtacag',
      eraRonesansBtn: 'eraRonesans',
      eraYuzvil19Btn: 'eraYuzvil19',
      eraModernBtn: 'eraModern',
      todayHistLabel: 'todayHistory'
    };

    for (const [elId, key] of Object.entries(mapText)) {
      const el = document.getElementById(elId);
      if (el) el.textContent = Store.t(key);
    }

    const searchIn = document.getElementById('omniSearchInput');
    if (searchIn) searchIn.placeholder = Store.t('searchPlaceholder');

    const regSelect = document.getElementById('regionSelect');
    if (regSelect) {
      const labels = {
        all: Store.t('regAll'),
        turkiye: Store.t('regTr'),
        avrupa: Store.t('regEu'),
        asya: Store.t('regAs'),
        amerika: Store.t('regAm'),
        afrika: Store.t('regAf')
      };
      [...regSelect.options].forEach(o => {
        if (labels[o.value]) o.textContent = labels[o.value];
      });
    }

    document.getElementById('langBtnTr')?.classList.toggle('active', Store.state.lang === 'tr');
    document.getElementById('langBtnEn')?.classList.toggle('active', Store.state.lang === 'en');

    updateCounter();
    updateEngineAndThemeButtons();
    updateTimelineTourButton();
    updateTourBanner();
    updateRulerBanner();
  }

  function updateCounter() {
    const el = document.getElementById('brandStopCounter');
    if (!el) return;
    const filtered = Store.getFilteredStops().length;
    const total = Store.STOPS.length;
    el.textContent = filtered === total ? Store.t('stopCountAll', total) : Store.t('stopCountFiltered', filtered, total);
  }

  function updateFilterButtons() {
    document.querySelectorAll('[data-cat]').forEach(btn => {
      const c = btn.dataset.cat;
      btn.classList.remove('active', 'active-lit', 'active-war');
      if (c === Store.state.category) {
        if (c === 'edebiyat') btn.classList.add('active-lit');
        else if (c === 'savaslar') btn.classList.add('active-war');
        else btn.classList.add('active');
      }
    });
    document.querySelectorAll('[data-era]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.era === Store.state.era);
    });
    const regSelect = document.getElementById('regionSelect');
    if (regSelect) regSelect.value = Store.state.region;
  }

  function updateEngineAndThemeButtons() {
    const engBtn = document.getElementById('engineToggleBtn');
    const engTag = document.getElementById('engineModeTag');
    const mode = Store.state.engineMode;
    if (engBtn && engTag) {
      engTag.textContent = mode === 'globe3d' ? '3D' : (mode === 'flat2d' ? '2D' : 'LITE');
      engBtn.title = Store.t('tipEngine');
    }

    const thmBtn = document.getElementById('themeToggleBtn');
    const thmTag = document.getElementById('themeModeTag');
    const tMap = { hybrid: 'SAT', obsidian: 'DRK', parchment: 'OLD', blueprint: 'BLU' };
    if (thmBtn && thmTag) {
      thmTag.textContent = tMap[Store.state.basemap] || 'SAT';
      thmBtn.title = Store.t('tipTheme');
    }

    document.getElementById('rotateToggleBtn')?.classList.toggle('active', Store.state.autoRotate);
    document.getElementById('rulerToggleBtn')?.classList.toggle('active', Store.state.ruler.active);
  }

  // ==================== OMNI SEARCH DROPDOWN ====================
  function renderSearchDropdown() {
    const panel = document.getElementById('searchDropdown');
    const input = document.getElementById('omniSearchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    if (!panel || !input) return;

    const q = input.value.trim();
    if (clearBtn) clearBtn.classList.toggle('hidden', !q);

    if (!q && document.activeElement !== input) {
      panel.classList.add('hidden');
      return;
    }

    const folded = Store.foldTr(q);
    const isEn = Store.state.lang === 'en';
    const matches = q
      ? Store.STOPS.filter(s => s.searchKey.includes(folded)).slice(0, 12)
      : ['istanbul', 'canakkale', 'amasya', 'roma', 'floransa', 'semerkant', 'kyoto', 'paris']
          .map(id => Store.getStopById(id)).filter(Boolean);

    if (!matches.length) {
      panel.innerHTML = `<div style="padding:10px;font-size:12px;color:#94a3b8;">${isEn ? 'No matching stops found.' : 'Eşleşen durak bulunamadı.'}</div>`;
    } else {
      panel.innerHTML = matches.map((s, idx) => `
        <button type="button" class="search-item ${idx === searchActiveIdx ? 'active' : ''}" data-pick-stop="${s.id}">
          <div style="min-width:0;">
            <div style="font-size:12.5px;font-weight:700;">${s.flag} ${esc(isEn ? s.city_en : s.city)} <span style="font-size:10.5px;color:var(--gold);font-family:var(--font-mono);">${esc(isEn ? s.year_en : s.year)}</span></div>
            <div style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(isEn ? s.title_en : s.title)}</div>
          </div>
          <span style="font-size:10px;color:#64748b;">↵</span>
        </button>
      `).join('');
    }

    const rect = input.getBoundingClientRect();
    panel.style.top = `${Math.round(rect.bottom + 6)}px`;
    panel.style.left = `${Math.max(10, Math.round(rect.left))}px`;
    panel.style.width = `${Math.min(440, window.innerWidth - 20)}px`;
    panel.classList.remove('hidden');
  }

  // ==================== TIMELINE TIME TRAVEL ====================
  function updateTimelineTourButton() {
    const lbl = document.getElementById('timeTravelLabel');
    const btn = document.getElementById('timeTravelBtn');
    const active = !!timelineTimer;
    if (lbl) lbl.textContent = active ? Store.t('stopTimeTravel') : Store.t('timeTravel');
    if (btn) btn.classList.toggle('active-war', active);
  }

  function runTimelineStep() {
    const steps = DATA.TIMELINE_TOUR_STEPS || [];
    if (!steps.length) return;
    const step = steps[timelineStepIdx % steps.length];
    Store.setFilter({ era: step.era });
    updateFilterButtons();
    if (step.center) {
      window.SpatialController?.flyTo({
        lat: step.center.lat,
        lng: step.center.lng,
        zoom: 3.1,
        duration: 1200
      });
    }
    timelineStepIdx = (timelineStepIdx + 1) % steps.length;
  }

  function toggleTimelineTour() {
    window.AtlasAudio?.playTone('click');
    if (timelineTimer) {
      clearInterval(timelineTimer);
      timelineTimer = null;
      Store.setFilter({ era: 'all' });
      updateFilterButtons();
    } else {
      timelineStepIdx = 0;
      runTimelineStep();
      timelineTimer = setInterval(runTimelineStep, 4200);
    }
    updateTimelineTourButton();
  }

  // ==================== GUIDED TOUR & RULER BANNERS ====================
  function updateTourBanner() {
    const banner = document.getElementById('tourBanner');
    if (!banner) return;
    const tState = Store.state.activeTour;
    if (!tState) {
      banner.classList.add('hidden');
      return;
    }
    const tour = (DATA.GUIDED_TOURS_DATABASE || []).find(t => t.id === tState.id);
    if (!tour) {
      banner.classList.add('hidden');
      return;
    }
    const isEn = Store.state.lang === 'en';
    const stopId = tour.stops[tState.stepIndex];
    const stop = Store.getStopById(stopId);
    const cityName = stop ? (isEn ? stop.city_en : stop.city) : stopId;

    banner.innerHTML = `
      <span style="color:var(--gold-bright);font-weight:700;">${tour.icon} ${esc(isEn ? tour.title_en : tour.title_tr)}</span>
      <span style="font-family:var(--font-mono);color:var(--sky);">${Store.t('tourBarStop', tState.stepIndex + 1, tour.stops.length)}: ${esc(cityName)}</span>
      <button type="button" id="tourPrevBtn" class="chip-btn" style="padding:3px 8px;">◀</button>
      <button type="button" id="tourNextBtn" class="chip-btn active" style="padding:3px 8px;">▶</button>
      <button type="button" id="tourExitBtn" class="chip-btn" style="padding:3px 8px;">✕ ${Store.t('tourExit')}</button>
    `;
    banner.classList.remove('hidden');
  }

  function updateRulerBanner() {
    const banner = document.getElementById('rulerBanner');
    if (!banner) return;
    const { ruler, lang } = Store.state;
    if (!ruler.active) {
      banner.classList.add('hidden');
      return;
    }
    let msg = Store.t('rulerPrompt1');
    if (ruler.pointA && !ruler.pointB) {
      msg = `${ruler.pointA.name} ➔ ${Store.t('rulerPrompt2')}`;
    } else if (ruler.pointA && ruler.pointB) {
      const km = Geo.haversineKm(ruler.pointA.lat, ruler.pointA.lng, ruler.pointB.lat, ruler.pointB.lng);
      const m = Geo.formatTravelMetrics(km, lang);
      msg = `${ruler.pointA.name} ↔ ${ruler.pointB.name}: <strong>${m.kmText}</strong> • 🐪 ${m.caravanText} • ⛵ ${m.shipText}`;
    }
    banner.innerHTML = `
      <span>📏 ${msg}</span>
      <button type="button" id="rulerResetBtn" class="chip-btn" style="padding:3px 8px;">${Store.t('rulerClear')}</button>
      <button type="button" id="rulerCloseBtn" class="chip-btn active-war" style="padding:3px 8px;">✕ ${Store.t('rulerClose')}</button>
    `;
    banner.classList.remove('hidden');
  }

  // ==================== AUDIO MODAL ====================
  function openAudioModal() {
    const modal = document.getElementById('audioModalOverlay');
    if (!modal) return;
    const isEn = Store.state.lang === 'en';
    document.getElementById('audioModalTitle').textContent = Store.t('audioTitle');
    document.getElementById('audioModalSub').textContent = Store.t('audioSubtitle');
    const list = document.getElementById('audioPresetsList');
    const cur = window.AtlasAudio.getPreset();
    if (list) {
      list.innerHTML = window.AtlasAudio.PRESETS.map(p => `
        <button type="button" data-audio-preset="${p.id}" class="war-branch-btn ${cur === p.id ? 'active' : ''}" style="border-color:rgba(212,175,55,0.28);background:rgba(255,255,255,0.04);">
          <span>${p.icon} ${esc(isEn ? p.name_en : p.name_tr)}</span>
        </button>
      `).join('');
    }
    const muteBtn = document.getElementById('audioMuteToggleBtn');
    if (muteBtn) {
      muteBtn.textContent = Store.state.soundEnabled ? '🔊 ' + Store.t('audioMute') : '🔇 ' + Store.t('audioMuted');
      muteBtn.classList.toggle('active', Store.state.soundEnabled);
    }
    modal.classList.remove('hidden');
  }

  function wireEvents() {
    // Intro Performance Picker
    document.querySelectorAll('[data-perf-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.perfMode;
        Store.setPerfMode(mode);
        document.querySelectorAll('[data-perf-mode]').forEach(b => b.classList.toggle('active', b === btn));
        if (mode === 'lite') {
          Store.setEngineMode('lite2d');
          updateEngineAndThemeButtons();
        }
      });
    });

    // Intro Explore Gate (manual click ONLY)
    document.getElementById('startExploreBtn')?.addEventListener('click', () => {
      window.AtlasAudio?.playTone('select');
      const gate = document.getElementById('introGate');
      if (gate) gate.classList.add('is-dismissed');

      const hashId = window.location.hash ? window.location.hash.slice(1) : '';
      if (hashId && Store.getStopById(hashId)) {
        setTimeout(() => Store.selectStop(hashId), 300);
      }
    });

    // Language switch
    document.getElementById('langBtnTr')?.addEventListener('click', () => Store.setLang('tr'));
    document.getElementById('langBtnEn')?.addEventListener('click', () => Store.setLang('en'));

    // Filters
    document.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.AtlasAudio?.playTone('click');
        Store.setFilter({ category: btn.dataset.cat });
        updateFilterButtons();
        updateCounter();
      });
    });

    document.querySelectorAll('[data-era]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.AtlasAudio?.playTone('click');
        Store.setFilter({ era: btn.dataset.era });
        updateFilterButtons();
        updateCounter();
      });
    });

    document.getElementById('regionSelect')?.addEventListener('change', (e) => {
      Store.setFilter({ region: e.target.value });
      updateCounter();
    });

    // Omni-Search
    const searchIn = document.getElementById('omniSearchInput');
    if (searchIn) {
      searchIn.addEventListener('focus', () => {
        searchActiveIdx = -1;
        renderSearchDropdown();
      });
      searchIn.addEventListener('input', () => {
        searchActiveIdx = -1;
        Store.setFilter({ searchQuery: searchIn.value });
        updateCounter();
        renderSearchDropdown();
      });
      searchIn.addEventListener('keydown', (e) => {
        const items = document.querySelectorAll('#searchDropdown [data-pick-stop]');
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          searchActiveIdx = Math.min(items.length - 1, searchActiveIdx + 1);
          renderSearchDropdown();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          searchActiveIdx = Math.max(0, searchActiveIdx - 1);
          renderSearchDropdown();
        } else if (e.key === 'Enter' && items.length) {
          e.preventDefault();
          const target = items[Math.max(0, searchActiveIdx)];
          if (target) {
            Store.selectStop(target.dataset.pickStop);
            document.getElementById('searchDropdown')?.classList.add('hidden');
            searchIn.blur();
          }
        } else if (e.key === 'Escape') {
          document.getElementById('searchDropdown')?.classList.add('hidden');
          searchIn.blur();
        }
      });
    }

    document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
      if (searchIn) searchIn.value = '';
      Store.setFilter({ searchQuery: '' });
      updateCounter();
      renderSearchDropdown();
    });

    document.getElementById('searchDropdown')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-stop]');
      if (!btn) return;
      window.AtlasAudio?.playTone('select');
      Store.selectStop(btn.dataset.pickStop);
      document.getElementById('searchDropdown')?.classList.add('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap') && !e.target.closest('#searchDropdown')) {
        document.getElementById('searchDropdown')?.classList.add('hidden');
      }
    });

    // Hub & Timeline Buttons
    document.getElementById('openHubBtn')?.addEventListener('click', () => window.ExplorationHub?.open('tours'));
    document.getElementById('todayHistBtn')?.addEventListener('click', () => window.ExplorationHub?.open('today'));
    document.getElementById('timeTravelBtn')?.addEventListener('click', toggleTimelineTour);

    // Right Tool Rail
    document.getElementById('engineToggleBtn')?.addEventListener('click', () => {
      const idx = (ENGINE_CYCLE.indexOf(Store.state.engineMode) + 1) % ENGINE_CYCLE.length;
      Store.setEngineMode(ENGINE_CYCLE[idx]);
      updateEngineAndThemeButtons();
    });

    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
      const idx = (THEME_CYCLE.indexOf(Store.state.basemap) + 1) % THEME_CYCLE.length;
      Store.setBasemap(THEME_CYCLE[idx]);
      updateEngineAndThemeButtons();
    });

    document.getElementById('rotateToggleBtn')?.addEventListener('click', () => {
      Store.setAutoRotate(!Store.state.autoRotate);
      updateEngineAndThemeButtons();
    });

    document.getElementById('compassResetBtn')?.addEventListener('click', () => {
      window.SpatialController?.resetNorth();
    });

    document.getElementById('rulerToggleBtn')?.addEventListener('click', () => {
      const next = !Store.state.ruler.active;
      Store.setRuler({ active: next, pointA: null, pointB: null });
      updateEngineAndThemeButtons();
    });

    document.getElementById('audioModalBtn')?.addEventListener('click', openAudioModal);
    document.getElementById('zoomInBtn')?.addEventListener('click', () => window.SpatialController?.zoomIn());
    document.getElementById('zoomOutBtn')?.addEventListener('click', () => window.SpatialController?.zoomOut());

    // Tour Banner Actions
    document.getElementById('tourBanner')?.addEventListener('click', (e) => {
      const tState = Store.state.activeTour;
      if (!tState) return;
      const tour = (DATA.GUIDED_TOURS_DATABASE || []).find(t => t.id === tState.id);
      if (!tour) return;

      if (e.target.closest('#tourExitBtn')) {
        Store.setTour(null);
      } else if (e.target.closest('#tourPrevBtn')) {
        const nextIdx = (tState.stepIndex - 1 + tour.stops.length) % tour.stops.length;
        Store.setTour({ id: tour.id, stepIndex: nextIdx });
        Store.selectStop(tour.stops[nextIdx]);
      } else if (e.target.closest('#tourNextBtn')) {
        const nextIdx = (tState.stepIndex + 1) % tour.stops.length;
        Store.setTour({ id: tour.id, stepIndex: nextIdx });
        Store.selectStop(tour.stops[nextIdx]);
      }
    });

    // Ruler Banner Actions
    document.getElementById('rulerBanner')?.addEventListener('click', (e) => {
      if (e.target.closest('#rulerResetBtn')) {
        Store.setRuler({ pointA: null, pointB: null });
      } else if (e.target.closest('#rulerCloseBtn')) {
        Store.setRuler({ active: false, pointA: null, pointB: null });
        updateEngineAndThemeButtons();
      }
    });

    // Audio Modal Actions
    document.getElementById('closeAudioModalBtn')?.addEventListener('click', () => {
      document.getElementById('audioModalOverlay')?.classList.add('hidden');
    });
    document.getElementById('audioPresetsList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-audio-preset]');
      if (!btn) return;
      window.AtlasAudio.setPreset(btn.dataset.audioPreset);
      openAudioModal();
    });
    document.getElementById('audioMuteToggleBtn')?.addEventListener('click', () => {
      Store.state.soundEnabled = !Store.state.soundEnabled;
      if (!Store.state.soundEnabled) window.AtlasAudio.stopAmbient();
      else window.AtlasAudio.setPreset(window.AtlasAudio.getPreset());
      openAudioModal();
    });
    document.getElementById('audioVolSlider')?.addEventListener('input', (e) => {
      window.AtlasAudio.setVolume(e.target.value);
    });
    document.getElementById('audioTestBtn')?.addEventListener('click', () => {
      window.AtlasAudio.playTone('select');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchIn?.focus();
      } else if (e.key === 'Escape') {
        document.getElementById('hubModalOverlay')?.classList.add('hidden');
        document.getElementById('figureModalOverlay')?.classList.add('hidden');
        document.getElementById('audioModalOverlay')?.classList.add('hidden');
        document.getElementById('imageLightbox')?.classList.add('hidden');
        document.getElementById('searchDropdown')?.classList.add('hidden');
      } else if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
        if (e.key.toLowerCase() === 'x') {
          document.getElementById('rulerToggleBtn')?.click();
        } else if (e.key.toLowerCase() === 'm') {
          openAudioModal();
        }
      }
    });

    // WebGL Fallback Notification
    document.addEventListener('atlas:engine-fallback', () => {
      updateEngineAndThemeButtons();
    });

    Store.on('lang:changed', applyI18n);
    Store.on('filters:changed', updateCounter);
    Store.on('tour:changed', updateTourBanner);
    Store.on('ruler:changed', updateRulerBanner);
    Store.on('engine:changed', updateEngineAndThemeButtons);
  }

  async function bootstrap() {
    applyI18n();
    updateFilterButtons();
    wireEvents();
    window.EditorialSheet?.init();
    window.ExplorationHub?.init();

    // Update Today in History badge
    const now = new Date();
    const badge = document.getElementById('todayDateBadge');
    if (badge) {
      badge.textContent = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    // Initialize spatial engine
    await window.SpatialController.init('mapStage', 'mapTooltip');
    updateEngineAndThemeButtons();

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();

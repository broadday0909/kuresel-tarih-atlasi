// Editorial Story Card (Desktop) & Swipeable Bottom Sheet (Mobile) + Battle Simulator + Figure Dossier
(function () {
  const Store = window.AtlasCore;
  const Geo = window.GeoUtils;
  const DATA = window.AtlasData || {};

  let sheetEl = null;
  let activeSlideIdx = 0;
  let activeSlides = [];
  let currentMobileSnap = 'half'; // 'peek' | 'half' | 'full'
  const wikiCache = new Map();

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getGallerySlides(stop) {
    const lang = Store.state.lang;
    const isEn = lang === 'en';
    const galleries = DATA.CITY_LANDMARK_GALLERIES || {};
    const curated = galleries[stop.id] || [];
    const fallbackUri = Geo.createMuseumCoverSvgDataUri(stop, lang);

    const slides = curated.map(g => ({
      imageUrl: g.imageUrl || stop.coverImage || fallbackUri,
      fallbackUri,
      title: isEn ? (g.title_en || g.title_tr) : g.title_tr,
      caption: isEn ? (g.caption_en || g.caption_tr) : g.caption_tr,
      badge: isEn ? (g.type_en || g.type_tr || 'Heritage') : (g.type_tr || 'Tarihi Yapı')
    }));

    // Always include primary cover slide at end or beginning
    const coverSlide = {
      imageUrl: stop.coverImage || fallbackUri,
      fallbackUri,
      title: isEn ? stop.title_en : stop.title,
      caption: isEn ? stop.imageCaption_en : stop.imageCaption,
      badge: isEn ? stop.year_en : stop.year
    };

    if (!slides.length) return [coverSlide];
    return [...slides, coverSlide];
  }

  function bindCoverImage() {
    const imgEl = document.getElementById('sheetCoverImg');
    const titleEl = document.getElementById('sheetSlideTitle');
    const capEl = document.getElementById('sheetSlideCaption');
    const badgeEl = document.getElementById('sheetSlideBadge');
    const btnsWrap = document.getElementById('sheetSlideDots');
    if (!imgEl || !activeSlides.length) return;

    const slide = activeSlides[activeSlideIdx] || activeSlides[0];
    imgEl.onerror = () => {
      if (imgEl.src !== slide.fallbackUri) {
        imgEl.src = slide.fallbackUri;
      }
    };
    imgEl.src = slide.imageUrl || slide.fallbackUri;
    if (titleEl) titleEl.textContent = slide.title || '';
    if (capEl) capEl.textContent = slide.caption || '';
    if (badgeEl) badgeEl.textContent = slide.badge || '';

    if (btnsWrap) {
      btnsWrap.innerHTML = activeSlides.map((_, idx) => `
        <button type="button" data-slide-idx="${idx}"
          class="chip-btn ${idx === activeSlideIdx ? 'active' : ''}"
          style="padding:3px 8px;font-size:10px;">
          ${idx + 1}
        </button>
      `).join('');
    }
  }

  function renderBattlePanel(stop) {
    const wars = Store.getWarsForStop(stop);
    const wrap = document.getElementById('sheetWarSection');
    if (!wrap) return;
    if (!wars.length) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }

    wrap.classList.remove('hidden');
    const lang = Store.state.lang;
    const isEn = lang === 'en';
    const warIdx = Store.state.activeWarIndex;
    const phaseIdx = Store.state.activePhaseIndex;
    const isPlaying = Store.state.isBattlePlaying;

    const listHtml = wars.map((w, idx) => {
      const label = isEn ? (w.short_en || w.short_tr) : w.short_tr;
      const active = idx === warIdx;
      return `
        <button type="button" class="war-branch-btn ${active ? 'active' : ''}" data-war-idx="${idx}">
          <span>⚔️ ${esc(label)}</span>
          <span style="font-family:var(--font-mono);font-size:10px;opacity:0.8;">${esc(w.year || '')}</span>
        </button>
      `;
    }).join('');

    let detailHtml = '';
    if (warIdx >= 0 && wars[warIdx]) {
      const phases = Geo.buildBattlePhases(stop, wars[warIdx]);
      const curPhase = phases[phaseIdx] || phases[0];
      const phaseButtons = phases.map((p, pIdx) => `
        <button type="button" data-phase-idx="${pIdx}"
          class="chip-btn ${pIdx === phaseIdx ? 'active-war' : ''}"
          style="flex:1;justify-content:center;font-size:10.5px;">
          ${esc(isEn ? (p.btn_en || p.btn_tr) : p.btn_tr)}
        </button>
      `).join('');

      detailHtml = `
        <div style="margin-top:10px;padding:12px;border-radius:12px;background:rgba(4,7,15,0.82);border:1px solid rgba(244,63,94,0.35);display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:11px;font-weight:800;color:#fda4af;text-transform:uppercase;letter-spacing:0.06em;">
              ${esc(isEn ? (wars[warIdx].title_en || wars[warIdx].short_en || wars[warIdx].short_tr) : (wars[warIdx].title_tr || wars[warIdx].short_tr))}
            </span>
            <button type="button" id="sheetPlayBattleBtn" class="chip-btn ${isPlaying ? 'active-war' : 'active'}" style="font-size:10.5px;">
              ${isPlaying ? '⏸ ' + Store.t('drawerStopBattle') : '▶️ ' + Store.t('drawerPlayBattle')}
            </button>
          </div>
          <div style="display:flex;gap:5px;">${phaseButtons}</div>
          <div style="font-size:12.5px;font-weight:700;color:#fde68a;">${esc(isEn ? curPhase.title_en : curPhase.title_tr)}</div>
          <p style="font-size:12px;line-height:1.5;color:#e2e8f0;">${esc(isEn ? curPhase.desc_en : curPhase.desc_tr)}</p>
          <div style="font-size:11px;color:#cbd5e1;display:flex;flex-direction:column;gap:4px;border-top:1px solid rgba(255,255,255,0.08);padding-top:7px;">
            <div><strong style="color:#fb7185;">🛡️ ${Store.t('drawerForces')}</strong> ${esc(isEn ? curPhase.forces_en : curPhase.forces_tr)}</div>
            <div><strong style="color:#34d399;">🎯 ${Store.t('drawerOutcome')}</strong> ${esc(isEn ? curPhase.outcome_en : curPhase.outcome_tr)}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:10px;color:#94a3b8;">
            <span>🔴 ${Store.t('drawerLegendAttack')}</span>
            <span>🟡 ${Store.t('drawerLegendDefense')}</span>
            <span>⭕ ${Store.t('drawerLegendRing')}</span>
          </div>
        </div>
      `;
    }

    wrap.innerHTML = `
      <div style="padding:12px;border-radius:14px;background:linear-gradient(135deg,rgba(76,5,25,0.45),rgba(10,16,32,0.9));border:1px solid rgba(244,63,94,0.34);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <h3 style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#fda4af;">
            ⚔️ ${Store.t('drawerWarsTitle')}
          </h3>
          <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:rgba(244,63,94,0.2);color:#fecdd3;">${wars.length}</span>
        </div>
        <p style="font-size:11px;color:#cbd5e1;margin-bottom:8px;">${Store.t('drawerWarsHint')}</p>
        <div style="display:flex;flex-direction:column;gap:6px;">${listHtml}</div>
        ${detailHtml}
      </div>
    `;
  }

  function renderSheet(stop) {
    if (!sheetEl) return;
    if (!stop) {
      sheetEl.classList.add('is-closed');
      return;
    }

    const lang = Store.state.lang;
    const isEn = lang === 'en';
    const city = isEn ? stop.city_en : stop.city;
    const country = isEn ? stop.country_en : stop.country;
    const year = isEn ? stop.year_en : stop.year;
    const title = isEn ? stop.title_en : stop.title;
    const desc = isEn ? stop.description_en : stop.description;
    const quote = isEn ? stop.quote_en : stop.quote;
    const isFav = Store.state.favorites.has(stop.id);

    activeSlides = getGallerySlides(stop);
    activeSlideIdx = 0;

    const filtered = Store.getFilteredStops();
    const curPos = filtered.findIndex(s => s.id === stop.id);

    document.getElementById('sheetTitle').textContent = `${stop.icon || '📍'} ${title}`;
    document.getElementById('sheetSubtitle').textContent = `${stop.flag || ''} ${city}, ${country} • ${year}`;

    const favBtn = document.getElementById('sheetFavBtn');
    if (favBtn) {
      favBtn.textContent = isFav ? '★' : '☆';
      favBtn.classList.toggle('active', isFav);
    }

    document.getElementById('sheetDesc').textContent = desc;

    const quoteWrap = document.getElementById('sheetQuote');
    if (quote) {
      quoteWrap.textContent = quote;
      quoteWrap.classList.remove('hidden');
    } else {
      quoteWrap.classList.add('hidden');
    }

    // Figures & Works tags
    const figWrap = document.getElementById('sheetFiguresList');
    if (figWrap) {
      figWrap.innerHTML = (stop.figuresAndWorks || []).map((tag, idx) => `
        <button type="button" class="chip-btn" data-fig-idx="${idx}" style="font-size:11px;">
          <span>📖</span>
          <span>${esc(tag)}</span>
        </button>
      `).join('');
    }

    // Labels for i18n
    document.getElementById('sheetGalleryLbl').textContent = Store.t('drawerGallery');
    document.getElementById('sheetAnalysisLbl').textContent = Store.t('drawerAnalysis');
    document.getElementById('sheetQuoteLbl').textContent = Store.t('drawerQuote');
    document.getElementById('sheetFiguresLbl').textContent = Store.t('drawerFigures');
    document.getElementById('sheetFiguresHint').textContent = Store.t('drawerFiguresHint');
    document.getElementById('sheetPrevBtn').textContent = `◀ ${Store.t('drawerPrev')}`;
    document.getElementById('sheetNextBtn').textContent = `${Store.t('drawerNext')} ▶`;
    document.getElementById('sheetCiteBtn').textContent = `📚 ${Store.t('drawerCite')}`;
    document.getElementById('sheetStepPos').textContent = curPos >= 0 ? `${curPos + 1} / ${filtered.length}` : '';

    bindCoverImage();
    renderBattlePanel(stop);

    sheetEl.classList.remove('is-closed');
    if (window.innerWidth < 768) {
      setMobileSnap('half');
    }
  }

  function setMobileSnap(snap) {
    currentMobileSnap = snap;
    if (!sheetEl) return;
    sheetEl.classList.remove('snap-full', 'snap-peek');
    if (snap === 'full') sheetEl.classList.add('snap-full');
    else if (snap === 'peek') sheetEl.classList.add('snap-peek');
  }

  // ==================== FIGURE DOSSIER MODAL (CURATED + WIKIPEDIA API) ====================
  function parseFigureName(tag) {
    const m = String(tag).match(/^([^(]+)\(([^)]+)\)/);
    if (m) return { primary: m[1].trim(), secondary: m[2].trim(), full: tag };
    return { primary: String(tag).trim(), secondary: '', full: tag };
  }

  async function fetchWikiSummary(query, lang) {
    const wikiLang = lang === 'en' ? 'en' : 'tr';
    const key = `${wikiLang}::${query}`;
    if (wikiCache.has(key)) return wikiCache.get(key);
    try {
      const url = `https://${wikiLang}.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=1&prop=extracts|pageimages&exchars=1600&explaintext=1&pithumbsize=500&origin=*`;
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(tid);
      if (!res.ok) return null;
      const data = await res.json();
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
      if (!pages.length || !(pages[0].extract || '').trim()) return null;
      const p = pages[0];
      const result = {
        title: p.title,
        extract: p.extract.trim(),
        thumb: p.thumbnail ? p.thumbnail.source : null,
        url: `https://${wikiLang}.wikipedia.org/?curid=${p.pageid}`
      };
      wikiCache.set(key, result);
      return result;
    } catch {
      return null;
    }
  }

  async function openFigureModal(stop, figIdx) {
    const modal = document.getElementById('figureModalOverlay');
    if (!modal || !stop) return;
    const tags = stop.figuresAndWorks || [];
    const tag = tags[figIdx] || tags[0];
    if (!tag) return;

    const lang = Store.state.lang;
    const isEn = lang === 'en';
    const parsed = parseFigureName(tag);
    const city = isEn ? stop.city_en : stop.city;
    const year = isEn ? stop.year_en : stop.year;
    const desc = isEn ? stop.description_en : stop.description;

    document.getElementById('figModalTitle').textContent = parsed.primary;
    document.getElementById('figModalSub').textContent = `${city} • ${year} • ${Store.t('figureSubtitle')}`;
    document.getElementById('figModalImg').src = Geo.createMuseumCoverSvgDataUri(stop, lang);
    document.getElementById('figModalCurated').innerHTML = `
      <p style="font-size:13px;line-height:1.6;color:#e2e8f0;margin-bottom:8px;">
        <strong>${esc(tag)}</strong> — ${esc(desc)}
      </p>
      <p id="figWikiStatus" style="font-size:11.5px;color:#94a3b8;font-style:italic;">${Store.t('figureLoading')}</p>
      <div id="figWikiExtract" style="margin-top:8px;font-size:12.5px;line-height:1.6;color:#cbd5e1;"></div>
    `;
    const wikiLink = document.getElementById('figWikiLink');
    wikiLink.classList.add('hidden');
    modal.classList.remove('hidden');

    const wiki = await fetchWikiSummary(parsed.primary, lang);
    const statusEl = document.getElementById('figWikiStatus');
    const extractEl = document.getElementById('figWikiExtract');
    if (wiki) {
      if (wiki.thumb) document.getElementById('figModalImg').src = wiki.thumb;
      if (statusEl) statusEl.textContent = `📚 Wikipedia: ${wiki.title}`;
      if (extractEl) extractEl.textContent = wiki.extract;
      wikiLink.href = wiki.url;
      wikiLink.textContent = Store.t('figureWikiBtn') + ' ↗';
      wikiLink.classList.remove('hidden');
    } else if (statusEl) {
      statusEl.textContent = '';
    }
  }

  function openLightbox() {
    const lb = document.getElementById('imageLightbox');
    const lbImg = document.getElementById('lightboxImg');
    const lbCap = document.getElementById('lightboxCaption');
    if (!lb || !lbImg || !activeSlides.length) return;
    const slide = activeSlides[activeSlideIdx] || activeSlides[0];
    lbImg.src = slide.imageUrl || slide.fallbackUri;
    lbImg.onerror = () => { lbImg.src = slide.fallbackUri; };
    if (lbCap) lbCap.textContent = `${slide.title || ''} — ${slide.caption || ''}`;
    lb.classList.remove('hidden');
  }

  function init() {
    sheetEl = document.getElementById('editorialSheet');
    if (!sheetEl) return;

    document.getElementById('sheetCloseBtn')?.addEventListener('click', () => {
      Store.selectStop(null);
    });

    document.getElementById('sheetFavBtn')?.addEventListener('click', () => {
      const id = Store.state.selectedStopId;
      if (!id) return;
      const fav = Store.toggleFavorite(id);
      window.AtlasAudio?.playTone('select');
      const btn = document.getElementById('sheetFavBtn');
      if (btn) {
        btn.textContent = fav ? '★' : '☆';
        btn.classList.toggle('active', fav);
      }
    });

    document.getElementById('sheetCiteBtn')?.addEventListener('click', () => {
      window.ExplorationHub?.open('saved');
    });

    document.getElementById('sheetZoomImgBtn')?.addEventListener('click', openLightbox);
    document.getElementById('sheetCoverImg')?.addEventListener('click', openLightbox);
    document.getElementById('closeLightboxBtn')?.addEventListener('click', () => {
      document.getElementById('imageLightbox')?.classList.add('hidden');
    });
    document.getElementById('imageLightbox')?.addEventListener('click', (e) => {
      if (e.target.id === 'imageLightbox') e.target.classList.add('hidden');
    });

    document.getElementById('closeFigureModalBtn')?.addEventListener('click', () => {
      document.getElementById('figureModalOverlay')?.classList.add('hidden');
    });

    document.getElementById('sheetSlideDots')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-slide-idx]');
      if (!btn) return;
      activeSlideIdx = Number(btn.dataset.slideIdx) || 0;
      bindCoverImage();
    });

    document.getElementById('sheetFiguresList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fig-idx]');
      if (!btn) return;
      const stop = Store.getStopById(Store.state.selectedStopId);
      if (stop) openFigureModal(stop, Number(btn.dataset.figIdx));
    });

    document.getElementById('sheetWarSection')?.addEventListener('click', (e) => {
      const warBtn = e.target.closest('[data-war-idx]');
      if (warBtn) {
        window.AtlasAudio?.playTone('battle');
        const idx = Number(warBtn.dataset.warIdx);
        Store.setWarSelection(idx === Store.state.activeWarIndex ? -1 : idx, 0, false);
        return;
      }
      const phaseBtn = e.target.closest('[data-phase-idx]');
      if (phaseBtn) {
        window.AtlasAudio?.playTone('click');
        Store.setWarSelection(Store.state.activeWarIndex, Number(phaseBtn.dataset.phaseIdx), false);
        return;
      }
      if (e.target.closest('#sheetPlayBattleBtn')) {
        window.AtlasAudio?.playTone('battle');
        Store.setWarSelection(
          Store.state.activeWarIndex,
          Store.state.activePhaseIndex,
          !Store.state.isBattlePlaying
        );
      }
    });

    // Prev / Next stop navigation
    const stepStop = (dir) => {
      const list = Store.getFilteredStops();
      if (!list.length) return;
      const curIdx = list.findIndex(s => s.id === Store.state.selectedStopId);
      const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + list.length) % list.length;
      window.AtlasAudio?.playTone('select');
      Store.selectStop(list[nextIdx].id);
    };
    document.getElementById('sheetPrevBtn')?.addEventListener('click', () => stepStop(-1));
    document.getElementById('sheetNextBtn')?.addEventListener('click', () => stepStop(1));

    // Mobile swipe handle on bottom sheet
    const handle = document.getElementById('sheetDragHandle');
    if (handle) {
      let startY = 0;
      handle.addEventListener('pointerdown', (e) => {
        startY = e.clientY;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointerup', (e) => {
        const dy = e.clientY - startY;
        if (dy < -40) {
          setMobileSnap(currentMobileSnap === 'peek' ? 'half' : 'full');
        } else if (dy > 40) {
          setMobileSnap(currentMobileSnap === 'full' ? 'half' : 'peek');
        } else {
          setMobileSnap(currentMobileSnap === 'half' ? 'full' : 'half');
        }
      });
    }

    Store.on('stop:selected', ({ stop }) => renderSheet(stop));
    Store.on('battle:changed', ({ stop }) => {
      if (stop) renderBattlePanel(stop);
    });
    Store.on('lang:changed', () => {
      const stop = Store.getStopById(Store.state.selectedStopId);
      if (stop) renderSheet(stop);
    });
  }

  window.EditorialSheet = { init, setMobileSnap };
})();

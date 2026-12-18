// Unified Discovery Hub: Tours, Trade Routes, Empires, Today in History, Compare, Quiz + PNG Certificate, Favorites & Academic Citation
(function () {
  const Store = window.AtlasCore;
  const Geo = window.GeoUtils;
  const DATA = window.AtlasData || {};

  let activeTab = 'tours';
  let quizCat = 'all';
  let quizIdx = 0;
  let quizScore = 0;
  let quizAnswered = false;

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function open(tab) {
    if (tab) activeTab = tab;
    const overlay = document.getElementById('hubModalOverlay');
    if (!overlay) return;
    overlay.classList.remove('hidden');
    renderHub();
  }

  function close() {
    document.getElementById('hubModalOverlay')?.classList.add('hidden');
  }

  function renderTabs() {
    const tabs = [
      ['tours', Store.t('tabTours')],
      ['trade', Store.t('tabTrade')],
      ['empires', Store.t('tabEmpires')],
      ['today', Store.t('tabToday')],
      ['compare', Store.t('tabCompare')],
      ['quiz', Store.t('tabQuiz')],
      ['saved', Store.t('tabSaved')]
    ];
    const bar = document.getElementById('hubTabsBar');
    if (!bar) return;
    bar.innerHTML = tabs.map(([id, label]) => `
      <button type="button" data-hub-tab="${id}" class="chip-btn ${activeTab === id ? 'active' : ''}">
        ${label}
      </button>
    `).join('');
  }

  function renderHub() {
    document.getElementById('hubModalTitle').textContent = Store.t('hubTitle');
    renderTabs();
    const body = document.getElementById('hubContent');
    if (!body) return;
    const isEn = Store.state.lang === 'en';

    if (activeTab === 'tours') {
      const tours = DATA.GUIDED_TOURS_DATABASE || [];
      body.innerHTML = `
        <div class="hub-grid">
          ${tours.map(t => `
            <div class="hub-card ${Store.state.activeTour?.id === t.id ? 'active' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:20px;">${t.icon}</span>
                <span style="font-size:10px;font-family:var(--font-mono);color:var(--gold);">${t.stops.length} ${isEn ? 'Stops' : 'Durak'}</span>
              </div>
              <div style="font-weight:700;font-size:13.5px;color:#fff;">${esc(isEn ? t.title_en : t.title_tr)}</div>
              <p style="font-size:11.5px;color:#94a3b8;line-height:1.45;flex:1;">${esc(isEn ? t.desc_en : t.desc_tr)}</p>
              <button type="button" class="chip-btn active" data-start-tour="${t.id}" style="justify-content:center;">
                ▶ ${Store.t('startTourBtn')}
              </button>
            </div>
          `).join('')}
        </div>
      `;
    } else if (activeTab === 'trade') {
      const routes = DATA.HISTORIC_TRADE_ROUTES || [];
      const activeIds = Store.state.activeTradeRouteIds;
      body.innerHTML = `
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
          <button type="button" class="chip-btn active" data-trade-all="1">🌐 ${Store.t('showAll')}</button>
          <button type="button" class="chip-btn" data-trade-clear="1">✕ ${Store.t('clearLayer')}</button>
        </div>
        <div class="hub-grid">
          ${routes.map(r => {
            const on = activeIds.includes('all') || activeIds.includes(r.id);
            return `
              <div class="hub-card ${on ? 'active' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:20px;">${r.icon}</span>
                  <span style="font-size:10px;font-family:var(--font-mono);color:${r.color};">${esc(r.length_km)}</span>
                </div>
                <div style="font-weight:700;font-size:13px;color:#fff;">${esc(isEn ? r.name_en : r.name_tr)}</div>
                <div style="font-size:10.5px;color:var(--gold);">${esc(isEn ? r.era_en : r.era_tr)}</div>
                <p style="font-size:11.5px;color:#94a3b8;line-height:1.45;flex:1;">${esc(isEn ? r.desc_en : r.desc_tr)}</p>
                <button type="button" class="chip-btn ${on ? 'active' : ''}" data-trade-focus="${r.id}" style="justify-content:center;">
                  🗺️ ${Store.t('focusLayerBtn')}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (activeTab === 'empires') {
      const empires = DATA.HISTORIC_EMPIRES_DATABASE || [];
      const activeIds = Store.state.activeEmpireIds;
      body.innerHTML = `
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
          <button type="button" class="chip-btn active" data-emp-all="1">👑 ${Store.t('showAll')}</button>
          <button type="button" class="chip-btn" data-emp-clear="1">✕ ${Store.t('clearLayer')}</button>
        </div>
        <div class="hub-grid">
          ${empires.map(emp => {
            const on = activeIds.includes('all') || activeIds.includes(emp.id);
            return `
              <div class="hub-card ${on ? 'active' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:20px;">${emp.icon}</span>
                  <span style="font-size:10px;color:${emp.color};font-family:var(--font-mono);">${esc(isEn ? emp.era_en : emp.era_tr)}</span>
                </div>
                <div style="font-weight:700;font-size:13px;color:#fff;">${esc(isEn ? emp.name_en : emp.name_tr)}</div>
                <p style="font-size:11.5px;color:#94a3b8;line-height:1.45;flex:1;">${esc(isEn ? emp.desc_en : emp.desc_tr)}</p>
                <button type="button" class="chip-btn ${on ? 'active' : ''}" data-emp-focus="${emp.id}" style="justify-content:center;">
                  🗺️ ${Store.t('focusLayerBtn')}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (activeTab === 'today') {
      const events = DATA.TODAY_IN_HISTORY_EVENTS || [];
      const now = new Date();
      const monthNamesTr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
      const sorted = [...events].sort((a, b) => {
        const matchA = (a.month === now.getMonth() + 1 && a.day === now.getDate()) ? 0 : 1;
        const matchB = (b.month === now.getMonth() + 1 && b.day === now.getDate()) ? 0 : 1;
        return matchA - matchB;
      });
      body.innerHTML = `
        <div class="hub-grid">
          ${sorted.map(ev => `
            <div class="hub-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="brand-badge">${ev.day} ${monthNamesTr[(ev.month - 1) % 12]} • ${esc(ev.year)}</span>
                <span style="font-size:11px;color:#94a3b8;">${esc(isEn ? ev.city_en : ev.city)}</span>
              </div>
              <div style="font-weight:700;font-size:13px;color:#fff;">${esc(isEn ? ev.title_en : ev.title)}</div>
              <p style="font-size:11.5px;color:#cbd5e1;line-height:1.45;flex:1;">${esc(isEn ? ev.summary_en : ev.summary)}</p>
              <button type="button" class="chip-btn active" data-fly-stop="${ev.cityId}" style="justify-content:center;">
                🧭 ${Store.t('flyToStopBtn')}
              </button>
            </div>
          `).join('')}
        </div>
      `;
    } else if (activeTab === 'compare') {
      const { compare } = Store.state;
      const stopA = Store.getStopById(compare.stopAId) || Store.STOPS[0];
      const stopB = Store.getStopById(compare.stopBId) || Store.STOPS[1];
      const km = Geo.haversineKm(stopA.lat, stopA.lng, stopB.lat, stopB.lng);
      const metrics = Geo.formatTravelMetrics(km, Store.state.lang);

      const optionsHtml = (selectedId) => Store.STOPS.map(s =>
        `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${esc(isEn ? s.city_en : s.city)} (${esc(isEn ? s.country_en : s.country)})</option>`
      ).join('');

      body.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px;">
          <select id="cmpSelectA" class="search-input" style="flex:1;min-width:180px;padding:8px 10px;">${optionsHtml(stopA.id)}</select>
          <button type="button" id="cmpSwapBtn" class="chip-btn">⇄ ${Store.t('compareSwap')}</button>
          <select id="cmpSelectB" class="search-input" style="flex:1;min-width:180px;padding:8px 10px;">${optionsHtml(stopB.id)}</select>
          <button type="button" id="cmpDrawArcBtn" class="chip-btn active">🌐 ${Store.t('compareDrawArc')}</button>
        </div>
        <div style="padding:12px;border-radius:12px;background:rgba(56,189,248,0.1);border:1px solid rgba(56,189,248,0.3);margin-bottom:12px;display:flex;flex-wrap:wrap;gap:16px;font-size:12px;">
          <span>📏 <strong>${metrics.kmText}</strong></span>
          <span>🐪 ${Store.t('rulerCaravan')}: <strong>${metrics.caravanText}</strong></span>
          <span>⛵ ${Store.t('rulerShip')}: <strong>${metrics.shipText}</strong></span>
          <span>⏳ Δ: <strong>${Math.abs(stopA.numericYear - stopB.numericYear)} ${isEn ? 'yrs' : 'yıl'}</strong></span>
        </div>
        <div class="hub-grid">
          ${[stopA, stopB].map(s => `
            <div class="hub-card">
              <div style="font-size:15px;font-weight:800;color:var(--gold-bright);">${s.flag} ${esc(isEn ? s.city_en : s.city)}</div>
              <div style="font-size:11px;color:var(--sky);font-family:var(--font-mono);">${esc(isEn ? s.year_en : s.year)} • ${esc(s.era)}</div>
              <div style="font-size:12.5px;font-weight:700;color:#fff;">${esc(isEn ? s.title_en : s.title)}</div>
              <p style="font-size:11.5px;color:#cbd5e1;line-height:1.5;">${esc(isEn ? s.description_en : s.description)}</p>
              <div style="font-size:11px;color:#94a3b8;"><strong>${Store.t('drawerFigures')}:</strong> ${esc((s.figuresAndWorks || []).join(', '))}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (activeTab === 'quiz') {
      renderQuiz(body);
    } else if (activeTab === 'saved') {
      renderSavedAndCitation(body);
    }
  }

  function renderQuiz(body) {
    const isEn = Store.state.lang === 'en';
    const allQ = DATA.QUIZ_QUESTIONS || [];
    const pool = quizCat === 'all' ? allQ : allQ.filter(q => q.category === quizCat);

    const catBar = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;align-items:center;justify-content:space-between;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${[['all', isEn ? 'All' : 'Tümü'], ['turk_tarihi', isEn ? 'Turkish History' : 'Türk Tarihi'], ['dunya_tarihi', isEn ? 'World History' : 'Dünya Tarihi'], ['edebiyat', isEn ? 'Literature' : 'Edebiyat']].map(([c, lbl]) => `
            <button type="button" data-quiz-cat="${c}" class="chip-btn ${quizCat === c ? 'active' : ''}">${lbl}</button>
          `).join('')}
        </div>
        <span style="font-family:var(--font-mono);font-size:12px;color:var(--gold-bright);">
          ${Store.t('quizScore')}: ${quizScore} / ${pool.length}
        </span>
      </div>
    `;

    if (quizIdx >= pool.length) {
      const pct = pool.length ? Math.round((quizScore / pool.length) * 100) : 0;
      body.innerHTML = catBar + `
        <div class="hub-card active" style="align-items:center;text-align:center;padding:24px;">
          <div style="font-size:34px;">🏆</div>
          <h3 style="font-family:var(--font-display);font-size:20px;color:var(--gold-bright);">${Store.t('quizCertTitle')}</h3>
          <p style="font-size:14px;color:#e2e8f0;">${quizScore} / ${pool.length} (${pct}%)</p>
          <input id="certNameInput" type="text" class="search-input" style="max-width:320px;padding:8px 12px;text-align:center;" placeholder="${Store.t('quizCertPlaceholder')}">
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
            <button type="button" id="downloadCertBtn" class="chip-btn active">🎓 ${Store.t('quizDownloadCert')}</button>
            <button type="button" id="restartQuizBtn" class="chip-btn">🔄 ${Store.t('quizRestart')}</button>
          </div>
        </div>
      `;
      return;
    }

    const q = pool[quizIdx];
    const opts = isEn ? q.options_en : q.options_tr;
    body.innerHTML = catBar + `
      <div class="hub-card" style="gap:12px;">
        <div style="font-size:11px;font-family:var(--font-mono);color:var(--sky);">${quizIdx + 1} / ${pool.length}</div>
        <div style="font-size:14.5px;font-weight:700;line-height:1.5;color:#fff;">${esc(isEn ? q.q_en : q.q_tr)}</div>
        <div id="quizOpts" style="display:flex;flex-direction:column;gap:8px;">
          ${opts.map((opt, idx) => `
            <button type="button" data-quiz-ans="${idx}" class="chip-btn" style="padding:10px 12px;justify-content:flex-start;font-size:12.5px;">
              <strong>${String.fromCharCode(65 + idx)}.</strong> <span>${esc(opt)}</span>
            </button>
          `).join('')}
        </div>
        <div id="quizFeedback" class="hidden" style="padding:10px 12px;border-radius:10px;background:rgba(15,23,42,0.9);border:1px solid var(--border-gold);font-size:12px;line-height:1.5;"></div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" id="nextQuizBtn" class="chip-btn active hidden">${quizIdx + 1 === pool.length ? Store.t('quizFinish') : Store.t('quizNext')} ▶</button>
        </div>
      </div>
    `;
  }

  function downloadCertificate(name, score, total) {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 800;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#04070f';
    ctx.fillRect(0, 0, 1200, 800);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 1136, 736);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 48, 1104, 704);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('TÜBİTAK 3B DÜNYA KÜLTÜR MİRASI PROJESİ', 600, 140);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('BAŞARI SERTİFİKASI', 600, 220);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.fillText(name || 'Atlas Kâşifi', 600, 350);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Küresel Tarih ve Edebiyat Atlası Bilgi Yarışması: ${score} / ${total}`, 600, 440);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Akademik Danışman: Öğr. Gör. Dr. Ayşegül Elçi • Geliştirici: Bayram Akpamukçu & Sami Yusuf Maral', 600, 660);

    const a = document.createElement('a');
    a.download = 'tubitak-atlas-sertifika.png';
    a.href = c.toDataURL('image/png');
    a.click();
  }

  function renderSavedAndCitation(body) {
    const isEn = Store.state.lang === 'en';
    const favStops = [...Store.state.favorites].map(id => Store.getStopById(id)).filter(Boolean);
    const activeStop = Store.getStopById(Store.state.selectedStopId) || Store.STOPS[0];
    const city = isEn ? activeStop.city_en : activeStop.city;
    const title = isEn ? activeStop.title_en : activeStop.title;
    const citeUrl = window.location.href.split('#')[0] + '#' + activeStop.id;
    const todayIso = new Date().toISOString().slice(0, 10);

    const citationText = [
      `APA 7:`,
      `Akpamukçu, B., Maral, S. Y., & Elçi, A. (${new Date().getFullYear()}). ${city}: ${title}. Küresel Tarih ve Edebiyat Atlası (TÜBİTAK 3B Projesi). ${citeUrl}`,
      ``,
      `MLA 9:`,
      `Akpamukçu, Bayram, et al. "${city}: ${title}." Küresel Tarih ve Edebiyat Atlası, ${todayIso}, ${citeUrl}.`,
      ``,
      `BibTeX:`,
      `@misc{atlas_${activeStop.id},\n  author = {Akpamukçu, Bayram and Maral, Sami Yusuf and Elçi, Ayşegül},\n  title = {${city}: ${title}},\n  howpublished = {\\url{${citeUrl}}},\n  year = {${new Date().getFullYear()}}\n}`
    ].join('\n');

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div>
          <h4 style="font-size:12.5px;font-weight:700;color:var(--gold-bright);margin-bottom:8px;">⭐ ${isEn ? 'Favorite Stops' : 'Favori Duraklar'} (${favStops.length})</h4>
          ${favStops.length ? `
            <div class="hub-grid">
              ${favStops.map(s => `
                <div class="hub-card">
                  <div style="font-weight:700;font-size:13px;color:#fff;">${s.flag} ${esc(isEn ? s.city_en : s.city)}</div>
                  <div style="font-size:11px;color:#94a3b8;">${esc(isEn ? s.title_en : s.title)}</div>
                  <button type="button" class="chip-btn active" data-fly-stop="${s.id}">${Store.t('flyToStopBtn')}</button>
                </div>
              `).join('')}
            </div>
          ` : `<p style="font-size:12px;color:#94a3b8;">${Store.t('favEmpty')}</p>`}
        </div>
        <div class="hub-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <strong style="font-size:12.5px;color:var(--gold-bright);">📚 ${Store.t('citeHeading')}</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" id="copyCiteBtn" class="chip-btn active">${Store.t('citeCopy')}</button>
              <button type="button" id="downloadCiteBtn" class="chip-btn">${Store.t('citeDownload')}</button>
            </div>
          </div>
          <pre id="citeTextBox" style="font-family:var(--font-mono);font-size:11px;white-space:pre-wrap;color:#cbd5e1;background:rgba(4,7,15,0.8);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);">${esc(citationText)}</pre>
        </div>
      </div>
    `;
  }

  function init() {
    document.getElementById('closeHubModalBtn')?.addEventListener('click', close);
    document.getElementById('hubModalOverlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'hubModalOverlay') close();
    });

    document.getElementById('hubTabsBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hub-tab]');
      if (!btn) return;
      window.AtlasAudio?.playTone('click');
      activeTab = btn.dataset.hubTab;
      renderHub();
    });

    document.getElementById('hubContent')?.addEventListener('click', (e) => {
      const tourBtn = e.target.closest('[data-start-tour]');
      if (tourBtn) {
        const tour = (DATA.GUIDED_TOURS_DATABASE || []).find(t => t.id === tourBtn.dataset.startTour);
        if (tour && tour.stops.length) {
          window.AtlasAudio?.playTone('select');
          Store.setTour({ id: tour.id, stepIndex: 0 });
          Store.selectStop(tour.stops[0]);
          close();
        }
        return;
      }

      if (e.target.closest('[data-trade-all]')) {
        Store.setActiveTradeRoutes(['all']);
        window.SpatialController?.flyTo({ lat: 34, lng: 55, zoom: 2.3 });
        renderHub();
        return;
      }
      if (e.target.closest('[data-trade-clear]')) {
        Store.setActiveTradeRoutes([]);
        renderHub();
        return;
      }
      const tradeFocus = e.target.closest('[data-trade-focus]');
      if (tradeFocus) {
        const id = tradeFocus.dataset.tradeFocus;
        const r = (DATA.HISTORIC_TRADE_ROUTES || []).find(x => x.id === id);
        Store.setActiveTradeRoutes([id]);
        if (r) window.SpatialController?.flyTo({ lat: r.centerLat, lng: r.centerLng, zoom: 3.1 });
        close();
        return;
      }

      if (e.target.closest('[data-emp-all]')) {
        Store.setActiveEmpires(['all']);
        window.SpatialController?.flyTo({ lat: 38, lng: 35, zoom: 2.3 });
        renderHub();
        return;
      }
      if (e.target.closest('[data-emp-clear]')) {
        Store.setActiveEmpires([]);
        renderHub();
        return;
      }
      const empFocus = e.target.closest('[data-emp-focus]');
      if (empFocus) {
        const id = empFocus.dataset.empFocus;
        const emp = (DATA.HISTORIC_EMPIRES_DATABASE || []).find(x => x.id === id);
        Store.setActiveEmpires([id]);
        if (emp) window.SpatialController?.flyTo({ lat: emp.centerLat, lng: emp.centerLng, zoom: 3.0 });
        close();
        return;
      }

      const flyBtn = e.target.closest('[data-fly-stop]');
      if (flyBtn) {
        Store.selectStop(flyBtn.dataset.flyStop);
        close();
        return;
      }

      if (e.target.closest('#cmpSwapBtn')) {
        const { stopAId, stopBId } = Store.state.compare;
        Store.setCompare({ stopAId: stopBId, stopBId: stopAId });
        renderHub();
        return;
      }
      if (e.target.closest('#cmpDrawArcBtn')) {
        Store.setCompare({ active: true });
        const a = Store.getStopById(Store.state.compare.stopAId);
        if (a) window.SpatialController?.flyTo({ lat: a.lat, lng: a.lng, zoom: 2.4 });
        close();
        return;
      }

      const qCat = e.target.closest('[data-quiz-cat]');
      if (qCat) {
        quizCat = qCat.dataset.quizCat;
        quizIdx = 0;
        quizScore = 0;
        quizAnswered = false;
        renderHub();
        return;
      }
      const qAns = e.target.closest('[data-quiz-ans]');
      if (qAns && !quizAnswered) {
        quizAnswered = true;
        const chosen = Number(qAns.dataset.quizAns);
        const allQ = DATA.QUIZ_QUESTIONS || [];
        const pool = quizCat === 'all' ? allQ : allQ.filter(q => q.category === quizCat);
        const q = pool[quizIdx];
        if (!q) return;
        const isCorrect = chosen === q.correct;
        if (isCorrect) quizScore++;
        window.AtlasAudio?.playTone(isCorrect ? 'select' : 'battle');

        document.querySelectorAll('#quizOpts [data-quiz-ans]').forEach(b => {
          const i = Number(b.dataset.quizAns);
          if (i === q.correct) b.style.borderColor = '#34d399';
          else if (i === chosen) b.style.borderColor = '#f43f5e';
        });
        const fb = document.getElementById('quizFeedback');
        if (fb) {
          fb.textContent = Store.state.lang === 'en' ? q.explanation_en : q.explanation_tr;
          fb.classList.remove('hidden');
        }
        document.getElementById('nextQuizBtn')?.classList.remove('hidden');
        return;
      }
      if (e.target.closest('#nextQuizBtn')) {
        quizIdx++;
        quizAnswered = false;
        renderHub();
        return;
      }
      if (e.target.closest('#restartQuizBtn')) {
        quizIdx = 0;
        quizScore = 0;
        quizAnswered = false;
        renderHub();
        return;
      }
      if (e.target.closest('#downloadCertBtn')) {
        const name = document.getElementById('certNameInput')?.value?.trim();
        const allQ = DATA.QUIZ_QUESTIONS || [];
        const pool = quizCat === 'all' ? allQ : allQ.filter(q => q.category === quizCat);
        downloadCertificate(name, quizScore, pool.length);
        return;
      }

      if (e.target.closest('#copyCiteBtn')) {
        const txt = document.getElementById('citeTextBox')?.textContent || '';
        navigator.clipboard?.writeText(txt).catch(() => {});
        const b = document.getElementById('copyCiteBtn');
        if (b) b.textContent = Store.t('citeCopied');
        return;
      }
      if (e.target.closest('#downloadCiteBtn')) {
        const txt = document.getElementById('citeTextBox')?.textContent || '';
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `atlas-citation-${Store.state.selectedStopId || 'stop'}.txt`;
        a.click();
      }
    });

    document.getElementById('hubContent')?.addEventListener('change', (e) => {
      if (e.target.id === 'cmpSelectA') {
        Store.setCompare({ stopAId: e.target.value });
        renderHub();
      } else if (e.target.id === 'cmpSelectB') {
        Store.setCompare({ stopBId: e.target.value });
        renderHub();
      }
    });

    Store.on('lang:changed', () => {
      if (!document.getElementById('hubModalOverlay')?.classList.contains('hidden')) {
        renderHub();
      }
    });
  }

  window.ExplorationHub = { init, open, close };
})();

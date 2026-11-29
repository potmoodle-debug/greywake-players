(() => {
  const STORAGE_KEY = 'greywake-player-view-v1';
  const PREVIEW_KEY = 'greywake-gm-preview-v1';
  const ACCESS_KEY = 'greywake-access-code-v2';
  const AUTH_API_URL = 'https://tmqxxgzqiccclcjagdsh.supabase.co/functions/v1/live-session-state';
  const AUTH_API_KEY = 'sb_publishable_zML4qGtgQgMALEXFJn501w_1imfz8wl';
  const USERS = {
    martin: { label: 'Martin', character: 'Marek', slug: 'marek', role: 'player' },
    carla: { label: 'Carla', character: 'Velmira', slug: 'velmira', role: 'player' },
    ritchie: { label: 'Ritchie', character: 'Odie', slug: 'odie', role: 'player' },
    gm: { label: 'GM', character: 'GM', slug: 'gm', role: 'gm' }
  };

  const PREVIEW_RESOURCE_KEYS = new Set([
    'greywake:resources:marek:v1',
    'greywake:resources:odie:v1',
    'greywake:resources:velmira:v1'
  ]);

  function installPreviewStorageIsolation() {
    const proto = window.Storage?.prototype;
    if (!proto || proto.__greywakePreviewIsolation === true) return;
    const originalGet = proto.getItem;
    const originalSet = proto.setItem;
    const originalRemove = proto.removeItem;
    const scopedKey = key => {
      const value = String(key);
      return document.body?.dataset.gmPreview === 'true' && PREVIEW_RESOURCE_KEYS.has(value)
        ? `${value}:gmtest`
        : value;
    };
    proto.getItem = function(key) { return originalGet.call(this, scopedKey(key)); };
    proto.setItem = function(key, value) { return originalSet.call(this, scopedKey(key), value); };
    proto.removeItem = function(key) { return originalRemove.call(this, scopedKey(key)); };
    Object.defineProperty(proto, '__greywakePreviewIsolation', { value: true });
  }

  installPreviewStorageIsolation();

  function storedOwnerKey() {
    const key = localStorage.getItem(STORAGE_KEY);
    return key && USERS[key] ? key : null;
  }

  function current() {
    const key = storedOwnerKey();
    const code = sessionStorage.getItem(ACCESS_KEY);
    return key && code ? { key, ...USERS[key], code } : null;
  }

  function storedPreviewKey() {
    if (storedOwnerKey() !== 'gm') return null;
    const key = sessionStorage.getItem(PREVIEW_KEY);
    return key && key !== 'gm' && USERS[key]?.role === 'player' ? key : null;
  }

  let gmPreviewKey = storedPreviewKey();

  function setCurrent(key, code) {
    if (!USERS[key] || typeof code !== 'string' || code.length < 24) return;
    localStorage.setItem(STORAGE_KEY, key);
    sessionStorage.setItem(ACCESS_KEY, code);
    sessionStorage.removeItem(PREVIEW_KEY);
    gmPreviewKey = null;
    // Start each newly selected identity at Home with a fresh player view.
    reloadAt('#/');
  }

  function clearCurrent() {
    sessionStorage.removeItem(PREVIEW_KEY);
    sessionStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  }

  function ownerIsGM() {
    return storedOwnerKey() === 'gm';
  }

  function playerRouteFromGM(hash = location.hash || '') {
    const routeMap = {
      '#/gm-players': '#/my-greywake',
      '#/gm-prep': '#/',
      '#/gm-between': '#/',
      '#/gm-update': '#/',
      '#/gm-world': '#/greywake',
      '#/gm-archive': '#/greywake',
      '#/gm-inbox': '#/inbox',
      '#/gm-greywake': '#/greywake',
      '#/gm-campaign': '#/campaign',
      '#/gm-cockpit': '#/',
      '#/gm-session': '#/',
      '#/gm-whiteboard': '#/',
      '#/gm_session': '#/'
    };
    if (hash.startsWith('#/gm-world/record/')) return '#/record/' + hash.slice('#/gm-world/record/'.length);
    return routeMap[hash] || (hash.startsWith('#/gm-') ? '#/' : hash) || '#/';
  }

  function gmRouteFromPlayer(hash = location.hash || '') {
    if (hash === '#/inbox') return '#/gm-inbox';
    if (['#/mind', '#/my-greywake'].includes(hash)) return '#/gm-players';
    if (['#/campaign', '#/possibilities'].includes(hash) || hash.startsWith('#/possibilities/')) return '#/gm-prep';
    if (hash === '#/greywake') return '#/gm-world';
    if (hash.startsWith('#/record/')) return '#/gm-world/record/' + hash.slice('#/record/'.length);
    if (['#/brain', '#/map', '#/explore'].includes(hash)) return '#/gm-world';
    return hash.startsWith('#/gm-') ? hash : '#/gm-session';
  }

  function reloadAt(hash) {
    if (hash && location.hash !== hash) history.replaceState(null, '', hash);
    location.reload();
  }

  function enterGMPreview(key) {
    if (!ownerIsGM() || !USERS[key] || USERS[key].role !== 'player') return;
    sessionStorage.setItem(PREVIEW_KEY, key);
    reloadAt('#/');
  }

  function returnToGM() {
    if (!ownerIsGM()) return;
    sessionStorage.removeItem(PREVIEW_KEY);
    reloadAt(gmRouteFromPlayer());
  }

  function renderIdentity(user) {
    const topbar = document.querySelector('.topbar');
    if (!topbar) return;
    let wrap = document.getElementById('playerIdentity');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'playerIdentity';
      wrap.className = 'player-identity';
      topbar.insertBefore(wrap, document.getElementById('brainBtn'));
    }

    const previewing = ownerIsGM() && gmPreviewKey;
    if (previewing) {
      wrap.innerHTML = `<span>GM preview</span><strong>${user.character}</strong><button type="button" id="switchPlayer">Full GM</button>`;
      document.getElementById('switchPlayer').addEventListener('click', returnToGM);
    } else if (ownerIsGM()) {
      wrap.innerHTML = `<span>GM</span><strong>Full view</strong><button type="button" id="switchPlayer">Switch</button>`;
      document.getElementById('switchPlayer').addEventListener('click', clearCurrent);
    } else {
      wrap.innerHTML = `<span>${user.label}</span><strong>${user.character}</strong><button type="button" id="switchPlayer">Switch</button>`;
      document.getElementById('switchPlayer').addEventListener('click', clearCurrent);
    }
  }

  function renderGMPreviewBar() {
    let bar = document.getElementById('gmPreviewBar');
    if (!ownerIsGM()) {
      if (bar) bar.remove();
      return;
    }

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'gmPreviewBar';
      bar.className = 'gm-preview-bar';
      document.body.appendChild(bar);
    }

    const active = gmPreviewKey || 'gm';
    bar.innerHTML = `
      <span class="gm-preview-label">Preview as</span>
      <button data-preview="martin" class="${active === 'martin' ? 'active' : ''}">Marek</button>
      <button data-preview="carla" class="${active === 'carla' ? 'active' : ''}">Velmira</button>
      <button data-preview="ritchie" class="${active === 'ritchie' ? 'active' : ''}">Odie</button>
      <button data-preview="gm" class="${active === 'gm' ? 'active' : ''}">Full GM</button>`;

    bar.querySelectorAll('[data-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preview;
        if (key === 'gm') returnToGM();
        else enterGMPreview(key);
      });
    });
  }

  function normalizePlayerRoute() {
    if (document.body.dataset.role !== 'player') return;
    const target = playerRouteFromGM();
    if (target !== location.hash) history.replaceState(null, '', target);
  }

  function normalizePreviewRoute() {
    if (!(ownerIsGM() && gmPreviewKey)) return;
    normalizePlayerRoute();
  }

  function applyView(user) {
    const effectiveUser = user;
    const isPreview = ownerIsGM() && gmPreviewKey;

    document.body.dataset.player = effectiveUser.key;
    document.body.dataset.character = effectiveUser.character.toLowerCase();
    document.body.dataset.role = effectiveUser.role;
    document.body.dataset.gmPreview = isPreview ? 'true' : 'false';

    const safeMark = document.querySelector('.safe-mark');
    if (safeMark) safeMark.textContent = isPreview
      ? `GM preview · ${effectiveUser.character}`
      : effectiveUser.role === 'gm'
        ? 'GM view · all campaign layers'
        : `${effectiveUser.character} · personal archive`;

    const sidebarFoot = document.querySelector('.sidebar-foot');
    if (sidebarFoot) sidebarFoot.textContent = isPreview
      ? `Exact player-facing preview for ${effectiveUser.character}. GM-only and other-character material is hidden.`
      : effectiveUser.role === 'gm'
        ? 'GM view can include shared, personal and GM-only material.'
        : `Shared party knowledge plus material intended for ${effectiveUser.character}.`;

    ['gmCockpitShortcut','gmMindShortcut'].forEach(id => {
      const node = document.getElementById(id);
      if (node) node.hidden = Boolean(isPreview);
    });

    renderIdentity(effectiveUser);
    renderGMPreviewBar();

    const oldPanel = document.getElementById('personalWelcome');
    if (oldPanel) oldPanel.remove();
    const heroCopy = document.querySelector('.hero-copy');
    if (heroCopy) {
      const panel = document.createElement('div');
      panel.id = 'personalWelcome';
      panel.className = 'personal-welcome';
      panel.innerHTML = isPreview
        ? `<div class="eyebrow">GM PREVIEW</div><strong>You are seeing ${effectiveUser.character}’s site.</strong><p>This page was initialized in the same player mode as ${effectiveUser.character}'s real site. Use the preview bar to move between player perspectives.</p>`
        : effectiveUser.role === 'gm'
          ? `<div class="eyebrow">GM VIEW</div><strong>All player perspectives available.</strong><p>Use the preview bar to see the site exactly as Marek, Velmira or Odie sees it.</p>`
          : `<div class="eyebrow">YOUR GREYWAKE</div><strong>Welcome back, ${effectiveUser.character}.</strong><p>This view can contain details known to ${effectiveUser.character} that are not shown to the rest of the party.</p>`;
      heroCopy.appendChild(panel);
    }

    document.querySelectorAll('[data-visible-to]').forEach(el => {
      const allowed = el.dataset.visibleTo.split(',').map(v => v.trim().toLowerCase());
      const show = effectiveUser.role === 'gm' || allowed.includes('party') || allowed.includes(effectiveUser.key) || allowed.includes(effectiveUser.character.toLowerCase());
      el.classList.toggle('access-hidden', !show);
    });

    window.GreywakePlayer = effectiveUser;
    normalizePlayerRoute();
    normalizePreviewRoute();
    window.dispatchEvent(new CustomEvent('greywake:player-ready', { detail: effectiveUser }));
  }

  function showGate() {
    const shell = document.querySelector('.shell');
    shell?.setAttribute('inert', '');
    shell?.setAttribute('aria-hidden', 'true');
    const gate = document.createElement('div');
    gate.className = 'player-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'playerGateTitle');
    gate.setAttribute('aria-describedby', 'playerGateDescription');
    gate.innerHTML = `
      <div class="player-gate-card">
        <div class="tower-mark gate-tower"></div>
        <div class="eyebrow">GREYWAKE PLAYER ARCHIVE</div>
        <h1 id="playerGateTitle">Who is entering?</h1>
        <p id="playerGateDescription">Choose your name, then enter the private access code supplied by the GM.</p>
        <div class="player-choice-grid">
          <button type="button" data-user="martin"><strong>Martin</strong><span>Marek</span></button>
          <button type="button" data-user="carla"><strong>Carla</strong><span>Velmira</span></button>
          <button type="button" data-user="ritchie"><strong>Ritchie</strong><span>Odie</span></button>
          <button type="button" data-user="gm"><strong>GM</strong><span>Campaign view</span></button>
        </div>
        <form id="playerCodeForm" class="player-code-form hidden">
          <div id="chosenPlayer" class="chosen-player"></div>
          <label for="playerCode">Access code</label>
          <input id="playerCode" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required>
          <button type="submit">Enter Greywake</button>
          <div id="codeError" class="code-error" aria-live="polite"></div>
        </form>
      </div>`;
    document.body.appendChild(gate);

    let selected = null;
    gate.querySelectorAll('[data-user]').forEach(btn => {
      btn.addEventListener('click', () => {
        selected = btn.dataset.user;
        gate.querySelectorAll('[data-user]').forEach(b => b.classList.toggle('selected', b === btn));
        const form = document.getElementById('playerCodeForm');
        form.classList.remove('hidden');
        document.getElementById('chosenPlayer').textContent = USERS[selected].label + ' · ' + USERS[selected].character;
        const input = document.getElementById('playerCode');
        input.value = '';
        input.focus();
        document.getElementById('codeError').textContent = '';
      });
    });

    document.getElementById('playerCodeForm').addEventListener('submit', async event => {
      event.preventDefault();
      if (!selected) return;
      const input = document.getElementById('playerCode');
      const submit = document.querySelector('#playerCodeForm button[type="submit"]');
      const typed = input.value.trim();
      if (typed.length < 24 || typed.length > 128) {
        document.getElementById('codeError').textContent = 'Enter the private access code supplied by the GM.';
        input.select();
        return;
      }
      if (submit) { submit.disabled = true; submit.textContent = 'Checking…'; }
      try {
        const response = await fetch(AUTH_API_URL, {
          method: 'GET',
          headers: {
            apikey: AUTH_API_KEY,
            'x-greywake-character': USERS[selected].slug,
            'x-greywake-code': typed
          },
          cache: 'no-store'
        });
        if (!response.ok) throw new Error('Access code was not accepted.');
        await response.json();
        shell?.removeAttribute('inert');
        shell?.removeAttribute('aria-hidden');
        gate.remove();
        setCurrent(selected, typed);
      } catch (_error) {
        document.getElementById('codeError').textContent = 'That access code was not accepted. Check it and try again.';
        input.select();
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = 'Enter Greywake'; }
      }
    });

    gate.querySelector('[data-user]')?.focus();
  }

  function boot() {
    const owner = current();
    if (!owner) {
      showGate();
      return;
    }
    gmPreviewKey = storedPreviewKey();
    if (owner.key === 'gm' && gmPreviewKey) applyView({ key: gmPreviewKey, ...USERS[gmPreviewKey], code: owner.code, authCharacter: 'gm' });
    else applyView(owner);
  }

  // Centralise identity headers for every Greywake Edge Function request.
  // During GM preview the GM credential is retained, while x-greywake-view
  // scopes read-only responses to the selected player perspective.
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    const requestUrl = typeof input === 'string' ? input : input?.url || '';
    const owner = current();
    if (!owner || !String(requestUrl).includes('/functions/v1/')) return nativeFetch(input, init);
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init.headers || {}).forEach((value, key) => headers.set(key, value));
    const previewing = owner.key === 'gm' && gmPreviewKey && USERS[gmPreviewKey];
    headers.set('x-greywake-character', previewing ? USERS[gmPreviewKey].slug : owner.slug);
    headers.set('x-greywake-code', owner.code);
    if (previewing) headers.set('x-greywake-view', USERS[gmPreviewKey].slug);
    else headers.delete('x-greywake-view');
    return nativeFetch(input, { ...init, headers });
  };

  // This script is deferred and loaded after the page markup, so initialize now.
  // Later player scripts then see the correct role from their first execution.
  boot();
})();
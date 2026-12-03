// Shared header, menus and footer for every page.
(function () {
  const M = FC.MODELS;
  const ICONS = {
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6M12 16.8v.2"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    home: '<svg viewBox="0 0 48 48"><path d="M8 22L24 9l16 13v17H8z"/><path d="M20 39V28h8v11"/><path d="M33 18v-6h4v9"/></svg>',
    bolt: '<svg viewBox="0 0 48 48"><path d="M27 5L11 27h12l-3 16 17-23H25z"/></svg>',
    plug: '<svg viewBox="0 0 48 48"><path d="M17 6v9M31 6v9M12 15h24v8a12 12 0 0 1-24 0z"/><path d="M24 35v8"/></svg>',
    chat: '<svg viewBox="0 0 48 48"><path d="M8 10h32v22H20l-8 7v-7H8z"/><path d="M17 21l4 4 9-9"/></svg>',
    book: '<svg viewBox="0 0 48 48"><path d="M8 9h13a4 4 0 0 1 4 4v27a4 4 0 0 0-4-4H8zM40 9H29a4 4 0 0 0-4 4v27a4 4 0 0 1 4-4h11z"/></svg>',
    list: '<svg viewBox="0 0 48 48"><path d="M16 12h24M16 24h24M16 36h24"/><circle cx="9" cy="12" r="1.5"/><circle cx="9" cy="24" r="1.5"/><circle cx="9" cy="36" r="1.5"/></svg>',
  };
  FC.ICONS = ICONS;
  const mark = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';

  const order = ['model3', 'modelY', 'cybertruck', 'modelS', 'modelX'];
  const ask = (q) => `<button type="button" data-ask="${q}">${q}</button>`;

  const vehiclesMenu = `
    <div class="mega-inner">
      <div class="mega-grid">
        ${order.map((k) => `
          <div class="mega-item">
            <div class="thumb">${FC.car({ type: M[k].type, paint: '#dfe1e4', shadow: false })}</div>
            <h4>${M[k].name}</h4>
            <div class="sub">${M[k].discontinued ? 'Final inventory' : 'From ' + FC.money(FC.fromPrice(M[k]))}</div>
            <div class="links"><a href="/#${k}">Learn</a>${M[k].estimate ? `<a href="/estimate.html?model=${k}">Estimate</a>` : `<a href="/compare.html?a=${k}">Compare</a>`}</div>
          </div>`).join('')}
        <div class="mega-item">
          <div class="thumb icon">${ICONS.chat}</div>
          <h4>Fit Check</h4>
          <div class="sub">Which one fits you?</div>
          <div class="links"><a href="#" data-ask="Start the Fit Check">Start</a></div>
        </div>
        <div class="mega-item">
          <div class="thumb icon">${ICONS.list}</div>
          <h4>Compare</h4>
          <div class="sub">Price, range and seats</div>
          <div class="links"><a href="/compare.html">Compare</a></div>
        </div>
      </div>
      <div class="mega-side">
        <a href="/estimate.html">Monthly cost estimate</a>
        <a href="/compare.html">Compare models</a>
        ${ask('Book a test drive')}
        ${ask('Buying a used Tesla')}
        ${ask('Used-Tesla checklist')}
        ${ask('Battery warranty')}
        ${ask('Insurance tips')}
        ${ask('Financing with no credit')}
      </div>
    </div>`;

  const chargingMenu = `
    <div class="mega-inner">
      <div class="mega-grid cols-3">
        <a class="mega-item" href="/charging.html#home"><div class="thumb icon">${ICONS.home}</div><h4>Home Charging</h4><div class="sub">Overnight, lowest cost</div></a>
        <a class="mega-item" href="/charging.html#super"><div class="thumb icon">${ICONS.bolt}</div><h4>Supercharging</h4><div class="sub">Fast charging on the road</div></a>
        <a class="mega-item" href="/charging.html#calc"><div class="thumb icon">${ICONS.plug}</div><h4>Charging Calculator</h4><div class="sub">Your monthly charging cost</div></a>
      </div>
      <div class="mega-side">
        ${ask('Charging at home')}
        ${ask('No home charging')}
        ${ask('Road trips')}
        ${ask('Winter range')}
        ${ask('Charging vs gas')}
      </div>
    </div>`;

  const discoverMenu = `
    <div class="mega-inner" style="grid-template-columns:1fr">
      <div class="mega-cols">
        <div class="mega-side" style="border:0;padding:0"><h5>Fit Check</h5>
          <a href="#" data-ask="Start the Fit Check">Take the Fit Check</a>
          <a href="/#how">How the chatbot works</a>
          <a href="/#sources">Our checked sources</a></div>
        <div class="mega-side" style="border:0;padding:0"><h5>Learn</h5>
          ${ask('Learn the EV basics first')}${ask('Glossary')}${ask("Is an electric car worth it?")}${ask('Autopilot and FSD')}</div>
        <div class="mega-side" style="border:0;padding:0"><h5>Buying</h5>
          ${ask('How do I buy a Tesla?')}${ask('What will it cost each month?')}${ask('Tax credit')}${ask('Talk to a person')}</div>
      </div>
    </div>`;

  const header = `
    <header class="nav" id="nav">
      <div><a class="wordmark" href="/" aria-label="Fit Check home">${mark}FIT CHECK</a></div>
      <nav class="nav-links" aria-label="Main">
        <button class="nav-link" data-menu="vehicles" aria-expanded="false">Vehicles</button>
        <button class="nav-link" data-menu="charging" aria-expanded="false">Charging</button>
        <a class="nav-link" href="/compare.html">Compare</a>
        <a class="nav-link" href="/estimate.html">Estimate</a>
        <button class="nav-link" data-menu="discover" aria-expanded="false">Discover</button>
      </nav>
      <div class="nav-right">
        <button class="icon-btn" type="button" data-open-chat title="Ask Fit Check" aria-label="Ask Fit Check">${ICONS.help}</button>
        <span class="icon-btn" title="United States, English" aria-label="Region: United States">${ICONS.globe}</span>
        <button class="menu-pill" type="button" id="menuPill">Menu</button>
      </div>
    </header>
    <div class="mega-backdrop" id="megaBackdrop"></div>
    <div class="mega" id="mega-vehicles" role="region" aria-label="Vehicles">${vehiclesMenu}</div>
    <div class="mega" id="mega-charging" role="region" aria-label="Charging">${chargingMenu}</div>
    <div class="mega" id="mega-discover" role="region" aria-label="Discover">${discoverMenu}</div>
    <aside class="drawer" id="drawer" aria-label="Menu">
      <button class="icon-btn close" type="button" id="drawerClose" aria-label="Close menu">${ICONS.close}</button>
      ${order.map((k) => `<a href="/#${k}">${M[k].name}</a>`).join('')}
      <a href="/compare.html">Compare</a>
      <a href="/estimate.html">Monthly cost estimate</a>
      <a href="/charging.html">Charging</a>
      <button class="d-link" data-ask="Start the Fit Check">Take the Fit Check</button>
      <a href="/#sources">Sources</a>
    </aside>`;

  document.body.insertAdjacentHTML('afterbegin', header);

  // ----- mega menus
  const nav = document.getElementById('nav');
  const backdrop = document.getElementById('megaBackdrop');
  let openMenu = null; let closeTimer = null;
  function show(name) {
    clearTimeout(closeTimer);
    document.querySelectorAll('.mega').forEach((m) => m.classList.toggle('show', m.id === `mega-${name}`));
    document.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.menu === name)));
    backdrop.classList.add('show'); nav.classList.add('menu-open'); openMenu = name;
  }
  function hide() {
    document.querySelectorAll('.mega').forEach((m) => m.classList.remove('show'));
    document.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    backdrop.classList.remove('show'); nav.classList.remove('menu-open'); openMenu = null;
  }
  const hideSoon = () => { closeTimer = setTimeout(hide, 180); };
  document.querySelectorAll('[data-menu]').forEach((b) => {
    b.addEventListener('mouseenter', () => show(b.dataset.menu));
    b.addEventListener('click', () => (openMenu === b.dataset.menu ? hide() : show(b.dataset.menu)));
    b.addEventListener('mouseleave', hideSoon);
  });
  document.querySelectorAll('.mega').forEach((m) => {
    m.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    m.addEventListener('mouseleave', hideSoon);
  });
  document.querySelectorAll('.nav-link:not([data-menu])').forEach((a) => a.addEventListener('mouseenter', hide));
  backdrop.addEventListener('click', hide);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide(); closeDrawer(); } });

  // ----- mobile drawer
  const drawer = document.getElementById('drawer');
  const closeDrawer = () => { drawer.classList.remove('show'); backdrop.classList.remove('show'); };
  document.getElementById('menuPill').addEventListener('click', () => { drawer.classList.add('show'); backdrop.classList.add('show'); });
  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  // ----- "ask" links open the chat with that question
  document.addEventListener('click', (e) => {
    const askEl = e.target.closest('[data-ask]');
    const openEl = e.target.closest('[data-open-chat]');
    if (!askEl && !openEl) return;
    e.preventDefault(); hide(); closeDrawer();
    if (window.FitCheckChat) askEl ? FitCheckChat.ask(askEl.dataset.ask) : FitCheckChat.open();
  });

  // ----- nav colour follows the section underneath
  const themed = [...document.querySelectorAll('[data-nav]')];
  function updateNav() {
    const y = 28;
    const sec = themed.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    nav.classList.toggle('on-dark', !!sec && sec.dataset.nav === 'dark');
    nav.classList.toggle('solid', !sec && window.scrollY > 10);
  }
  if (document.body.dataset.solidNav !== undefined) nav.classList.add('solid');
  else { window.addEventListener('scroll', updateNav, { passive: true }); updateNav(); }

  // ----- footer with numbered sources
  const foot = document.getElementById('foot');
  if (foot) {
    foot.innerHTML = `
      <div class="footnotes" id="sources">
        <h3>Checked sources</h3>
        <p>Every price, range and cost figure on this site, and every answer the chatbot writes, comes from this list. Prices change often, so check tesla.com before you decide.</p>
        <ol>${FC.SOURCES.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.title}</a></li>`).join('')}</ol>
        <p>Fit Check is a student prototype for a Kelley School of Business class project. It is not affiliated with, endorsed by, or sponsored by Tesla, Inc. Model names are used only to describe the cars. Nothing on this site can be ordered or bought.</p>
      </div>
      <nav class="foot-links" aria-label="Footer">
        <span>Fit Check © 2026</span>
        <a href="/#how">How it works</a>
        <a href="/#sources">Sources</a>
        <a href="/compare.html">Compare</a>
        <a href="/estimate.html">Estimate</a>
        <a href="/charging.html">Charging</a>
        <a href="#" data-ask="Talk to a person">Contact</a>
      </nav>`;
  }
})();

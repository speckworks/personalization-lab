import {
  createClient,
  parseOverrides,
  trackVisit,
  resetVisitor,
  buildContext,
  matches,
  DEFAULT_SEGMENTS,
  dataLayerExposure,
  trackConversion,
  sampleSizePerVariant,
  SESSION_TIMEOUT_MS,
} from '../src/index.js';
import { experiments } from './experiments.js';
import { PRODUCTS } from './products.js';

const storage = safeStorage();
const dataLayer = (window.dataLayer = window.dataLayer || []);

// 1. Who is this visitor, right now?
const visitor = trackVisit(storage);
const context = buildContext(visitor, { url: location.href, userAgent: navigator.userAgent });
const segment = matches({ segment: 'returning' }, context, DEFAULT_SEGMENTS) ? 'returning' : 'new';

// 2. One client per page view. Exposure goes to the dataLayer the first time
//    a variant actually renders.
const client = createClient({
  experiments,
  unitId: visitor.id,
  context,
  storage,
  overrides: parseOverrides(location.search),
  onExposure: dataLayerExposure(dataLayer),
});

// 3. Render each experiment slot.
// Decide everything up front without logging; each slot logs its exposure at
// the moment the visitor can actually see it (the modal only after it opens).
const decisions = experiments.map((exp) => client.getVariant(exp.key, { trackExposure: false }));
const expose = (key) => {
  client.getVariant(key);
  renderEvents();
};
const decision = (key) => decisions.find((d) => d.key === key);
renderHero(decision('segment-promo').variant);
renderSignup(decision('signup-offer'));
renderProducts();
document.documentElement.classList.remove('pl-pending');

document.getElementById('cart-count').textContent = Number(storage.getItem('pl_cart') ?? 0);
renderNav();
renderShelf();
renderLab();

// ---------------------------------------------------------------------------

function renderHero(variant) {
  const hero = document.querySelector('[data-pl-slot="segment-promo"]');
  const recent = recentlyViewed()[0];
  let copy;
  if (variant === 'personalized' && segment === 'returning') {
    copy = {
      eyebrow: 'Welcome back',
      title: recent ? `Still thinking about the ${recent.name}?` : 'Pick up where you left off',
      body: 'Free delivery on orders over $750 this week, just for returning customers.',
      cta: recent ? 'View it again' : 'See what’s new',
    };
  } else if (variant === 'personalized') {
    copy = {
      eyebrow: 'New here?',
      title: 'Sink into the seventies.',
      body: 'Take 15% off your first order when you join the list.',
      cta: 'Shop bestsellers',
    };
  } else {
    copy = {
      eyebrow: 'Winter collection',
      title: 'Made for long conversations',
      body: 'Walnut, chrome and lacquer for the long winter.',
      cta: 'Shop the collection',
    };
  }
  hero.innerHTML = `
    <p class="eyebrow">${copy.eyebrow}</p>
    <h1>${escapeHtml(copy.title)}</h1>
    <p>${copy.body}</p>
    <a class="button primary" href="#products">${copy.cta}</a>`;
  hero.dataset.variant = variant;
  expose('segment-promo');
}

function renderSignup({ variant, reason }) {
  const slot = document.querySelector('[data-pl-slot="signup-offer"]');
  if (reason === 'not_targeted' || reason === 'not_allocated' || storage.getItem('pl_signed_up')) {
    slot.remove();
    return;
  }
  if (variant === 'inline') {
    slot.innerHTML = `
      <form class="signup inline">
        <div><strong>Get 15% off your first order.</strong> New arrivals and the occasional shag sale.</div>
        <input type="email" required placeholder="you@example.com" aria-label="Email" />
        <button class="primary">Sign up</button>
      </form>`;
    expose('signup-offer');
    slot.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      signedUp('inline');
      slot.innerHTML = `<p class="thanks">You’re on the list. Check your inbox for 15% off.</p>`;
    });
  } else {
    slot.remove();
    const modal = document.getElementById('signup-modal');
    setTimeout(() => {
      modal.showModal();
      expose('signup-offer');
    }, 4000);
    modal.addEventListener('close', () => {
      if (modal.returnValue === 'submit') signedUp('modal');
    });
  }
}

function signedUp(placement) {
  storage.setItem('pl_signed_up', '1');
  trackConversion(dataLayer, 'sign_up', { method: 'email', placement });
  renderEvents();
}

function renderProducts() {
  const list = document.getElementById('products');
  list.innerHTML = PRODUCTS.map(
    (p) => `
      <li class="card" data-id="${p.id}">
        <div class="art" style="--tone:${p.tone}">${p.art}<span class="price">$${p.price.toLocaleString('en-US')}</span></div>
        <h3>${p.name}</h3>
        <p class="blurb">${p.blurb}</p>
        <button class="add">Add to cart</button>
      </li>`,
  ).join('');
  list.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const product = PRODUCTS.find((p) => p.id === card.dataset.id);
    rememberViewed(product);
    if (e.target.matches('.add')) {
      const count = document.getElementById('cart-count');
      count.textContent = Number(count.textContent) + 1;
      storage.setItem('pl_cart', count.textContent);
      trackConversion(dataLayer, 'add_to_cart', { item_id: product.id, value: product.price, currency: 'USD' });
    } else {
      dataLayer.push({ event: 'view_item', item_id: product.id });
    }
    renderShelf();
    renderEvents();
  });
}

// Department dials filter the grid; tap the lit one again to see everything.
function renderNav() {
  const dials = [...document.querySelectorAll('.dial[data-cat]')];
  const apply = (cat) => {
    dials.forEach((d) => d.classList.toggle('on', d.dataset.cat === cat));
    document.querySelectorAll('#products .card').forEach((card) => {
      const p = PRODUCTS.find((x) => x.id === card.dataset.id);
      card.hidden = Boolean(cat) && !p.cats.includes(cat);
    });
    document.getElementById('products-title').textContent = cat ? dials.find((d) => d.dataset.cat === cat).textContent : 'Bestsellers';
  };
  dials.forEach((d) =>
    d.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = d.classList.contains('on') ? null : d.dataset.cat;
      apply(cat);
      dataLayer.push({ event: 'select_content', content_type: 'department', item_id: cat ?? 'all' });
      renderEvents();
      document.getElementById('products-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }),
  );
}

// Remembered between visits, for everyone: not an experiment, just personalization.
function renderShelf() {
  const seen = recentlyViewed().map((r) => PRODUCTS.find((p) => p.id === r.id)).filter(Boolean).slice(0, 3);
  const shelf = document.getElementById('shelf');
  shelf.hidden = seen.length === 0;
  document.getElementById('recent').innerHTML = seen
    .map((p) => `<li class="card" data-id="${p.id}"><div class="art" style="--tone:${p.tone}">${p.art}<span class="price">$${p.price.toLocaleString('en-US')}</span></div><h3>${p.name}</h3></li>`)
    .join('');
}

// --- Lab panel -------------------------------------------------------------

function renderLab() {
  document.getElementById('visitor').innerHTML = `
    <dt>ID</dt><dd><code>${visitor.id.slice(0, 13)}…</code></dd>
    <dt>Visit</dt><dd>#${visitor.visitCount}</dd>
    <dt>Segment</dt><dd><span class="pill ${segment}">${segment}</span></dd>`;

  const promo = decision('segment-promo');
  const why =
    promo.variant === 'control'
      ? 'You are in the control group for the hero, so it stays generic. Preview “personalized” below to compare.'
      : segment === 'new'
        ? 'A reload is still the same visit. Use “Simulate return visit” to become a returning visitor.'
        : 'You are a returning visitor in the personalized group, so the hero follows your last view.';
  document.getElementById('visitor').insertAdjacentHTML('afterend', `<p class="hint why">${why}</p>`);

  document.querySelector('#assignments tbody').innerHTML = decisions
    .map((a) => `<tr><td>${a.key}</td><td><strong>${a.variant}</strong></td><td>${a.reason.replace('_', ' ')}</td></tr>`)
    .join('');

  document.getElementById('force-links').innerHTML =
    experiments
      .map((exp) =>
        exp.variants.map((v) => `<a href="?pl_force=${exp.key}:${v.key}">${exp.key}: ${v.key}</a>`).join(''),
      )
      .join('') + (location.search.includes('pl_force') ? `<a href="./" class="clear">Clear preview</a>` : '');

  document.getElementById('return-visit').onclick = () => {
    const v = JSON.parse(storage.getItem('pl_visitor'));
    v.lastSeen -= SESSION_TIMEOUT_MS + 60_000;
    storage.setItem('pl_visitor', JSON.stringify(v));
    location.reload();
  };
  document.getElementById('reset').onclick = () => {
    resetVisitor(storage);
    ['pl_assignments', 'pl_recent', 'pl_signed_up', 'pl_cart'].forEach((k) => storage.removeItem(k));
    location.href = './';
  };

  const toggle = document.querySelector('.lab-toggle');
  toggle.onclick = () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    document.getElementById('lab').classList.toggle('collapsed', open);
  };

  // On small screens the panel starts closed so it doesn't cover the storefront.
  if (window.innerWidth < 900) {
    toggle.setAttribute('aria-expanded', 'false');
    document.getElementById('lab').classList.add('collapsed');
  }

  const calc = document.getElementById('calc');
  calc.addEventListener('input', renderCalc);
  renderCalc();
  renderEvents();
}

function renderEvents() {
  document.getElementById('events').innerHTML = dataLayer
    .filter((e) => e.event && !String(e.event).startsWith('gtm.'))
    .slice(-8)
    .map((e) => {
      const { event, ...rest } = e;
      return `<li><strong>${event}</strong> <code>${escapeHtml(JSON.stringify(rest))}</code></li>`;
    })
    .join('');
}

function renderCalc() {
  const f = new FormData(document.getElementById('calc'));
  const out = document.getElementById('calc-out');
  try {
    const n = sampleSizePerVariant({ baseline: Number(f.get('baseline')) / 100, mde: Number(f.get('mde')) / 100 });
    const days = Math.ceil((n * 2) / Number(f.get('daily')));
    out.innerHTML = `<strong>${n.toLocaleString()}</strong> visitors per variant · about <strong>${days} day${days === 1 ? '' : 's'}</strong> for an A/B test (round up to full weeks).`;
  } catch {
    out.textContent = 'Enter a baseline and lift that give a target rate under 100%.';
  }
}

// --- helpers ---------------------------------------------------------------

function recentlyViewed() {
  try {
    return JSON.parse(storage.getItem('pl_recent') ?? '[]');
  } catch {
    return [];
  }
}

function rememberViewed(product) {
  const slim = { id: product.id, name: product.name, price: product.price };
  const list = [slim, ...recentlyViewed().filter((p) => p.id !== product.id)].slice(0, 5);
  storage.setItem('pl_recent', JSON.stringify(list));
}

function safeStorage() {
  try {
    localStorage.setItem('pl_probe', '1');
    localStorage.removeItem('pl_probe');
    return localStorage;
  } catch {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

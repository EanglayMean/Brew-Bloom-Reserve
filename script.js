const filterButtons = document.querySelectorAll('.filter-btn');
const cards = Array.from(document.querySelectorAll('.card'));
const productImages = document.querySelectorAll('.product-image');
const scrollBar = document.getElementById('scrollBar');
const backToTop = document.getElementById('backToTop');
const copyTelegram = document.getElementById('copyTelegram');
const copyStatus = document.getElementById('copyStatus');
const menuSearch = document.getElementById('menuSearch');
const priceSort = document.getElementById('priceSort');
const productGrid = document.querySelector('.product-grid');
const emptyMenuState = document.getElementById('emptyMenuState');
const cartItemsCount = document.getElementById('cartItemsCount');
const cartTotalPrice = document.getElementById('cartTotalPrice');
const cartPreview = document.getElementById('cartPreview');
const sendCartTelegram = document.getElementById('sendCartTelegram');
const clearCart = document.getElementById('clearCart');
const toast = document.getElementById('toast');
const telegramUsername = 'Eanglay_Mean';
const cartStorageKey = 'brew_bloom_cart_v1';
let activeFilter = 'all';
const cart = new Map();
let toastTimer;

const getCardPrice = (card) => Number.parseFloat(card.dataset.price || '0');
const getCardName = (card) => (card.dataset.name || '').toLowerCase();
const normalizeQty = (value) => Math.min(99, Math.max(1, Number.parseInt(value || '1', 10) || 1));

const applyMenuTools = () => {
  const query = (menuSearch?.value || '').trim().toLowerCase();
  const sortValue = priceSort?.value || 'featured';

  const matched = cards.filter((card) => {
    const categoryMatch = activeFilter === 'all' || card.dataset.category === activeFilter;
    const textMatch =
      getCardName(card).includes(query) ||
      card.textContent.toLowerCase().includes(query);
    return categoryMatch && textMatch;
  });

  const sorted = [...matched];
  if (sortValue === 'price-asc') {
    sorted.sort((a, b) => getCardPrice(a) - getCardPrice(b));
  } else if (sortValue === 'price-desc') {
    sorted.sort((a, b) => getCardPrice(b) - getCardPrice(a));
  } else if (sortValue === 'name-asc') {
    sorted.sort((a, b) => getCardName(a).localeCompare(getCardName(b)));
  }

  cards.forEach((card) => {
    card.style.display = 'none';
  });

  sorted.forEach((card) => {
    card.style.display = 'block';
    productGrid?.appendChild(card);
    card.classList.remove('filter-pop');
    void card.offsetWidth;
    card.classList.add('filter-pop');
  });

  if (emptyMenuState) {
    emptyMenuState.hidden = sorted.length > 0;
  }
};

const renderCartSummary = () => {
  const entries = Array.from(cart.entries());
  const totalItems = entries.reduce((sum, [, item]) => sum + item.qty, 0);
  const totalPrice = entries.reduce((sum, [, item]) => sum + item.qty * item.price, 0);

  if (cartItemsCount) cartItemsCount.textContent = String(totalItems);
  if (cartTotalPrice) cartTotalPrice.textContent = `$${totalPrice.toFixed(2)}`;

  if (cartPreview) {
    cartPreview.textContent =
      entries.length === 0
        ? 'No items in cart yet.'
        : entries
            .map(([name, item]) => `${name} x${item.qty}`)
            .join(' • ');
  }

  if (sendCartTelegram) {
    sendCartTelegram.disabled = entries.length === 0;
  }
};

const persistCart = () => {
  try {
    const serializable = Array.from(cart.entries());
    localStorage.setItem(cartStorageKey, JSON.stringify(serializable));
  } catch {
    // Ignore storage errors (private mode/quota)
  }
};

const restoreCart = () => {
  try {
    const raw = localStorage.getItem(cartStorageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    parsed.forEach(([name, item]) => {
      if (
        typeof name === 'string' &&
        item &&
        Number.isFinite(item.qty) &&
        Number.isFinite(item.price) &&
        item.qty > 0
      ) {
        cart.set(name, { qty: item.qty, price: item.price });
      }
    });
  } catch {
    // Ignore malformed storage data
  }
};

const showToast = (message) => {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
  }, 1500);
};

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    filterButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');
    activeFilter = button.dataset.filter || 'all';
    applyMenuTools();
  });
});

if (menuSearch) {
  menuSearch.addEventListener('input', applyMenuTools);
}

if (priceSort) {
  priceSort.addEventListener('change', applyMenuTools);
}

const fallbackImage =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='#ffe4bf'/>
          <stop offset='100%' stop-color='#ffc78d'/>
        </linearGradient>
      </defs>
      <rect width='800' height='500' fill='url(#g)'/>
      <text x='50%' y='45%' dominant-baseline='middle' text-anchor='middle'
        font-family='Arial, sans-serif' font-size='48' fill='#5f3a1d'>Brew Bloom</text>
      <text x='50%' y='58%' dominant-baseline='middle' text-anchor='middle'
        font-family='Arial, sans-serif' font-size='26' fill='#784d2a'>Fresh Coffee & Bakery</text>
    </svg>`
  );

productImages.forEach((img) => {
  img.addEventListener('error', () => {
    img.src = fallbackImage;
    img.classList.add('is-fallback');
  });
});

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const qtyBtn = target.closest('.qty-btn');
  if (qtyBtn) {
    const card = qtyBtn.closest('.card');
    const qtyInput = card?.querySelector('.qty-input');
    if (!qtyInput) return;
    const current = normalizeQty(qtyInput.value);
    const nextValue =
      qtyBtn.dataset.action === 'inc'
        ? normalizeQty(current + 1)
        : normalizeQty(current - 1);
    qtyInput.value = String(nextValue);
    return;
  }

  const orderBtn = target.closest('.order-item-btn');
  if (orderBtn) {
    const card = orderBtn.closest('.card');
    const qtyInput = card?.querySelector('.qty-input');
    const name = card?.dataset.name || 'Product';
    const price = Number.parseFloat(card?.dataset.price || '0');
    const qty = normalizeQty(qtyInput?.value || '1');
    if (qtyInput) qtyInput.value = String(qty);
    const existing = cart.get(name);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.set(name, { qty, price });
    }
    renderCartSummary();
    persistCart();
    showToast('Added to cart');
  }
});

document.addEventListener('input', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (!target.classList.contains('qty-input')) return;
  const normalized = normalizeQty(target.value);
  target.value = String(normalized);
});

const revealTargets = document.querySelectorAll(
  '.section-head, .footer, .promo-band, .place-section, .place-card, .love-card, .review-card, .cta-banner, .order-section, .cart-panel'
);
revealTargets.forEach((el) => el.classList.add('reveal-on-scroll'));

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((el) => revealObserver.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add('visible'));
}

let scrollTicking = false;
const onScroll = () => {
  const top = window.scrollY;
  const height = document.documentElement.scrollHeight - window.innerHeight;
  const percent = height > 0 ? (top / height) * 100 : 0;
  if (scrollBar) scrollBar.style.width = `${percent}%`;
  if (backToTop) backToTop.classList.toggle('visible', top > 280);
  scrollTicking = false;
};

window.addEventListener('scroll', () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(onScroll);
}, { passive: true });

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

if (copyTelegram) {
  copyTelegram.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('@Eanglay_Mean');
      if (copyStatus) copyStatus.textContent = 'Copied: @Eanglay_Mean';
    } catch {
      if (copyStatus) copyStatus.textContent = 'Please copy manually: @Eanglay_Mean';
    }
  });
}

if (clearCart) {
  clearCart.addEventListener('click', () => {
    cart.clear();
    renderCartSummary();
    persistCart();
    showToast('Cart cleared');
  });
}

if (sendCartTelegram) {
  sendCartTelegram.addEventListener('click', () => {
    const entries = Array.from(cart.entries());
    if (entries.length === 0) return;
    const totalPrice = entries.reduce((sum, [, item]) => sum + item.qty * item.price, 0);
    const lines = entries.map(([name, item]) => {
      const subTotal = (item.qty * item.price).toFixed(2);
      return `- ${name} x${item.qty} ($${item.price.toFixed(2)} each) = $${subTotal}`;
    });
    const message = [
      'Hello Brew Bloom, I want to order:',
      ...lines,
      `Total: $${totalPrice.toFixed(2)}`,
      'Please confirm pickup time. Thank you.',
    ].join('\n');
    const telegramUrl = `https://t.me/${telegramUsername}?text=${encodeURIComponent(message)}`;
    window.open(telegramUrl, '_blank', 'noopener,noreferrer');
    showToast('Opening Telegram order');
  });
}

restoreCart();
applyMenuTools();
renderCartSummary();
onScroll();

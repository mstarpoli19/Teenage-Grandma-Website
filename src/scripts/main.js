import { storeConfig } from "../data/store-config.js";

const STORAGE_KEYS = {
  cart: "tg_cart_v1",
  orders: "tg_orders_v1"
};

const PLACEHOLDER_IMAGE = "/public/placeholders/product-placeholder.svg";
const VINTAGE_TAGLINE_CLASS = "vintage-tagline";

const state = {
  products: [],
  cart: [],
  autoAssets: {
    heroImage: "",
    backgroundImage: ""
  },
  shopFilters: {
    q: "",
    category: "all",
    size: "all",
    color: "all",
    maxPrice: "",
    sort: "newest"
  }
};

function heroImageUrl() {
  return state.autoAssets.heroImage || storeConfig.hero.image;
}

function applyThemeBackground() {
  const image = state.autoAssets.backgroundImage || "";
  if (image) {
    document.body.style.setProperty("--theme-bg-image", `url("${image}")`);
    return;
  }
  document.body.style.setProperty("--theme-bg-image", "none");
}

function formatPrice(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(amount);
}

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function clampQty(value) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return 1;
  return Math.min(10, Math.max(1, parsed));
}

function getActiveProducts() {
  return state.products.filter((product) => product.status === "active");
}

function findProductBySlug(slug) {
  return getActiveProducts().find((product) => product.slug === slug);
}

function productImage(product, index = 0) {
  if (!product || !Array.isArray(product.images) || product.images.length === 0) {
    return PLACEHOLDER_IMAGE;
  }

  return product.images[index] || product.images[0] || PLACEHOLDER_IMAGE;
}

function cartCount() {
  return state.cart.reduce((total, item) => total + item.qty, 0);
}

function cartSubtotal() {
  return state.cart.reduce((total, item) => total + item.price * item.qty, 0);
}

function saveCart() {
  writeStorage(STORAGE_KEYS.cart, state.cart);
  updateCartBadge();
  renderMiniCart();
}

function updateCartBadge() {
  const badge = document.getElementById("cartCount");
  if (badge) badge.textContent = String(cartCount());
}

function syncCartProducts() {
  state.cart = state.cart
    .map((item) => {
      const live = findProductBySlug(item.slug);
      if (!live) return null;
      return {
        ...item,
        name: live.name,
        price: live.price,
        currency: live.currency,
        image: productImage(live)
      };
    })
    .filter(Boolean);
}

function addToCart(product, size, color, qty) {
  const sizeValue = size || "";
  const colorValue = color || "";

  if (Array.isArray(product.sizes) && product.sizes.length > 0 && !sizeValue) {
    return { ok: false, message: "Pick a size before adding to cart." };
  }

  if (Array.isArray(product.colors) && product.colors.length > 0 && !colorValue) {
    return { ok: false, message: "Pick a color before adding to cart." };
  }

  const quantity = clampQty(qty);
  const key = [product.slug, sizeValue, colorValue].join("::");
  const existing = state.cart.find((item) => item.key === key);

  if (existing) {
    existing.qty = clampQty(existing.qty + quantity);
  } else {
    state.cart.push({
      key,
      slug: product.slug,
      name: product.name,
      size: sizeValue,
      color: colorValue,
      qty: quantity,
      price: product.price,
      currency: product.currency,
      image: productImage(product)
    });
  }

  saveCart();
  openMiniCart();
  return { ok: true, message: "Added to cart." };
}

function removeFromCart(key) {
  state.cart = state.cart.filter((item) => item.key !== key);
  saveCart();
}

function updateCartQty(key, qty) {
  const item = state.cart.find((line) => line.key === key);
  if (!item) return;
  item.qty = clampQty(qty);
  saveCart();
}

function clearCart() {
  state.cart = [];
  saveCart();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function navLink(path, label) {
  const active = location.pathname === path ? " aria-current=\"page\"" : "";
  return `<a href="${path}" class="${VINTAGE_TAGLINE_CLASS}" data-link${active}>${label}</a>`;
}

function headerTemplate() {
  return `
    <header class="site-header">
      <div class="container nav-row">
        <div class="header-actions">
          <button class="menu-toggle" id="navMenuToggle" aria-expanded="false" aria-controls="navLinks">
            <span class="menu-icon" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </span>
            <span class="sr-only">Menu</span>
          </button>

          <nav class="nav-links" id="navLinks" aria-label="Primary navigation">
            ${navLink("/grandma", "Grandma")}
            ${navLink("/grandpa", "Grandpa")}
            ${navLink("/about", "About")}
            ${navLink("/contact", "Contact")}
            ${navLink("/shipping-returns", "Shipping & Returns")}
          </nav>
        </div>

        <a href="/" class="brand" data-link>${storeConfig.brandName}</a>

        <div class="header-right">
          <button
            class="cart-button cart-icon-button"
            id="openCart"
            aria-label="Open cart"
            aria-haspopup="dialog"
            aria-controls="miniCart"
          >
            <svg class="cart-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M3 5h2l2.1 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H7.2"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle cx="10" cy="19" r="1.6" fill="currentColor" />
              <circle cx="17" cy="19" r="1.6" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  `;
}

function footerTemplate() {
  return `
    <footer class="site-footer">
      <div class="container footer-grid">
        <p>${storeConfig.footerText}</p>
        <div class="footer-links">
          <a href="/shipping-returns" data-link>Shipping & Returns</a>
          <a href="/policies/privacy" data-link>Privacy</a>
          <a href="/policies/terms" data-link>Terms</a>
        </div>
      </div>
    </footer>
  `;
}

function productCardTemplate(product) {
  return `
    <article class="card product-card">
      <a href="/product/${product.slug}" data-link>
        <img src="${productImage(product)}" alt="${escapeHtml(product.name)}" loading="lazy" />
      </a>
      <div class="card-body">
        <p class="chip">${escapeHtml(product.category)}</p>
        <h3><a href="/product/${product.slug}" data-link>${escapeHtml(product.name)}</a></h3>
        <p class="price">${formatPrice(product.price, product.currency)}</p>
      </div>
    </article>
  `;
}

function homePage() {
  const featured = getActiveProducts().filter((product) => product.featured).slice(0, 4);

  return `
    <section class="hero section">
      <div class="container character-hero">
        <div class="character-hero-head">
          <h1 class="hero-announcement script-cursive">${escapeHtml(storeConfig.hero.title)}</h1>
        </div>

        <div class="character-grid">
          <a class="character-tile character-grandma" href="/grandma" data-link aria-label="Open grandma page">
            <img src="/public/brand/portraits/woman.png" alt="Grandma illustration" />
            <span class="heart-label">Grandma</span>
          </a>

          <a class="character-tile character-grandpa" href="/grandpa" data-link aria-label="Open grandpa page">
            <img src="/public/brand/portraits/man.png" alt="Grandpa illustration" />
            <span class="heart-label">Grandpa</span>
          </a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <h2>Featured Picks</h2>
          <p class="${VINTAGE_TAGLINE_CLASS}">${escapeHtml(storeConfig.microcopy[1])}</p>
        </div>
        <div class="product-grid">${featured.map(productCardTemplate).join("")}</div>
      </div>
    </section>

    <section class="section">
      <div class="container story-grid">
        <div>
          <h2>Built for easy, repeat outfits.</h2>
          <p>${escapeHtml(storeConfig.about.intro)}</p>
          <p>${escapeHtml(storeConfig.about.founder)}</p>
          <a href="/about" class="btn btn-secondary" data-link>Read Our Story</a>
        </div>
        <div class="founder-wrap">
          <p class="founder-label script-cursive">Founder</p>
          <img class="founder-photo" src="/public/about/founder-photo.jpg" alt="Founder photo" />
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container newsletter">
        <h2 class="script-cursive">Join The Newsletter</h2>
        <p class="script-cursive subtitle-small">${escapeHtml(storeConfig.microcopy[2])}</p>
        <form id="newsletterForm" class="inline-form">
          <input type="email" name="email" placeholder="Email address" required />
          <button type="submit">Notify Me</button>
        </form>
        <p class="form-message" id="newsletterMessage" role="status"></p>
      </div>
    </section>
  `;
}

function uniqueValues(items, key) {
  return [...new Set(items.flatMap((item) => item[key] || []))].sort((a, b) => a.localeCompare(b));
}

function filteredProducts() {
  let list = [...getActiveProducts()];
  const { q, category, size, color, maxPrice, sort } = state.shopFilters;

  if (q) {
    const query = q.toLowerCase();
    list = list.filter((product) => {
      return (
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }

  if (category !== "all") {
    list = list.filter((product) => product.category === category);
  }

  if (size !== "all") {
    list = list.filter((product) => product.sizes.includes(size));
  }

  if (color !== "all") {
    list = list.filter((product) => product.colors.includes(color));
  }

  if (maxPrice) {
    const ceiling = Number(maxPrice);
    if (Number.isFinite(ceiling)) {
      list = list.filter((product) => product.price <= ceiling);
    }
  }

  if (sort === "price-low") {
    list.sort((a, b) => a.price - b.price);
  }

  if (sort === "price-high") {
    list.sort((a, b) => b.price - a.price);
  }

  if (sort === "newest") {
    list = list.reverse();
  }

  return list;
}

function shopPage() {
  const products = getActiveProducts();
  const categories = [...new Set(products.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b)
  );
  const sizes = uniqueValues(products, "sizes");
  const colors = uniqueValues(products, "colors");
  const filtered = filteredProducts();

  return `
    <section class="section">
      <div class="container">
        <div class="section-head">
          <h1>Shop</h1>
        </div>

        <form id="shopFilters" class="filters-grid" aria-label="Product filters">
          <input type="search" name="q" placeholder="Search" value="${escapeHtml(state.shopFilters.q)}" />

          <select name="category">
            <option value="all">All categories</option>
            ${categories
              .map(
                (value) =>
                  `<option value="${value}" ${
                    state.shopFilters.category === value ? "selected" : ""
                  }>${value}</option>`
              )
              .join("")}
          </select>

          <select name="size">
            <option value="all">All sizes</option>
            ${sizes
              .map(
                (value) =>
                  `<option value="${value}" ${state.shopFilters.size === value ? "selected" : ""}>${
                    value
                  }</option>`
              )
              .join("")}
          </select>

          <select name="color">
            <option value="all">All colors</option>
            ${colors
              .map(
                (value) =>
                  `<option value="${value}" ${state.shopFilters.color === value ? "selected" : ""}>${
                    value
                  }</option>`
              )
              .join("")}
          </select>

          <input
            type="number"
            min="0"
            step="1"
            name="maxPrice"
            placeholder="Max price"
            value="${escapeHtml(state.shopFilters.maxPrice)}"
          />

          <select name="sort">
            <option value="newest" ${state.shopFilters.sort === "newest" ? "selected" : ""}>Newest</option>
            <option value="price-low" ${
              state.shopFilters.sort === "price-low" ? "selected" : ""
            }>Price: Low to High</option>
            <option value="price-high" ${
              state.shopFilters.sort === "price-high" ? "selected" : ""
            }>Price: High to Low</option>
          </select>
        </form>

        <p class="results-count">${filtered.length} item${filtered.length === 1 ? "" : "s"}</p>

        <div class="product-grid">
          ${filtered.length > 0 ? filtered.map(productCardTemplate).join("") : "<p>No products match those filters.</p>"}
        </div>
      </div>
    </section>
  `;
}

function productPage(slug) {
  const product = findProductBySlug(slug);

  if (!product) {
    return notFoundPage();
  }

  const related = getActiveProducts()
    .filter((item) => item.slug !== product.slug && item.category === product.category)
    .slice(0, 3);

  const images = product.images.length > 0 ? product.images : [PLACEHOLDER_IMAGE];

  return `
    <section class="section">
      <div class="container product-layout">
        <div>
          <img id="mainProductImage" class="main-product-image" src="${images[0]}" alt="${escapeHtml(product.name)}" />
          <div class="thumb-row">
            ${images
              .map(
                (img, index) =>
                  `<button class="thumb ${index === 0 ? "active" : ""}" type="button" data-thumb="${img}" aria-label="View image ${
                    index + 1
                  }">
                    <img src="${img}" alt="${escapeHtml(product.name)} thumbnail" />
                  </button>`
              )
              .join("")}
          </div>
        </div>

        <div>
          <p class="chip">${escapeHtml(product.category)}</p>
          <h1>${escapeHtml(product.name)}</h1>
          <p class="price">${formatPrice(product.price, product.currency)}</p>
          <p>${escapeHtml(product.description)}</p>

          <form id="addToCartForm" class="add-cart-form" data-product-slug="${product.slug}">
            <label>
              Size
              <select name="size" required>
                <option value="">Select size</option>
                ${product.sizes.map((size) => `<option value="${size}">${size}</option>`).join("")}
              </select>
            </label>

            <fieldset>
              <legend>Color</legend>
              <div class="color-row">
                ${product.colors
                  .map(
                    (color, index) => `
                    <label class="color-option">
                      <input type="radio" name="color" value="${color}" ${index === 0 ? "checked" : ""} />
                      <span>${color}</span>
                    </label>
                  `
                  )
                  .join("")}
              </div>
            </fieldset>

            <label>
              Quantity
              <input type="number" name="qty" min="1" max="10" value="1" required />
            </label>

            <button type="submit" class="btn btn-primary">Add to Cart</button>
            <p id="addToCartMessage" class="form-message" role="status"></p>
          </form>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <h2>You may also like</h2>
        </div>
        <div class="product-grid">
          ${related.length > 0 ? related.map(productCardTemplate).join("") : "<p>More picks coming soon.</p>"}
        </div>
      </div>
    </section>
  `;
}

function cartPage() {
  const items = state.cart;

  if (items.length === 0) {
    return `
      <section class="section">
        <div class="container empty-state">
          <h1>Your cart is empty</h1>
          <p>Start with a piece you will reach for all week.</p>
          <a href="/shop" class="btn btn-primary" data-link>Browse Shop</a>
        </div>
      </section>
    `;
  }

  return `
    <section class="section">
      <div class="container">
        <h1>Cart</h1>
        <div class="cart-list">
          ${items
            .map(
              (item) => `
              <article class="cart-item" data-cart-key="${item.key}">
                <img src="${item.image}" alt="${escapeHtml(item.name)}" />
                <div>
                  <h3>${escapeHtml(item.name)}</h3>
                  <p>${escapeHtml(item.size)} / ${escapeHtml(item.color)}</p>
                  <p>${formatPrice(item.price, item.currency)}</p>
                </div>
                <label>
                  Qty
                  <input type="number" min="1" max="10" value="${item.qty}" data-qty-input="${item.key}" />
                </label>
                <button type="button" class="btn btn-secondary" data-remove-item="${item.key}">Remove</button>
              </article>
            `
            )
            .join("")}
        </div>

        <div class="cart-summary">
          <p>Subtotal: <strong>${formatPrice(cartSubtotal())}</strong></p>
          <a href="/checkout" class="btn btn-primary" data-link>Checkout</a>
        </div>
      </div>
    </section>
  `;
}

function checkoutPage() {
  if (state.cart.length === 0) {
    return `
      <section class="section">
        <div class="container empty-state">
          <h1>Checkout</h1>
          <p>Your cart is empty. Add something cozy first.</p>
          <a href="/shop" class="btn btn-primary" data-link>Go to Shop</a>
        </div>
      </section>
    `;
  }

  return `
    <section class="section">
      <div class="container checkout-grid">
        <div>
          <h1>Checkout</h1>
          <p>Mock checkout for now. Stripe-ready structure can slot in later.</p>

          <form id="checkoutForm" class="stack-form">
            <label>Email<input name="email" type="email" required /></label>
            <label>Full name<input name="name" required /></label>
            <label>Address<input name="address" required /></label>
            <label>City<input name="city" required /></label>
            <label>State<input name="state" required /></label>
            <label>ZIP<input name="zip" required /></label>
            <button type="submit" class="btn btn-primary">Place Order</button>
            <p id="checkoutMessage" class="form-message" role="status"></p>
          </form>
        </div>

        <aside class="order-summary">
          <h2>Order Summary</h2>
          ${state.cart
            .map(
              (item) => `
              <p>${item.qty} x ${escapeHtml(item.name)} <span>${formatPrice(item.price * item.qty)}</span></p>
            `
            )
            .join("")}
          <p class="summary-total">Subtotal <strong>${formatPrice(cartSubtotal())}</strong></p>
        </aside>
      </div>
    </section>
  `;
}

function checkoutConfirmPage() {
  const orders = readStorage(STORAGE_KEYS.orders, []);
  const latest = orders[orders.length - 1];

  if (!latest) {
    return `
      <section class="section">
        <div class="container empty-state">
          <h1>No recent order found.</h1>
          <a href="/shop" class="btn btn-primary" data-link>Shop</a>
        </div>
      </section>
    `;
  }

  return `
    <section class="section">
      <div class="container">
        <h1>Order Confirmed</h1>
        <p>Thank you, ${escapeHtml(latest.customer.name)}. Your order <strong>#${escapeHtml(
    latest.id
  )}</strong> is confirmed.</p>
        <p>Confirmation sent to ${escapeHtml(latest.customer.email)}.</p>
        <p>Total: <strong>${formatPrice(latest.subtotal)}</strong></p>
        <a href="/shop" class="btn btn-primary" data-link>Keep Shopping</a>
      </div>
    </section>
  `;
}

function aboutPage() {
  return `
    <section class="section">
      <div class="container story-grid">
        <div>
          <h1>About Teenage Grandma</h1>
          <p>${escapeHtml(storeConfig.about.intro)}</p>
          <p>${escapeHtml(storeConfig.about.founder)}</p>
        </div>
        <div class="founder-wrap">
          <p class="founder-label script-cursive">Founder</p>
          <img class="founder-photo" src="/public/about/founder-photo.jpg" alt="Founder photo" />
        </div>
      </div>
    </section>
  `;
}

function shippingReturnsPage() {
  return `
    <section class="section">
      <div class="container prose">
        <h1>Shipping & Returns</h1>
        <p>Orders ship in 2-4 business days from our studio.</p>
        <p>Returns accepted within 21 days on unworn items with tags attached.</p>
        <p>Email hello@teenagegrandma.shop for support.</p>
      </div>
    </section>
  `;
}

function contactPage() {
  return `
    <section class="section">
      <div class="container prose">
        <h1>Contact</h1>
        <p>Questions, fit checks, wholesale, or collabs.</p>
        <form id="contactForm" class="stack-form">
          <label>Name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Message<textarea name="message" rows="5" required></textarea></label>
          <button type="submit" class="btn btn-primary">Send Message</button>
          <p id="contactMessage" class="form-message" role="status"></p>
        </form>
      </div>
    </section>
  `;
}

function grandmaPage() {
  const products = getActiveProducts().filter((product) => {
    return (
      product.tags.includes("cozy") ||
      product.tags.includes("knit") ||
      product.tags.includes("romantic") ||
      product.tags.includes("gift")
    );
  });

  return `
    <section class="section">
      <div class="container">
        <div class="section-head">
          <h1>Grandma Shop</h1>
          <p class="${VINTAGE_TAGLINE_CLASS}">Soft layers, sweet details, vintage charm.</p>
        </div>
        <div class="product-grid">
          ${products.length > 0 ? products.map(productCardTemplate).join("") : "<p>New pieces coming soon.</p>"}
        </div>
      </div>
    </section>
  `;
}

function grandpaPage() {
  const products = getActiveProducts().filter((product) => {
    return (
      product.tags.includes("denim") ||
      product.tags.includes("basic") ||
      product.tags.includes("everyday") ||
      product.category === "Outerwear"
    );
  });

  return `
    <section class="section">
      <div class="container">
        <div class="section-head">
          <h1>Grandpa Shop</h1>
          <p class="${VINTAGE_TAGLINE_CLASS}">Classic cuts, sturdy staples, easy fits.</p>
        </div>
        <div class="product-grid">
          ${products.length > 0 ? products.map(productCardTemplate).join("") : "<p>New pieces coming soon.</p>"}
        </div>
      </div>
    </section>
  `;
}

function privacyPage() {
  return `
    <section class="section">
      <div class="container prose">
        <h1>Privacy Policy</h1>
        <p>We only collect the data needed to process and ship your orders.</p>
        <p>Mock checkout data is stored in your browser localStorage for demo purposes.</p>
      </div>
    </section>
  `;
}

function termsPage() {
  return `
    <section class="section">
      <div class="container prose">
        <h1>Terms</h1>
        <p>All content is for demonstration while the store is in development.</p>
        <p>Product details and pricing may change per drop.</p>
      </div>
    </section>
  `;
}

function notFoundPage() {
  return `
    <section class="section">
      <div class="container empty-state">
        <h1>404</h1>
        <p>That page could not be found.</p>
        <a href="/" class="btn btn-primary" data-link>Back Home</a>
      </div>
    </section>
  `;
}

function miniCartTemplate() {
  return `
    <aside id="miniCart" class="mini-cart" aria-hidden="true">
      <div class="mini-cart-panel" role="dialog" aria-label="Mini cart">
        <div class="mini-cart-head">
          <h2>Cart</h2>
          <button type="button" id="closeMiniCart" class="btn btn-secondary">Close</button>
        </div>

        <div id="miniCartBody"></div>
      </div>
    </aside>
  `;
}

function renderMiniCart() {
  const body = document.getElementById("miniCartBody");
  if (!body) return;

  if (state.cart.length === 0) {
    body.innerHTML = '<p class="empty-copy">Your cart is empty.</p>';
    return;
  }

  body.innerHTML = `
    ${state.cart
      .map(
        (item) => `
      <article class="mini-item">
        <img src="${item.image}" alt="${escapeHtml(item.name)}" />
        <div>
          <p>${escapeHtml(item.name)}</p>
          <small>${item.qty} x ${formatPrice(item.price, item.currency)}</small>
        </div>
      </article>
    `
      )
      .join("")}

    <p class="summary-total">Subtotal <strong>${formatPrice(cartSubtotal())}</strong></p>
    <div class="mini-actions">
      <a href="/cart" class="btn btn-secondary" data-link>View Cart</a>
      <a href="/checkout" class="btn btn-primary" data-link>Checkout</a>
    </div>
  `;
}

function openMiniCart() {
  const mini = document.getElementById("miniCart");
  if (!mini) return;
  mini.classList.add("open");
  mini.setAttribute("aria-hidden", "false");
}

function closeMiniCart() {
  const mini = document.getElementById("miniCart");
  if (!mini) return;
  mini.classList.remove("open");
  mini.setAttribute("aria-hidden", "true");
}

function initGlobalEvents() {
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-link]");
    if (link) {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("http")) return;
      event.preventDefault();
      navigate(href);
      closeMiniCart();
      return;
    }

    if (event.target.closest("#openCart")) {
      openMiniCart();
      return;
    }

    if (event.target.id === "closeMiniCart" || event.target.id === "miniCart") {
      closeMiniCart();
      return;
    }

    const removeTrigger = event.target.closest("[data-remove-item]");
    if (removeTrigger) {
      removeFromCart(removeTrigger.getAttribute("data-remove-item"));
      if (location.pathname === "/cart") renderRoute();
      return;
    }

    const thumb = event.target.closest("[data-thumb]");
    if (thumb) {
      const main = document.getElementById("mainProductImage");
      if (main) main.src = thumb.getAttribute("data-thumb") || PLACEHOLDER_IMAGE;
      document.querySelectorAll(".thumb").forEach((node) => node.classList.remove("active"));
      thumb.classList.add("active");
      return;
    }

    const menuToggle = event.target.closest("#navMenuToggle");
    if (menuToggle) {
      const nav = document.getElementById("navLinks");
      if (!nav) return;
      const isOpen = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      return;
    }

    if (!event.target.closest(".header-actions")) {
      const nav = document.getElementById("navLinks");
      const menuToggleButton = document.getElementById("navMenuToggle");
      if (nav) nav.classList.remove("open");
      if (menuToggleButton) menuToggleButton.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("change", (event) => {
    const qtyInput = event.target.closest("[data-qty-input]");
    if (qtyInput) {
      updateCartQty(qtyInput.getAttribute("data-qty-input"), qtyInput.value);
      if (location.pathname === "/cart") renderRoute();
      return;
    }

    if (event.target.closest("#shopFilters")) {
      const form = event.target.form;
      if (!form) return;
      const formData = new FormData(form);
      state.shopFilters = {
        q: String(formData.get("q") || ""),
        category: String(formData.get("category") || "all"),
        size: String(formData.get("size") || "all"),
        color: String(formData.get("color") || "all"),
        maxPrice: String(formData.get("maxPrice") || ""),
        sort: String(formData.get("sort") || "newest")
      };
      renderRoute();
    }
  });

  document.addEventListener("submit", (event) => {
    const newsletterForm = event.target.closest("#newsletterForm");
    if (newsletterForm) {
      event.preventDefault();
      const message = document.getElementById("newsletterMessage");
      if (message) message.textContent = "Thanks! You are on the list for our next drop.";
      newsletterForm.reset();
      return;
    }

    const addForm = event.target.closest("#addToCartForm");
    if (addForm) {
      event.preventDefault();
      const slug = addForm.getAttribute("data-product-slug");
      const product = findProductBySlug(slug);
      if (!product) return;
      const formData = new FormData(addForm);
      const result = addToCart(
        product,
        String(formData.get("size") || ""),
        String(formData.get("color") || ""),
        formData.get("qty")
      );
      const message = document.getElementById("addToCartMessage");
      if (message) message.textContent = result.message;
      return;
    }

    const checkoutForm = event.target.closest("#checkoutForm");
    if (checkoutForm) {
      event.preventDefault();
      const formData = new FormData(checkoutForm);
      const customer = {
        email: String(formData.get("email") || ""),
        name: String(formData.get("name") || ""),
        address: String(formData.get("address") || ""),
        city: String(formData.get("city") || ""),
        state: String(formData.get("state") || ""),
        zip: String(formData.get("zip") || "")
      };

      const order = {
        id: `TG-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
        items: state.cart,
        subtotal: cartSubtotal(),
        customer
      };

      const orders = readStorage(STORAGE_KEYS.orders, []);
      orders.push(order);
      writeStorage(STORAGE_KEYS.orders, orders);
      clearCart();
      navigate("/checkout/confirm");
      return;
    }

    const contactForm = event.target.closest("#contactForm");
    if (contactForm) {
      event.preventDefault();
      const message = document.getElementById("contactMessage");
      if (message) message.textContent = "Message received. We will get back to you soon.";
      contactForm.reset();
    }
  });

  window.addEventListener("popstate", renderRoute);
}

function renderAppShell(content) {
  const app = document.getElementById("app");
  if (!app) return;

  app.innerHTML = `
    ${headerTemplate()}
    <main id="pageContent">${content}</main>
    ${footerTemplate()}
    ${miniCartTemplate()}
  `;

  updateCartBadge();
  renderMiniCart();
}

function routeContent(path) {
  if (path === "/") return homePage();
  if (path === "/shop") return shopPage();
  if (path === "/cart") return cartPage();
  if (path === "/checkout") return checkoutPage();
  if (path === "/checkout/confirm") return checkoutConfirmPage();
  if (path === "/about") return aboutPage();
  if (path === "/shipping-returns") return shippingReturnsPage();
  if (path === "/contact") return contactPage();
  if (path === "/grandma") return grandmaPage();
  if (path === "/grandpa") return grandpaPage();
  if (path === "/policies/privacy") return privacyPage();
  if (path === "/policies/terms") return termsPage();

  const productMatch = path.match(/^\/product\/([a-z0-9-]+)$/i);
  if (productMatch) return productPage(productMatch[1]);

  return notFoundPage();
}

function renderRoute() {
  const content = routeContent(location.pathname);
  renderAppShell(content);
}

function navigate(path) {
  if (path !== location.pathname) {
    history.pushState({}, "", path);
  }
  renderRoute();
}

async function loadProducts() {
  const response = await fetch("/src/data/products.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Unable to load product catalog.");
  }
  const products = await response.json();
  if (!Array.isArray(products)) {
    throw new Error("Product catalog is not an array.");
  }
  state.products = products;
}

async function loadAutoAssets() {
  try {
    const response = await fetch("/src/data/auto-assets.json", { cache: "no-store" });
    if (!response.ok) return;
    const autoAssets = await response.json();
    state.autoAssets = {
      heroImage: autoAssets.heroImage || "",
      backgroundImage: autoAssets.backgroundImage || ""
    };
  } catch {
    state.autoAssets = {
      heroImage: "",
      backgroundImage: ""
    };
  }
}

async function bootstrap() {
  state.cart = readStorage(STORAGE_KEYS.cart, []);

  try {
    await loadProducts();
    await loadAutoAssets();
    syncCartProducts();
    saveCart();
    applyThemeBackground();
    initGlobalEvents();
    renderRoute();
  } catch (error) {
    const app = document.getElementById("app");
    if (app) {
      app.innerHTML = `<p class="fatal">Store failed to load. ${escapeHtml(error.message)}</p>`;
    }
  }
}

bootstrap();

import {
  storeConfig,
  featuredProducts,
  categories
} from "../data/store-config.js";

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

function setImage(id, src, alt) {
  const element = document.getElementById(id);
  if (element) {
    element.src = src;
    if (alt) element.alt = alt;
  }
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  grid.innerHTML = featuredProducts
    .map(
      (item) => `
        <article class="card">
          <img src="${item.image}" alt="${item.name} placeholder image" />
          <div class="card-body">
            <h3>${item.name}</h3>
            <p>${item.price}</p>
          </div>
        </article>
      `
    )
    .join("");
}

function renderCategories() {
  const grid = document.getElementById("categoryGrid");
  if (!grid) return;

  grid.innerHTML = categories
    .map(
      (item) => `
        <article class="category-card">
          <img src="${item.image}" alt="${item.title} placeholder image" />
          <h3>${item.title}</h3>
        </article>
      `
    )
    .join("");
}

function initMenu() {
  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("navLinks");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    nav.classList.toggle("open");
  });
}

function initNewsletterForm() {
  const form = document.getElementById("newsletterForm");
  const message = document.getElementById("formMessage");
  if (!form || !message) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.textContent =
      "Thanks. Placeholder submit worked. Connect this to your email tool later.";
    form.reset();
  });
}

function bootstrap() {
  setText("brandName", storeConfig.brandName);
  setText("heroEyebrow", storeConfig.hero.eyebrow);
  setText("heroTitle", storeConfig.hero.title);
  setText("heroBody", storeConfig.hero.body);
  setImage("heroImage", storeConfig.hero.image, `${storeConfig.brandName} hero`);
  setText("aboutText", storeConfig.about.text);
  setImage("aboutImage", storeConfig.about.image, `${storeConfig.brandName} story`);
  setText("footerText", storeConfig.footerText);

  renderProducts();
  renderCategories();
  initMenu();
  initNewsletterForm();
}

bootstrap();

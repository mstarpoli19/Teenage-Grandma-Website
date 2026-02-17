import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const productsDir = path.join(rootDir, "public", "products");
const catalogPath = path.join(rootDir, "src", "data", "products.json");
const validExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function slugToName(slug) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

if (!fs.existsSync(productsDir)) {
  console.error("Missing /public/products directory.");
  process.exit(1);
}

const existingCatalog = fs.existsSync(catalogPath)
  ? JSON.parse(fs.readFileSync(catalogPath, "utf8"))
  : [];

const slugToProduct = new Map(existingCatalog.map((product) => [product.slug, product]));

const slugs = fs
  .readdirSync(productsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b));

for (const slug of slugs) {
  const folderPath = path.join(productsDir, slug);
  const images = fs
    .readdirSync(folderPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => validExtensions.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((name) => `/public/products/${slug}/${name}`);

  if (!slugToProduct.has(slug)) {
    slugToProduct.set(slug, {
      id: `tg-${Date.now().toString().slice(-6)}`,
      slug,
      name: slugToName(slug),
      price: 0,
      currency: "USD",
      category: "Uncategorized",
      tags: [],
      description: "Add product description.",
      sizes: ["S", "M", "L"],
      colors: ["Cherry"],
      images,
      featured: false,
      status: "draft"
    });
    continue;
  }

  const product = slugToProduct.get(slug);
  product.images = images;
}

const nextCatalog = Array.from(slugToProduct.values()).sort((a, b) => a.slug.localeCompare(b.slug));
fs.writeFileSync(catalogPath, `${JSON.stringify(nextCatalog, null, 2)}\n`, "utf8");

console.log(`Updated ${catalogPath} with ${nextCatalog.length} products.`);

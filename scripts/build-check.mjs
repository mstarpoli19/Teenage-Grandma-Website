import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const requiredPaths = [
  "index.html",
  "server.js",
  "src/scripts/main.js",
  "src/styles/main.css",
  "src/data/products.json"
];

for (const relativePath of requiredPaths) {
  const fullPath = path.join(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required file: ${relativePath}`);
  }
}

const productsPath = path.join(rootDir, "src", "data", "products.json");
const products = JSON.parse(fs.readFileSync(productsPath, "utf8"));

if (!Array.isArray(products)) {
  throw new Error("products.json must contain an array.");
}

for (const product of products) {
  const fields = ["id", "slug", "name", "price", "currency", "category", "description", "status"];
  for (const field of fields) {
    if (product[field] === undefined || product[field] === null || product[field] === "") {
      throw new Error(`Product ${product.slug || "unknown"} is missing ${field}.`);
    }
  }
}

console.log("Build check passed.");

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const rootDir = process.cwd();
const dropDir = path.join(rootDir, "content-drop");
const outputDir = path.join(rootDir, "public");
const autoAssetsPath = path.join(rootDir, "src", "data", "auto-assets.json");

const validExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".svg"]);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function cleanDir(dirPath) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true });
    } else {
      fs.rmSync(fullPath, { force: true });
    }
  }
}

function imageFilesFrom(dirPath) {
  if (!fs.existsSync(dirPath)) return [];

  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => validExtensions.has(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function copyFlatImages(fromDir, toDir, publicPrefix) {
  ensureDir(toDir);
  cleanDir(toDir);

  const files = imageFilesFrom(fromDir);
  const urls = [];

  for (const file of files) {
    const src = path.join(fromDir, file);
    const dest = path.join(toDir, file);
    fs.copyFileSync(src, dest);
    urls.push(`${publicPrefix}/${file}`);
  }

  return urls;
}

function syncProducts() {
  const sourceRoot = path.join(dropDir, "products");
  const targetRoot = path.join(outputDir, "products");
  ensureDir(sourceRoot);
  ensureDir(targetRoot);

  const productDirs = fs
    .readdirSync(sourceRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  for (const slug of productDirs) {
    const sourceDir = path.join(sourceRoot, slug);
    const targetDir = path.join(targetRoot, slug);
    ensureDir(targetDir);
    cleanDir(targetDir);

    for (const file of imageFilesFrom(sourceDir)) {
      fs.copyFileSync(path.join(sourceDir, file), path.join(targetDir, file));
    }
  }
}

ensureDir(dropDir);
ensureDir(path.join(dropDir, "theme"));
ensureDir(path.join(dropDir, "backgrounds"));
ensureDir(path.join(dropDir, "products"));

const themeImages = copyFlatImages(
  path.join(dropDir, "theme"),
  path.join(outputDir, "brand", "theme"),
  "/public/brand/theme"
);

const backgroundImages = copyFlatImages(
  path.join(dropDir, "backgrounds"),
  path.join(outputDir, "brand", "backgrounds"),
  "/public/brand/backgrounds"
);

syncProducts();

const autoAssets = {
  heroImage: themeImages[0] || "",
  lookbook: themeImages.slice(0, 12),
  backgroundImage: backgroundImages[0] || ""
};

fs.writeFileSync(autoAssetsPath, `${JSON.stringify(autoAssets, null, 2)}\n`, "utf8");

const genResult = spawnSync("node", ["scripts/generate-products.mjs"], {
  cwd: rootDir,
  stdio: "inherit"
});

if (genResult.status !== 0) {
  process.exit(genResult.status || 1);
}

console.log("Synced drop folders and updated auto assets.");

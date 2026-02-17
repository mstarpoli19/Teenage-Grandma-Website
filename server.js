const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const rootDir = __dirname;

const contentTypes = {
  ".html": "text/html; charset=UTF-8",
  ".css": "text/css; charset=UTF-8",
  ".js": "application/javascript; charset=UTF-8",
  ".json": "application/json; charset=UTF-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

function safeJoin(requestPath) {
  const safePath = path.normalize(requestPath).replace(/^([.][./\\])+/, "");
  return path.join(rootDir, safePath);
}

function readFileOrFallback(requestPath, callback) {
  const normalizedPath = requestPath === "/" ? "/index.html" : requestPath;
  const filePath = safeJoin(normalizedPath);

  fs.readFile(filePath, (err, data) => {
    if (!err) {
      callback(null, filePath, data);
      return;
    }

    const hasExtension = path.extname(normalizedPath) !== "";
    if (hasExtension) {
      callback(err);
      return;
    }

    const indexPath = path.join(rootDir, "index.html");
    fs.readFile(indexPath, (fallbackErr, fallbackData) => {
      if (fallbackErr) {
        callback(fallbackErr);
        return;
      }
      callback(null, indexPath, fallbackData);
    });
  });
}

const server = http.createServer((req, res) => {
  const requestPath = req.url.split("?")[0];

  readFileOrFallback(requestPath, (err, filePath, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=UTF-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = contentTypes[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Teenage Grandma storefront running at http://localhost:${PORT}`);
});

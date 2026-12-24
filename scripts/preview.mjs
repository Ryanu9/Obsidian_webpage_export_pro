// 本地预览：用一份已经导出的网站 + 当前源码里的前端代码，改前端时不需要重新导出。
//
//   npm run preview -- E:\ob_test
//   npm run preview -- E:\ob_test --port 9000 --host 0.0.0.0   （0.0.0.0 可让手机访问）
//
// 只读取导出目录，不会修改它。以下内容由源码实时提供，其余文件原样返回：
//   src/frontend/**                       → site-lib/scripts/webpage.js
//   src/assets/plugin-styles.txt.css      → site-lib/styles/main-styles.css
//   src/assets/deferred.txt.css|js、theme-load.txt.js，以及代码块、属性栏样式 → 每个页面里的内联内容
// src/plugin 和 src/shared 决定页面 HTML 的结构，改动后仍需重新构建并导出，脚本会给出提示。

import esbuild from "esbuild";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { frontendBuildOptions, postProcessFrontend } from "./frontend-build.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const args = process.argv.slice(2);
function takeOption(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args.splice(i, 2)[1];
}
const port = Number(takeOption("port", 8000));
const host = takeOption("host", "127.0.0.1");
const site = args[0] && path.resolve(args[0]);

if (!site || !fs.existsSync(path.join(site, "site-lib/scripts/webpage.js"))) {
  console.error(site
    ? `${site} 里没有 site-lib/scripts/webpage.js。请先用 Online 预设（JS/CSS 不内联）完整导出一次。`
    : "用法：npm run preview -- <导出目录> [--port 8000] [--host 127.0.0.1]");
  process.exit(1);
}

const time = () => new Date().toLocaleTimeString();
const readAsset = (name) => fs.readFileSync(path.join(root, "src/assets", name), "utf8");

// ---------------------------------------------------------------- 源码构建

let webpageJS = "";
let shared; // src/shared 里导出和前端共用的样式与转换函数

/** esbuild 监听模式：每次构建成功后调用 onBuilt，失败时保留上一次的结果 */
async function watchBuild(options, onBuilt) {
  let first = true;
  await esbuild.build({
    ...options,
    write: false,
    logLevel: "warning",
    watch: true,
    plugins: [{
      name: "preview",
      setup(build) {
        build.onEnd(async (result) => {
          if (result.errors.length > 0) return;
          await onBuilt(result.outputFiles[0].text);
          if (!first) notify("reload", "前端代码已更新");
          first = false;
        });
      },
    }],
  });
}

// ---------------------------------------------------------------- 浏览器自动刷新

const clients = new Set();
function send(event, data) {
  for (const client of clients) client.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
let reloadTimer;
function notify(event, message, data = {}) {
  // 一次保存可能同时触发几处构建，合并成一次刷新
  if (event == "reload") {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => { console.log(`[${time()}] ${message} → 刷新页面`); send("reload", {}); }, 100);
    return;
  }
  console.log(`[${time()}] ${message}`);
  send(event, data);
}

const liveClient = `<script>(() => {
  const source = new EventSource("/__preview");
  let connected = false;
  source.onopen = () => { if (connected) location.reload(); connected = true; };
  source.addEventListener("reload", () => location.reload());
  source.addEventListener("css", (event) => {
    const { name, css } = JSON.parse(event.data);
    let style = document.querySelector('style[data-preview="' + name + '"]');
    if (!style) {
      // 外链样式第一次热更新时换成同一位置的内联样式，保持层叠顺序
      const links = [...document.querySelectorAll('link[href*="' + name + '"]')];
      if (links.length == 0) return;
      style = document.createElement("style");
      style.dataset.preview = name;
      links[links.length - 1].after(style);
      links.forEach((link) => link.remove());
    }
    style.textContent = css;
  });
})();</script>`;

// ---------------------------------------------------------------- 用源码替换导出结果

const overlays = {
  "site-lib/scripts/webpage.js": () => webpageJS,
  "site-lib/scripts/graph-sim-worker.js": () => fs.readFileSync(path.join(root, "src/frontend/graph-view/graph-sim-worker.txt.js"), "utf8"),
  "site-lib/styles/main-styles.css": () => shared.toExportedStyle(readAsset("plugin-styles.txt.css")),
};

/** 替换页面里的内联内容；返回没找到的部分，说明这个页面的导出版本和当前源码对不上 */
function overlayPage(html) {
  const missing = [];
  const splice = (start, end, text) => { html = html.slice(0, start) + text + html.slice(end); };

  const replaceStyle = (id, css) => {
    const open = `<style id="${id}">`;
    const start = html.indexOf(open);
    if (start < 0) return missing.push(id);
    splice(start, html.indexOf("</style>", start), open + css);
  };
  replaceStyle(shared.CODE_BLOCK_STYLE_ID, shared.codeBlockStyles);
  if (html.includes("yaml-properties-container")) replaceStyle(shared.YAML_PROPERTIES_STYLE_ID, shared.yamlPropertiesStyles);

  // deferred.css 和 deferred.js 在 <head> 里紧挨着，都没有 id，以 deferred.js 里的变量名定位
  const marker = html.indexOf("_loadIncludesPromise");
  const script = html.lastIndexOf("<script", marker);
  const styleEnd = html.lastIndexOf("</style>", script);
  if (marker < 0 || styleEnd < 0 || html.slice(styleEnd + "</style>".length, script).trim() != "") missing.push("deferred");
  else {
    splice(html.lastIndexOf("<style", styleEnd), html.indexOf("</script>", marker),
      `<style data-preview="deferred.css">${shared.toExportedStyle(readAsset("deferred.txt.css"))}</style><script defer>${readAsset("deferred.txt.js")}`);
  }

  // theme-load.js 是 <body> 里的第一个元素
  const themeLoad = /<body[^>]*>\s*<script defer(?:="")?>/.exec(html);
  if (!themeLoad) missing.push("theme-load");
  else {
    const start = themeLoad.index + themeLoad[0].length;
    splice(start, html.indexOf("</script>", start), readAsset("theme-load.txt.js"));
  }

  return { html, missing };
}

// ---------------------------------------------------------------- HTTP 服务器

const mimeTypes = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8", txt: "text/plain; charset=utf-8", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
  wasm: "application/wasm", pdf: "application/pdf", mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg",
};
const warned = new Set();

function respond(req, res, status, type, body) {
  // no-store：python http.server 不发缓存头，浏览器会自行缓存 CSS/JS，这是"改了却没变化"的原因之一
  res.writeHead(status, { "Content-Type": type, "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store" });
  res.end(req.method == "HEAD" ? undefined : body);
}

function handle(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname == "/__preview") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    res.write("\n");
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  let relative = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  let file = path.resolve(site, relative);
  if (file != site && !file.startsWith(site.replace(/[\\/]$/, "") + path.sep)) return respond(req, res, 403, mimeTypes.txt, "Forbidden");
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.pathname.endsWith("/")) {
      res.writeHead(302, { Location: url.pathname + "/" + url.search });
      return res.end();
    }
    file = path.join(file, "index.html");
  }

  if (overlays[relative]) return respond(req, res, 200, mimeTypes[path.extname(relative).slice(1)], overlays[relative]());
  if (!fs.existsSync(file)) return respond(req, res, 404, mimeTypes.txt, "Not found: " + relative);

  const type = mimeTypes[path.extname(file).slice(1).toLowerCase()] ?? "application/octet-stream";
  if (type != mimeTypes.html || relative.startsWith("site-lib/")) return respond(req, res, 200, type, fs.readFileSync(file));

  const page = overlayPage(fs.readFileSync(file, "utf8"));
  if (page.missing.length > 0 && !warned.has(relative)) {
    warned.add(relative);
    console.warn(`[${time()}] ⚠️ ${relative || "index.html"} 里没找到 ${page.missing.join("、")}，这部分仍是导出时的旧版本，需要重新导出`);
  }
  // 站内跳转和链接预览用 fetch 取页面再拆开使用，只给直接打开的页面注入刷新脚本
  const isNavigation = (req.headers["sec-fetch-dest"] ?? "document") == "document";
  respond(req, res, 200, type, isNavigation ? page.html + liveClient : page.html);
}

// ---------------------------------------------------------------- 文件监听

/** 编辑器保存一次会触发多个事件，按文件名合并 */
function watchFiles(dir, options, delay, onChange) {
  const timers = new Map();
  fs.watch(dir, options, (_event, name) => {
    if (!name) return;
    clearTimeout(timers.get(name));
    timers.set(name, setTimeout(() => { timers.delete(name); onChange(name.replaceAll("\\", "/")); }, delay));
  });
}

await watchBuild(frontendBuildOptions, (text) => { webpageJS = postProcessFrontend(text); });
await watchBuild({
  stdin: {
    contents: `export * from "src/shared/exported-style"; export { codeBlockStyles, CODE_BLOCK_STYLE_ID } from "src/shared/code-block-styles"; export { yamlPropertiesStyles, YAML_PROPERTIES_STYLE_ID } from "src/shared/page-meta";`,
    resolveDir: root,
  },
  bundle: true,
  format: "esm",
  tsconfig: "tsconfig.frontend.json",
}, async (text) => { shared = await import("data:text/javascript;base64," + Buffer.from(text).toString("base64")); });
if (!webpageJS || !shared) process.exit(1); // esbuild 已经输出了错误

watchFiles("src/assets", {}, 50, (name) => {
  if (name == "plugin-styles.txt.css") notify("css", "main-styles.css 已更新 → 直接替换样式", { name: "main-styles.css", css: overlays["site-lib/styles/main-styles.css"]() });
  else if (name == "deferred.txt.css") notify("css", "deferred.css 已更新 → 直接替换样式", { name: "deferred.css", css: shared.toExportedStyle(readAsset(name)) });
  else if (name == "deferred.txt.js" || name == "theme-load.txt.js") notify("reload", `${name} 已更新`);
});
for (const dir of ["src/plugin", "src/shared"])
  watchFiles(dir, { recursive: true }, 200, (name) => {
    if (/\.\w+$/.test(name)) console.log(`[${time()}] ⚠️ ${dir}/${name} 有改动：影响页面 HTML 的部分需要重新构建并导出才能看到`);
  });
// metadata.json 在导出的最后写入，它变化说明重新导出已完成
watchFiles(path.join(site, "site-lib"), {}, 1500, (name) => {
  if (name == "metadata.json") { warned.clear(); notify("reload", "检测到重新导出完成"); }
});

const server = http.createServer((req, res) => {
  try { handle(req, res); }
  catch (error) {
    console.error(`[${time()}] ${req.url}`, error);
    if (!res.headersSent) respond(req, res, 500, mimeTypes.txt, String(error));
  }
});
server.on("error", (error) => {
  console.error(error.code == "EADDRINUSE" ? `端口 ${port} 已被占用（可能是 python http.server 还开着），请关掉它或加上 --port 换一个端口` : error);
  process.exit(1);
});
server.listen(port, host, () => {
  console.log(`预览 ${site}\n  http://${host == "0.0.0.0" ? "localhost" : host}:${port}/\n前端代码和样式改动会自动生效，按 Ctrl+C 退出`);
});

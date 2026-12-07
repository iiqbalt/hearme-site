// Pemeriksaan situs statis: node scripts/check.mjs
// Tanpa dependensi. Gagal (exit 1) bila ada tautan rusak, sumber luar, atau tautan toko yang tidak konsisten.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const fail = (file, msg) => errors.push(`${relative(root, file).split(sep).join("/")}: ${msg}`);

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    if (n === ".git" || n === "node_modules") return [];
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const htmlFiles = walk(root).filter((f) => f.endsWith(".html"));
const CHROME_ID = "dbcnhhmjdfhmcmjaebjkkjiikjhifpck";
const MARKETPLACE_ID = "hearme.hearme-vscode";
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1].toLowerCase(), m[2]]));

// Berkas verifikasi kepemilikan Google Search Console: bukan halaman, hanya satu baris teks. Pengecualiannya sempit: harus di akar,
// bernama google<16 heksadesimal>.html, dan isinya persis baris verifikasi untuk namanya sendiri. Selain itu dianggap halaman biasa.
const GOOGLE_VERIFY_NAME = /^google[0-9a-f]{16}\.html$/;

for (const file of htmlFiles) {
  const html = readFileSync(file, "utf8");
  const name = basename(file);
  if (file === join(root, name) && GOOGLE_VERIFY_NAME.test(name)) {
    if (html.trim() !== `google-site-verification: ${name}`) fail(file, `berkas verifikasi Google harus berisi persis "google-site-verification: ${name}"`);
    continue;
  }
  const is404 = file === join(root, "404.html");

  if (!/<html lang="id"/.test(html)) fail(file, 'butuh <html lang="id">');
  if (!/<title>[^<]{3,}<\/title>/.test(html)) fail(file, "judul kosong");
  if (!is404 && !/<meta name="description" content="[^"]{20,}"/.test(html)) fail(file, "butuh meta description");
  // Satu-satunya <script> yang boleh: blok data JSON-LD (bukan kode, tidak dijalankan, tidak memuat apa pun).
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\btype="application\/ld\+json"/.test(m[1]) || /\bsrc\s*=/.test(m[1])) fail(file, "tidak boleh ada <script> selain JSON-LD");
    else {
      try {
        JSON.parse(m[2]);
      } catch {
        fail(file, "JSON-LD bukan JSON yang valid");
      }
    }
  }
  if (/<script\b(?![^>]*type="application\/ld\+json")/i.test(html)) fail(file, "tidak boleh ada <script> selain JSON-LD");
  if (/\{\{|\}\}/.test(html)) fail(file, "ada placeholder {{...}} yang belum terisi");
  if (/\sstyle\s*=\s*"[^"]*url\(/i.test(html) || /@import|url\(\s*["']?https?:/i.test(html)) fail(file, "CSS memuat sumber luar");

  for (const m of html.matchAll(/<(a|link|img|source|iframe|script|video|audio)\b[^>]*>/gi)) {
    const tag = m[0];
    const name = m[1].toLowerCase();
    const a = attrs(tag);
    const target = name === "a" || name === "link" ? a.href : a.src;
    if (target === undefined) continue;

    if (/^(mailto:|#)/.test(target)) continue;
    const external = /^(https?:)?\/\//i.test(target);
    if (external) {
      // Tautan keluar hanya boleh berupa <a>. Sumber luar yang dimuat otomatis melanggar janji tanpa pelacakan.
      // Pengecualian: <link rel="canonical"> hanya menyebut alamat halaman ini sendiri dan tidak memuat apa pun (diperiksa di bawah).
      if (name === "link" && a.rel === "canonical") continue;
      if (name !== "a") fail(file, `memuat sumber luar: <${name}> ${target}`);
      if (/[?&](utm_|ref=|source=|fbclid|gclid)/i.test(target)) fail(file, `tautan membawa parameter pelacak: ${target}`);
      continue;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) { fail(file, `skema tidak dikenal: ${target}`); continue; }

    if (is404) {
      // 404.html disajikan di alamat apa pun; hanya jalur mutlak berawalan /hearme-site/ yang masuk akal.
      if (!target.startsWith("/hearme-site/")) fail(file, `404 harus memakai jalur /hearme-site/..., bukan: ${target}`);
      else if (!existsSync(join(root, target.slice("/hearme-site/".length).split(/[?#]/)[0] || "index.html")) && !existsSync(join(root, target.slice("/hearme-site/".length).split(/[?#]/)[0], "index.html"))) fail(file, `tautan rusak: ${target}`);
      continue;
    }
    if (target.startsWith("/")) { fail(file, `jalur mutlak merusak situs di sub-alamat (/hearme-site/): ${target}`); continue; }

    const path = target.split(/[?#]/)[0];
    if (path === "") continue;
    const abs = resolve(dirname(file), path);
    if (relative(root, abs).startsWith("..")) { fail(file, `tautan keluar dari repo: ${target}`); continue; }
    const ok = existsSync(abs) && (statSync(abs).isFile() || existsSync(join(abs, "index.html")));
    if (!ok) fail(file, `tautan rusak: ${target}`);
    // Alamat folder harus berakhir "/" supaya jalur relatif di halaman tujuan benar.
    if (name === "a" && existsSync(abs) && statSync(abs).isDirectory() && !/\/$/.test(path) && path !== ".") fail(file, `tautan folder harus berakhir "/": ${target}`);

    if (name === "img") {
      if (a.alt === undefined) fail(file, `<img> tanpa alt: ${target}`);
      if (!a.width || !a.height) fail(file, `<img> tanpa width/height: ${target}`);
    }
  }

  // Tautan ke repo privat memberi 404 pada pengunjung.
  if (/github\.com\/iiqbalt\/hearme(?![\w-])/.test(html)) fail(file, "menaut ke repo privat github.com/iiqbalt/hearme");
}

// Tautan toko: satu ID Chrome, satu itemName Marketplace, tanpa parameter pelacak.
const all = htmlFiles.map((f) => readFileSync(f, "utf8")).join("\n");
const chromeIds = new Set([...all.matchAll(/chromewebstore\.google\.com\/detail\/[\w-]*\/([a-z0-9]+)/g)].map((m) => m[1]));
if (chromeIds.size !== 1 || ![...chromeIds].every((i) => i === CHROME_ID)) fail(root, `ID Chrome harus tunggal ${CHROME_ID}, ditemukan: ${[...chromeIds].join(", ") || "(tidak ada)"}`);
const mp = new Set([...all.matchAll(/marketplace\.visualstudio\.com\/items\?itemName=([\w.-]+)/g)].map((m) => m[1]));
if (mp.size !== 1 || ![...mp].every((i) => i === MARKETPLACE_ID)) fail(root, `itemName Marketplace harus ${MARKETPLACE_ID}, ditemukan: ${[...mp].join(", ") || "(tidak ada)"}`);

// SEO: tiap halaman punya alamat kanonik yang benar, pratinjau tautan (Open Graph) yang cocok dengan judul dan deskripsinya,
// judul tidak kembar, panjang wajar, dan semua halaman ada di sitemap.xml. Kesalahan di sini tidak merusak situs, tetapi
// membuat mesin pencari atau pratinjau tautan menampilkan hal yang keliru, dan tidak ada yang akan melihatnya sampai terlambat.
const ORIGIN = "https://iiqbalt.github.io/hearme-site/";
const SITE_IMAGE = "assets/img/social-preview.png";
const tagContent = (html, key, value) => {
  const m = [...html.matchAll(/<meta\b[^>]*>/gi)].map((x) => attrs(x[0])).find((a) => a[key] === value);
  return m?.content;
};
const titles = new Map();
const pageUrls = [];
for (const file of htmlFiles) {
  const rel = relative(root, file).split(sep).join("/");
  if (rel === "404.html") {
    if (!/<meta name="robots" content="noindex">/.test(readFileSync(file, "utf8"))) fail(file, "404.html harus noindex");
    continue;
  }
  if (GOOGLE_VERIFY_NAME.test(rel)) continue;
  const html = readFileSync(file, "utf8");
  const url = ORIGIN + rel.replace(/index\.html$/, "");
  pageUrls.push(url);

  const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].map((x) => attrs(x[0])).find((a) => a.rel === "canonical")?.href;
  if (canonical !== url) fail(file, `canonical harus ${url}, ditemukan: ${canonical ?? "(tidak ada)"}`);

  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
  const description = tagContent(html, "name", "description") ?? "";
  if (title.length < 10 || title.length > 70) fail(file, `judul ${title.length} karakter; harus 10 sampai 70 supaya tidak terpotong di hasil pencarian`);
  if (description.length < 50 || description.length > 160) fail(file, `deskripsi ${description.length} karakter; harus 50 sampai 160`);
  if (titles.has(title)) fail(file, `judul sama dengan ${titles.get(title)}: ${title}`);
  titles.set(title, rel);

  if (tagContent(html, "property", "og:title") !== title) fail(file, "og:title harus sama dengan <title>");
  if (tagContent(html, "property", "og:description") !== description) fail(file, "og:description harus sama dengan meta description");
  if (tagContent(html, "property", "og:url") !== url) fail(file, `og:url harus ${url}`);
  if (tagContent(html, "property", "og:type") !== "website") fail(file, "og:type harus website");
  if (tagContent(html, "property", "og:site_name") !== "HearMe") fail(file, "og:site_name harus HearMe");
  if (tagContent(html, "property", "og:locale") !== "id_ID") fail(file, "og:locale harus id_ID");
  if (tagContent(html, "name", "twitter:card") !== "summary_large_image") fail(file, "twitter:card harus summary_large_image");
  if (!tagContent(html, "property", "og:image:alt")) fail(file, "og:image:alt kosong");
  if (tagContent(html, "property", "og:image") !== ORIGIN + SITE_IMAGE) fail(file, `og:image harus ${ORIGIN + SITE_IMAGE}`);
  const w = Number(tagContent(html, "property", "og:image:width"));
  const h = Number(tagContent(html, "property", "og:image:height"));
  const imagePath = join(root, SITE_IMAGE);
  if (!existsSync(imagePath)) fail(file, `gambar pratinjau tidak ada: ${SITE_IMAGE}`);
  else {
    // Ukuran yang diumumkan harus ukuran PNG sebenarnya (IHDR: lebar dan tinggi, 4 byte tiap satu, mulai byte ke-16).
    const png = readFileSync(imagePath);
    if (png.readUInt32BE(16) !== w || png.readUInt32BE(20) !== h) fail(file, `og:image:width/height (${w}x${h}) tidak sama dengan PNG (${png.readUInt32BE(16)}x${png.readUInt32BE(20)})`);
  }
}

const sitemapPath = join(root, "sitemap.xml");
if (!existsSync(sitemapPath)) fail(sitemapPath, "sitemap.xml wajib ada");
else {
  const xml = readFileSync(sitemapPath, "utf8");
  const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?\s*<\/url>/g)];
  const locs = entries.map((e) => e[1]);
  if ([...locs].sort().join("\n") !== [...pageUrls].sort().join("\n")) fail(sitemapPath, `isi sitemap harus persis halaman situs.\n    sitemap: ${locs.join(", ")}\n    halaman: ${pageUrls.join(", ")}`);
  for (const e of entries) if (e[2] !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(e[2])) fail(sitemapPath, `lastmod harus YYYY-MM-DD: ${e[1]} (${e[2]})`);
}

// Berkas wajib.
for (const f of [".nojekyll", "index.html", "404.html", "sitemap.xml", "privasi/index.html", "bantuan/index.html", "perkembangan/index.html", "assets/style.css", "assets/logo.svg", SITE_IMAGE]) {
  if (!existsSync(join(root, f))) fail(join(root, f), "berkas wajib tidak ada");
}

if (errors.length) {
  console.error(`GAGAL: ${errors.length} masalah\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`OK: ${htmlFiles.length} halaman HTML diperiksa (tautan relatif, sumber luar, tautan toko).`);

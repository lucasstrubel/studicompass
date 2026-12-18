// Renders every Markdown document under docs/ to a PDF next to its source, for readers without the
// repository (submission, printing). Markdown is GitHub-flavoured (marked); the PDF comes from the installed
// Google Chrome through Playwright, as in npm run e2e, headless and without network: pictures and fonts are
// local files.
//
// Links: a PDF stores links as absolute addresses. Relative links would therefore point to this machine's
// folders, so links to other documents and to code go to GitHub (branch main); links within a document stay
// inside the PDF. Arguments limit the run to single documents: npm run docs:pdf -- docs/testkonzept.md
//
// Reproducible: Chrome stamps each PDF with the time of rendering and names table cells in the structure of
// the tagged PDF after internal node numbers that change from run to run. The script removes the time and
// numbers the cells in order, so a PDF depends only on its document: running the script again without
// changes to the documents changes no PDF (with the same Chrome version and fonts).
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { Marked } from "marked";

const root = fileURLToPath(new URL("..", import.meta.url));
const repository = "https://github.com/lucasstrubel/studicompass/blob/main/";
const fonts = join(root, "node_modules", "@fontsource-variable");

function collect(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return collect(path);
    return name.endsWith(".md") ? [path] : [];
  });
}

/** Heading anchors as GitHub forms them, so links like testkonzept.md#9-endekriterien keep their target. */
function slug(text) {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-");
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Target of a link in the PDF: inside the document, on GitHub, or unchanged (web, mail). */
function linkTarget(href, file) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
  if (href.startsWith("#")) return href;
  const [path, anchor] = href.split("#");
  const target = resolve(dirname(file), decodeURI(path));
  if (target === file) return anchor ? `#${anchor}` : "#";
  const inRepository = relative(root, target).split(sep).join("/");
  return `${repository}${encodeURI(inRepository)}${anchor ? `#${anchor}` : ""}`;
}

function render(file) {
  const seen = new Map();
  let title = "";
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const base = slug(text);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;
        if (depth === 1 && !title) title = text.replace(/[`*_]/g, "");
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title: linkTitle, tokens }) {
        const titleAttribute = linkTitle
          ? ` title="${escapeHtml(linkTitle)}"`
          : "";
        return `<a href="${escapeHtml(linkTarget(href, file))}"${titleAttribute}>${this.parser.parseInline(tokens)}</a>`;
      },
      image({ href, text }) {
        const source = /^[a-z][a-z0-9+.-]*:/i.test(href)
          ? href
          : pathToFileURL(resolve(dirname(file), decodeURI(href))).href;
        return `<img src="${escapeHtml(source)}" alt="${escapeHtml(text)}">`;
      },
    },
  });
  const html = marked.parse(readFileSync(file, "utf8"));
  // German typesetting: no line break inside "78 %", "30 ECTS", "§ 7", "ADR 0001" or a number such as
  // "B-01"; code blocks stay as written.
  const body = html
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part) =>
      part.startsWith("<pre")
        ? part
        : part
            .replace(/(\d) (%|ECTS)/g, "$1&nbsp;$2")
            .replace(/§ (?=\d)/g, "§&nbsp;")
            .replace(/(>[^<]*)/g, keepNumbersTogether),
    )
    .join("");
  return { title: title || relative(root, file), body };
}

/** Text between two tags; attributes such as href never get here. */
function keepNumbersTogether(text) {
  return text
    .replace(/\bADR (?=\d{4}\b)/g, "ADR&nbsp;")
    .replace(
      /\b[A-Z]{1,2}-\d{1,2}\b/g,
      '<span style="white-space: nowrap">$&</span>',
    );
}

// The ID tree of the tagged PDF: one leaf that maps every structure ID to its object, sorted by ID.
const idLeaf =
  /<<\/Limits \[\(node\d{8}\) \(node\d{8}\)\]\n\/Names \[([^\]]*)\]>>/g;
const idEntry = /\(node(\d{8})\) (\d+) 0 R/g;

function idEntries(names) {
  const entries = [...names.matchAll(idEntry)].map(([, id, object]) => ({
    id,
    object: Number(object),
  }));
  const written = entries
    .map(({ id, object }) => `(node${id}) ${object} 0 R`)
    .join(" ");
  if (written !== names) throw new Error("Unerwarteter ID-Baum im PDF");
  return entries;
}

/** Numbers the structure IDs 1, 2, … in the order of the objects they name and writes the ID tree sorted again. */
function renumberIds(text) {
  const leaves = [...text.matchAll(idLeaf)];
  if (leaves.length === 0) {
    if (/\bnode\d{8}\b/.test(text)) throw new Error("Struktur-ID ohne ID-Baum");
    return text;
  }
  if (leaves.length > 1) throw new Error("Mehr als ein ID-Baum im PDF");
  const entries = idEntries(leaves[0][1]).sort((a, b) => a.object - b.object);
  const ids = new Map(
    entries.map(({ id }, index) => [id, String(index + 1).padStart(8, "0")]),
  );
  const renamed = text.replace(/\bnode(\d{8})\b/g, (_match, id) => {
    if (!ids.has(id)) throw new Error(`Struktur-ID node${id} fehlt im ID-Baum`);
    return `node${ids.get(id)}`;
  });
  return renamed.replace(idLeaf, (_match, names) => {
    const sorted = idEntries(names)
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .map(({ id, object }) => `(node${id}) ${object} 0 R`);
    const first = sorted[0].slice(0, 14);
    const last = sorted.at(-1).slice(0, 14);
    return `<</Limits [${first} ${last}]\n/Names [${sorted.join(" ")}]>>`;
  });
}

/** Removes CreationDate and ModDate and makes the structure IDs independent of the run. Every replacement
 * keeps its length (spaces are allowed between the entries of a dictionary), so the cross-reference table of
 * the PDF stays valid. */
function normalize(pdf) {
  const text = pdf.toString("latin1");
  const dates = /\/(CreationDate|ModDate) \(D:[0-9+\-Z']*\)/g;
  if ((text.match(dates) ?? []).length !== 2)
    throw new Error("PDF ohne die erwarteten Datumsangaben");
  const normalized = renumberIds(text).replace(dates, (match) =>
    " ".repeat(match.length),
  );
  if (normalized.length !== text.length || /D:\d{14}/.test(normalized))
    throw new Error("PDF nach dem Bereinigen fehlerhaft");
  return Buffer.from(normalized, "latin1");
}

function fontFace(family, file, style, range) {
  const url = pathToFileURL(join(fonts, file)).href;
  return `@font-face { font-family: "${family}"; src: url("${url}") format("woff2"); font-weight: 100 900; font-style: ${style}; unicode-range: ${range}; }`;
}

const latin =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const latinExt =
  "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";

// Colours of the app's light theme (src/styles/globals.css): graphite text, --accent-strong for links.
const style = `
${fontFace("Hanken Grotesk", "hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2", "normal", latin)}
${fontFace("Hanken Grotesk", "hanken-grotesk/files/hanken-grotesk-latin-ext-wght-normal.woff2", "normal", latinExt)}
${fontFace("Hanken Grotesk", "hanken-grotesk/files/hanken-grotesk-latin-wght-italic.woff2", "italic", latin)}
${fontFace("Bricolage Grotesque", "bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2", "normal", latin)}
${fontFace("Bricolage Grotesque", "bricolage-grotesque/files/bricolage-grotesque-latin-ext-wght-normal.woff2", "normal", latinExt)}
@page { size: A4; margin: 16mm 15mm 18mm; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Hanken Grotesk", "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.5; color: #17171a; margin: 0; }
h1, h2, h3, h4 { font-family: "Bricolage Grotesque", "Hanken Grotesk", "Segoe UI", sans-serif; line-height: 1.25; break-after: avoid; }
h1 { font-size: 20pt; font-weight: 700; margin: 0 0 10pt; }
h2 { font-size: 14pt; font-weight: 650; margin: 20pt 0 6pt; padding-bottom: 3pt; border-bottom: 0.75pt solid #e3e3e6; }
h3 { font-size: 11.5pt; font-weight: 650; margin: 14pt 0 4pt; }
h4 { font-size: 10pt; font-weight: 650; margin: 12pt 0 4pt; }
p, ul, ol { margin: 0 0 7pt; }
ul, ol { padding-left: 16pt; }
li { margin: 1.5pt 0; }
li > p { margin: 0; }
a { color: #b83c0c; text-decoration: none; }
strong { font-weight: 650; }
hr { border: 0; border-top: 0.75pt solid #e3e3e6; margin: 14pt 0; }
code { font-family: "Cascadia Mono", Consolas, "Courier New", monospace; font-size: 8.3pt; background: #ececee; border-radius: 2pt; padding: 0.5pt 2pt; }
pre { background: #f6f6f7; border: 0.75pt solid #e3e3e6; border-radius: 3pt; padding: 6pt 8pt; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: none; padding: 0; font-size: 8pt; }
blockquote { margin: 0 0 7pt; padding: 2pt 0 2pt 9pt; border-left: 2pt solid #e3e3e6; color: #5a5a62; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 9pt; font-size: 7.8pt; line-height: 1.35; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th, td { border: 0.5pt solid #d6d6da; padding: 2.5pt 4pt; vertical-align: top; overflow-wrap: break-word; hyphens: manual; }
th:not([align]), td:not([align]) { text-align: left; }
/* Columns aligned right in Markdown hold numbers; they do not wrap. */
th[align="right"], td[align="right"] { white-space: nowrap; }
th { background: #ececee; font-weight: 650; }
/* Words keep a column wide enough; only long code (paths, names) may break anywhere. */
td code, th code { font-size: 7.3pt; overflow-wrap: anywhere; }
img { display: block; max-width: 100%; max-height: 235mm; height: auto; margin: 6pt auto 9pt; break-inside: avoid; }
input[type="checkbox"] { margin: 0 4pt 0 0; vertical-align: -1pt; }
`;

const footer = (title) => `
<div style="width: 100%; font-family: 'Segoe UI', Arial, sans-serif; font-size: 7pt; color: #5a5a62; padding: 0 15mm; display: flex; justify-content: space-between;">
  <span>${escapeHtml(title)}</span>
  <span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span>
</div>`;

const requested = process.argv.slice(2).map((path) => resolve(root, path));
for (const path of requested)
  if (!existsSync(path) || !path.endsWith(".md")) {
    console.error(`Kein Markdown-Dokument: ${relative(root, path)}`);
    process.exit(1);
  }
const files = requested.length > 0 ? requested : collect(join(root, "docs"));

const work = mkdtempSync(join(tmpdir(), "studicompass-pdf-"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const file of files) {
    const { title, body } = render(file);
    const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${style}</style></head><body>${body}</body></html>`;
    const temporary = join(work, "document.html");
    writeFileSync(temporary, html);
    await page.goto(pathToFileURL(temporary).href, { waitUntil: "load" });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const missing = await page.evaluate(() =>
      [...document.images]
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.getAttribute("src")),
    );
    if (missing.length > 0)
      throw new Error(
        `${relative(root, file)}: Bild nicht geladen: ${missing.join(", ")}`,
      );
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: footer(title),
      tagged: true,
      outline: true,
    });
    writeFileSync(file.replace(/\.md$/, ".pdf"), normalize(pdf));
    console.log(`  ${relative(root, file).replace(/\.md$/, ".pdf")}`);
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
console.log(`${files.length} PDF-Dateien erzeugt.`);

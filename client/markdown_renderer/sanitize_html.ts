import { Fragment, type Tag } from "./html_render.ts";

// Elements whose mere presence executes code or embeds a foreign document.
const FORBIDDEN_ELEMENTS = new Set([
  "script",
  "iframe",
  "object",
  "embed",
  "base",
]);

// Attributes that carry a URL and could hold a javascript:/data: payload.
const URL_ATTRS = new Set([
  "href",
  "src",
  "xlink:href",
  "formaction",
  "action",
]);

const BROWSER_SCHEMES = new Set([
  "about",
  "blob",
  "chrome",
  "chrome-extension",
  "chrome-untrusted",
  "data",
  "devtools",
  "file",
  "filesystem",
  "javascript",
  "vbscript",
  "view-source",
]);

// Raster image data: URLs are only allowed as an <img> source. SVG stays
// blocked: an SVG document can carry script, and the sanitized tree may be
// rendered outside an <img>.
const DATA_IMAGE_URL = /^data:image\/(?!svg\+xml)[a-z0-9.+-]+[;,]/;

const stripControlChars = (url: string) =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: intentional — strip the control chars (0x00-0x1F) that browsers remove from URLs before scheme resolution, so obfuscated `java\tscript:` etc. cannot slip past the scheme check.
  url.replace(/[\t\n\r\x00-\x1f]/g, "");

function isSafeAttributeUrl(
  tagName: string,
  attr: string,
  value: string,
): boolean {
  if (tagName === "img" && attr === "src") {
    if (DATA_IMAGE_URL.test(stripControlChars(value))) {
      return true;
    }
  }
  return isSafeUrl(value, tagName === "a" && attr === "href");
}

export function isSafeUrl(url: string, allowApplicationLinks = false): boolean {
  const stripped = stripControlChars(url);
  const m = /^\s*([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(stripped);
  if (!m) {
    return true; // no scheme → relative/anchor/local
  }
  const scheme = m[1].toLowerCase();
  if (allowApplicationLinks) {
    return !BROWSER_SCHEMES.has(scheme);
  }
  return (
    scheme === "http" ||
    scheme === "https" ||
    scheme === "mailto" ||
    scheme === "tel"
  );
}

export function sanitizeTag(tag: Tag): Tag {
  if (typeof tag === "string") {
    return tag;
  }
  if (FORBIDDEN_ELEMENTS.has(tag.name.toLowerCase())) {
    return { name: Fragment, body: [] }; // drop element and contents
  }
  if (tag.attrs) {
    const cleaned: Record<string, string | undefined> = {};
    for (const [key, value] of Object.entries(tag.attrs)) {
      const k = key.toLowerCase();
      if (k.startsWith("on")) {
        continue; // event handler
      }
      if (
        URL_ATTRS.has(k) &&
        typeof value === "string" &&
        !isSafeAttributeUrl(tag.name.toLowerCase(), k, value)
      ) {
        continue; // unsafe URL scheme
      }
      cleaned[key] = value;
    }
    tag.attrs = cleaned;
  }
  if (Array.isArray(tag.body)) {
    tag.body = tag.body.map(sanitizeTag);
  }
  return tag;
}

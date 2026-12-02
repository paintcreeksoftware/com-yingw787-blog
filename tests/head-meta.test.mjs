import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const DIST = new URL("../dist/", import.meta.url).pathname;
const SITE = "https://blog.yingw787.com";

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "pagefind" ? [] : htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

function meta(html, property) {
  const match = html.match(
    new RegExp(`<meta property="${property}" content="([^"]*)"`)
  );
  return match?.[1];
}

function jsonLd(html) {
  return [
    ...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g),
  ].map(([, json]) => JSON.parse(json));
}

const pages = htmlFiles(DIST).map(file => ({
  name: "/" + relative(DIST, file),
  html: readFileSync(file, "utf8"),
}));

test("dist contains built pages", () => {
  assert.ok(pages.length > 0, "run `pnpm astro build` first");
});

test("every page emits one JSON-LD block matching its page type", () => {
  for (const { name, html } of pages) {
    const blocks = jsonLd(html);
    assert.equal(blocks.length, 1, `${name}: expected one JSON-LD block`);
    const [data] = blocks;
    assert.doesNotMatch(
      JSON.stringify(data),
      /undefined/,
      `${name}: JSON-LD contains "undefined"`
    );

    const published = meta(html, "article:published_time");
    if (published) {
      assert.equal(
        data["@type"],
        "BlogPosting",
        `${name}: post should be BlogPosting`
      );
      assert.equal(data.datePublished, published, `${name}: datePublished`);
      assert.ok(
        !Number.isNaN(Date.parse(data.datePublished)),
        `${name}: invalid date`
      );
    } else {
      assert.equal(
        data["@type"],
        "WebPage",
        `${name}: non-post should be WebPage`
      );
    }
  }
});

test("every page emits og:image and twitter:image pointing at a built image", () => {
  for (const { name, html } of pages) {
    const ogImage = meta(html, "og:image");
    assert.ok(ogImage, `${name}: missing og:image`);
    assert.equal(
      meta(html, "twitter:image"),
      ogImage,
      `${name}: twitter:image`
    );
    assert.ok(
      ogImage.startsWith(`${SITE}/`),
      `${name}: og:image must be absolute`
    );
    const file = join(DIST, new URL(ogImage).pathname);
    assert.ok(existsSync(file), `${name}: ${ogImage} is not in dist`);
  }
});

/* Vendor the Firebase browser ESM bundles into the Dioxus assets.
 *
 * Reuses the EXACT firebase version already in package.json (12.19.0) — the
 * prebuilt browser bundles that ship inside the npm package, not a CDN copy and
 * not a re-bundle. No bundler needed and no new dependency.
 *
 * One transform is required: firebase-auth.js imports firebase-app.js by
 * ABSOLUTE gstatic URL, which the app's CSP (`script-src 'self'`) blocks by
 * design. Rewriting that single specifier to a relative path keeps the code
 * byte-identical otherwise and keeps the CSP intact — preferable to adding
 * gstatic to script-src, which would weaken it.
 *
 *   node mega-rs/vendor-firebase.mjs
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");
const outDir = resolve(here, "crates/app/assets/js");
await mkdir(outDir, { recursive: true });

const version = JSON.parse(
  await readFile(resolve(repo, "node_modules/firebase/package.json"), "utf8")
).version;

// Matches any absolute gstatic firebasejs specifier, whatever the version.
const CDN = /https:\/\/www\.gstatic\.com\/firebasejs\/[^/]+\//g;

let total = 0;
for (const file of ["firebase-app.js", "firebase-auth.js"]) {
  const src = await readFile(resolve(repo, "node_modules/firebase", file), "utf8");
  const before = (src.match(CDN) || []).length;
  const out = src.replace(CDN, "./");
  const after = (out.match(CDN) || []).length;
  if (after !== 0) throw new Error(`${file}: ${after} absolute specifiers remain`);
  await writeFile(resolve(outDir, file), out, "utf8");
  total += before;
  console.log(`  ${file}: ${(out.length / 1024).toFixed(0)} kB, rewrote ${before} CDN specifier(s)`);
}

console.log(`vendored firebase ${version} -> ${outDir} (${total} rewrites)`);

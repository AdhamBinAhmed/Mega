/* Compile Tailwind for the Rust renderer using the project's EXISTING install.
 *
 * Uses postcss + @tailwindcss/postcss straight out of the repo's node_modules,
 * so the Tailwind version (4.2.4) and every token in app/globals.css are the
 * ones already in use. No new dependency, no separate config.
 *
 *   node mega-rs/build-tailwind.mjs
 *
 * Output: mega-rs/crates/app/assets/css/tailwind.css, which main.rs serves via
 * asset!() like any other stylesheet.
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const here = dirname(fileURLToPath(import.meta.url));
const input = resolve(here, "tailwind-input.css");
const output = resolve(here, "crates/app/assets/css/tailwind.css");

const css = await readFile(input, "utf8");
const result = await postcss([tailwind()]).process(css, {
  from: input,
  to: output,
});

await writeFile(output, result.css, "utf8");

const kb = (result.css.length / 1024).toFixed(1);
console.log(`wrote ${output} (${kb} kB)`);
for (const warning of result.warnings()) {
  console.warn(`warning: ${warning.toString()}`);
}

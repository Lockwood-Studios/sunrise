// Packages index.html into dist/, with Inter served from the site instead of Google Fonts.
// Usage: npm ci, then npm run build.
import { access, copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const inter = path.join(root, "node_modules/@fontsource-variable/inter");

const FONT_FACE =
  "@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;" +
  'src:url(./inter.woff2) format("woff2")}';

// The page as it ships: no Google Fonts links, Inter from ./inter.woff2, nothing else changed.
export function packagePage(html) {
  const page = html
    .replace(/^.*<link .*fonts\.(googleapis|gstatic)\.com.*\n/gm, "")
    .replace("<style>", () => `<style>${FONT_FACE}`);
  if (!page.includes(FONT_FACE)) {
    throw new Error("index.html has no <style> tag to add the Inter font to.");
  }
  const outside = page.match(/.*(?:https?:\/\/|\/\/fonts\.).*/);
  if (outside) {
    throw new Error(
      `index.html would load from another site: ${outside[0].trim()}\n` +
        "Put the file in this repository and have tools/build.mjs copy it into dist/.",
    );
  }
  return page;
}

export async function build(out) {
  await access(inter).catch(() => {
    throw new Error("The Inter font is not installed. Run npm ci, then npm run build again.");
  });
  const page = packagePage(await readFile(path.join(root, "index.html"), "utf8"));
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await writeFile(path.join(out, "index.html"), page);
  await copyFile(path.join(inter, "files/inter-latin-wght-normal.woff2"), path.join(out, "inter.woff2"));
  await copyFile(path.join(inter, "LICENSE"), path.join(out, "Inter-LICENSE.txt"));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(root, "dist");
  try {
    await build(out);
    console.log(`Built the site in ${out}: index.html, inter.woff2, Inter-LICENSE.txt`);
  } catch (error) {
    console.error(`Build failed. ${error.message}`);
    process.exitCode = 1;
  }
}

import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { build, packagePage } from "./build.mjs";

test("the built site is complete and loads nothing from another site", async (t) => {
  const out = await mkdtemp(path.join(tmpdir(), "sunrise-"));
  t.after(() => rm(out, { recursive: true, force: true }));
  await build(out);

  assert.deepEqual((await readdir(out)).sort(), ["Inter-LICENSE.txt", "index.html", "inter.woff2"]);
  assert.equal((await readFile(path.join(out, "inter.woff2"))).toString("latin1", 0, 4), "wOF2");
  assert.match(await readFile(path.join(out, "Inter-LICENSE.txt"), "utf8"), /SIL OPEN FONT LICENSE/i);

  const page = await readFile(path.join(out, "index.html"), "utf8");
  assert.match(page, /url\(\.\/inter\.woff2\)/);
  assert.doesNotMatch(page, /https?:\/\//);

  // Everything from the end of the styles on is the source page, untouched.
  const source = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const rest = (html) => html.slice(html.indexOf("</style>"));
  assert.equal(rest(page), rest(source));
});

test("a page that would load from another site is refused", () => {
  assert.throws(
    () => packagePage('<style></style>\n<script src="https://example.com/a.js"></script>\n'),
    /would load from another site.*example\.com/,
  );
});

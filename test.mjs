import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { billingGuide } from "./api.mjs";

const sample =
  "/**\n * Sum.\n * @param price Input.\n * @return Result.\n * @deprecated Use sum instead.\n */\npub fn total(int price) -> int {";
assert.match(billingGuide(sample), /Deprecated.*Use sum instead/);
assert.throws(
  () => billingGuide(sample.replace("@param", "@missing")),
  /Missing parameter/,
);

const server = createServer((req, res) => {
  const file = req.url === "/" ? "index.html" : req.url.slice(1);
  if (
    !/^(index.html|app.js|style.css|main.json|v0\.1\.0-dev.json)$/.test(file)
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    file.endsWith("js")
      ? "text/javascript"
      : file.endsWith("css")
        ? "text/css"
        : file.endsWith("html")
          ? "text/html"
          : "application/json",
  );
  res.end(readFileSync("dist/" + file));
});
server.listen(0, "127.0.0.1");
try {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || "msedge",
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(6000);
    page.on("pageerror", (err) => console.error(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 200));
    });
    const url =
      process.env.SITE || "http://127.0.0.1:" + server.address().port + "/";
    await page.goto(url);
    await page.waitForSelector("article pre button");
    for (const version of ["main", "v0.1.0-dev"]) {
      await page.selectOption("select", version);
      await page.waitForSelector('nav a[href="#/' + version + '/quickstart"]');
      for (const p of JSON.parse(readFileSync("dist/" + version + ".json"))) {
        await page.click('nav a[href="#/' + version + "/" + p.id + '"]');
        await page.waitForFunction(
          (title) => document.title.startsWith(title + " ·"),
          p.title,
        );
        assert(await page.locator("article h1").count());
        if (p.id === "language" && version === "main") {
          assert.equal(await page.locator("#calling-parmanu-from-c").count(), 1);
          assert.equal(await page.locator("#calling-c-from-parmanu").count(), 1);
          const imports = page.locator('article a[href$="/examples/ffi/imports.pr"]');
          assert.equal(await imports.count(), 2);
          assert.equal(await page.locator("#mixing-integers-and-doubles").count(), 1);
          const mixed = page.locator('article a[href$="/examples/ffi/mixed.pr"]');
          assert.equal(await mixed.count(), 1);
          const stack = page.locator('article a[href$="/examples/ffi/stack.pr"]');
          assert.equal(await stack.count(), 1);
          assert.equal(await page.locator("#borrowing-c-scalars").count(), 1);
          const loans = page.locator('article a[href$="/examples/ffi/loans.pr"]');
          assert.equal(await loans.count(), 1);
          assert.equal(await page.locator("#borrowing-fixed-c-buffers").count(), 1);
          const buffers = page.locator('article a[href$="/examples/ffi/buffers.pr"]');
          assert.equal(await buffers.count(), 1);
          assert.equal(await page.locator("#borrowing-dynamic-c-buffers").count(), 1);
          const slices = page.locator('article a[href$="/examples/ffi/slices.pr"]');
          assert.equal(await slices.count(), 1);
          assert.equal(await page.locator("#linking-a-c-program").count(), 1);
          assert.equal(await page.locator("#calling-c-from-parmanu-main").count(), 1);
          for (const id of ["linking-multiple-c-files", "linking-static-libraries", "configuring-the-linker"]) {
            assert.equal(await page.locator("#" + id).count(), 1);
          }
          assert.equal(await page.locator('article a[href$="/examples/ffi/multiple.pr"]').count(), 1);
          assert((await page.innerText("article")).includes("--link-dir . --link-lib measure"));
          assert.equal(await page.locator("#using-the-runtime-in-linked-programs").count(), 1);
          assert.equal(await page.locator('article a[href$="/examples/ffi/runtime.pr"]').count(), 1);
          assert((await page.innerText("article")).includes("योग: 52"));
          assert.equal(await page.locator('article a[href$="/examples/ffi/entry.pr"]').count(), 1);
          assert.equal(await page.locator('article a[href$="/tests/ffi/entry.c"]').count(), 2);
          for (const [section, source] of [
            ["linking-a-package-directory", "meter/main"],
            ["c-procedures", "procedures"],
            ["lending-integer-arrays-to-c", "arrays"],
          ]) {
            assert.equal(await page.locator("#" + section).count(), 1);
            const code = page.locator('article a[href$="/examples/ffi/' + source + '.pr"]');
            assert.equal(await code.count(), 1);
          }
          for (const helper of ["procedures", "arrays"]) {
            const code = page.locator('article a[href$="/tests/ffi/' + helper + '.c"]');
            assert.equal(await code.count(), 1);
          }
          assert((await page.innerText("article")).includes("--link tests/ffi/imports.c"));
          assert.equal(await page.locator('article a[href$="/tests/ffi/imports.c"]').count(), 1);
          for (const [section, example] of [
            ["borrowing-c-structs", "records"],
            ["passing-small-c-structs-by-value", "values"],
            ["returning-small-c-structs", "results"],
          ]) {
            assert.equal(await page.locator("#" + section).count(), 1);
            const link = page.locator('article a[href$="/examples/ffi/' + example + '.pr"]');
            assert.equal(await link.count(), 1);
          }
          assert((await page.innerText("article")).includes("16-parameter limit"));
          const example = page.locator('article a[href$="/examples/ffi/math.pr"]');
          assert.equal(await example.count(), 1);
          const guide = await page.innerText("article");
          for (const target of ["linux-x64-obj", "linux-arm64-obj", "windows-x64-obj"]) {
            assert(guide.includes(target));
          }
        }
        if (p.id === "ownership" && version === "main") {
          assert.equal(await page.locator("#conditional-branches").count(), 1);
          assert.equal(await page.locator("#arrays-and-slices").count(), 1);
          assert.equal(await page.locator("#range-bounds").count(), 1);
          for (const id of [
            "owned-object-fields",
            "partial-moves",
            "conditional-moves",
            "switch-ownership",
            "loop-ownership",
            "native-destructor-syntax-and-migration",
            "recursive-boxed-fields",
            "local-heap-ownership",
            "shared-local-ownership",
            "shared-fields",
            "weak-references",
            "atomic-shared-ownership",
            "atomic-weak-references",
            "scoped-native-tasks",
            "task-arguments",
            "worker-helper-calls",
            "nested-worker-payloads",
            "sharing-with-workers",
            "moving-into-workers",
            "integer-channels",
            "buffered-channels",
            "channel-payload-types",
            "blocking-operations-and-closure",
            "deferred-worker-shutdown",
            "cooperative-cancellation",
            "iterating-over-a-channel",
            "boxed-worker-payloads",
            "atomic-fields-in-workers",
            "a-fixed-worker-pool",
            "temporary-arguments",
            "returning-an-owned-field-by-reference",
          ]) {
            assert.equal(await page.locator("#" + id).count(), 1);
          }
          for (const example of [
            "field_returns",
            "owned_fields",
            "partial_moves",
            "conditional_moves",
            "switch_moves",
            "loop_moves",
            "destruction",
            "boxed",
            "heap",
            "shared",
            "shared_fields",
            "weak",
            "atomic",
            "atomic_weak",
            "tasks",
            "task_args",
            "task_helpers",
            "nested_workers",
            "task_shared",
            "task_move",
            "channels",
            "buffered",
            "typed_channels",
            "blocking",
            "task_shutdown",
            "cancellation",
            "channel_loop",
            "boxed_workers",
            "pending_moves",
            "worker_cleanup",
            "worker_methods",
            "worker_arc",
            "worker_weak",
            "worker_pool",
            "temporaries",
          ]) {
            const link = page.locator(
              'article a[href$="/examples/' + example + '.pr"]',
            );
            assert.equal(await link.count(), 1);
          }
        }
        if (p.id === "library") {
          const content = await page.innerText("article");
          assert.equal(content.includes("text.byte_len"), version === "main");
          assert.equal(content.includes("io.read_text"), version === "main");
          assert.equal(
            await page.locator("article h3").count(),
            version === "main" ? 11 : 0,
          );
          assert(!content.includes("io.store"));
          assert(content.includes("io.println"));
        }
        if (p.id === "api") {
          assert.equal(await page.locator("article tbody tr").count(), 2);
          assert.match(await page.innerText("article"), /Total with fees/);
          const command =
            version === "main" ? "parmanu doc" : "parmanu.ps1 doc";
          assert(
            (await page.innerText("article")).includes(
              command + " examples/shop --check",
            ),
          );
        }
      }
    }
    await page.fill("input", "Quickstart");
    await page.click(".results a");
    await page.waitForSelector("article pre button");
    await page.setViewportSize({ width: 375, height: 800 });
    await page.click(".mobile");
    await page.click('nav a[href$="/install"]');
    await page.waitForSelector(".notice");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.reload();
    await page.waitForSelector(".notice");
    assert.equal(await page.inputValue("select"), "v0.1.0-dev");
    console.log(
      "Passed 26 pages, search, version switching, mobile navigation and deep links",
    );
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}

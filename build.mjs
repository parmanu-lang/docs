import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { build } from "esbuild";
import { marked } from "marked";
import { billingGuide } from "./api.mjs";
import { libraryGuide } from "./library.mjs";

const versions = {
  main: "d7b8f581f26b2c79685e0b46c903cb3bf4ab9b85",
  "v0.1.0-dev": "v0.1.0-dev",
};
const pages = {
  quickstart: "Quickstart",
  install: "Installation",
  tutorial: "Your first function",
  language: "Language reference",
  ownership: "Ownership",
  packages: "Packages",
  library: "Standard library",
  style: "Code style",
  documentation: "ParmanuDoc",
  api: "Example API reference",
  status: "Feature support",
  bootstrap: "Bootstrapping",
  compiler: "Compiler design",
};
mkdirSync("dist", { recursive: true });
for (const [version, ref] of Object.entries(versions)) {
  const read = (file) =>
    execFileSync(
      "git",
      ["-C", process.env.PARMANU_ROOT || "../..", "show", ref + ":" + file],
      { encoding: "utf8" },
    ).replaceAll("\r", "");
  const root = "https://github.com/parmanu-lang/parmanu/blob/" + ref + "/";
  const link = (id) => "#/" + version + "/" + id;
  const hello = read("examples/hello.pr");
  const fence = "```";
  const dev = version === "main";
  const invoice = "examples/shop/services/billing/invoice.pr";
  const guides = {
    library: libraryGuide(
      read("native/expressions.pr"),
      dev ? read("examples/text.pr") : hello,
      read(dev ? "tests/text.txt" : "tests/hello.txt"),
      dev,
    ),
    api: billingGuide(read(invoice), dev),
    quickstart: `# Quickstart

Write your first Parmanu program and compile it to a native executable.

## 1. Get the compiler

${dev ? "This guide uses the development compiler. [Bootstrap from source](" + link("bootstrap") + ") and place the compiler on your PATH. For a prebuilt download, select **v0.1.0-dev** above." : "Download the archive for your host from [GitHub Releases](https://github.com/parmanu-lang/parmanu/releases/tag/v0.1.0-dev). Follow the [installation guide](" + link("install") + ") to verify the archive and set your PATH."}

${fence}sh
parmanu version
${fence}

## 2. Create hello.pr

Save the following as UTF-8 in an empty directory.

${fence}parmanu
${hello.trim()}
${fence}

## 3. Build and run

On Windows, open PowerShell in that directory.

${fence}powershell
parmanu build hello.pr -o hello.exe
.\\hello.exe
${fence}

On Linux, run these commands in a terminal.

${fence}sh
parmanu build hello.pr -o hello
./hello
${fence}

Both programs print **Answer: 42**. ${dev ? "For a temporary executable, use parmanu run hello.pr." : ""}

## Next steps

[Explore the function](${link("tutorial")}) or [check platform support](${link("status")}).`,
    tutorial: `# Your first function

Open hello.pr from the [quickstart](${link("quickstart")}). Execution begins in main. The import makes the standard output package available as io.

${fence}parmanu
${hello.trim()}
${fence}

## Parameters and results

The two parameters of add are integers. The arrow introduces the result type. The final expression supplies the result without an explicit return.

## Try it

Replace the arguments 20 and 22 with 8 and 5. Rebuild with a fresh output name and run it. The string interpolates the new value of answer, so you should see **Answer: 13**.

## Document your code

The comment above add describes its result. See [ParmanuDoc](${link("documentation")}) for documentation conventions.`,
  };
  const data = [];
  for (const [id, title] of Object.entries(pages)) {
    const source = guides[id] ?? read("docs/" + id + ".md");
    const html = marked.parse(source).replace(/href="([^"]+)"/g, (_, url) => {
      if (/^(https?:|#\/)/.test(url)) return _;
      const [path, anchor] = url.split("#");
      const key = path.replace(/^\.\//, "").replace(/\.md$/, "") || id;
      if (Object.hasOwn(pages, key))
        return 'href="' + link(key) + (anchor ? "/" + anchor : "") + '"';
      return 'href="' + new URL(url, root + "docs/").href + '"';
    });
    if (!html.includes("<h1>")) throw Error(id);
    data.push({
      id,
      title,
      html,
      source:
        root +
        (id === "library"
          ? "native/expressions.pr"
          : id === "api"
            ? invoice
            : guides[id]
              ? "examples/hello.pr"
              : "docs/" + id + ".md"),
    });
  }
  writeFileSync("dist/" + version + ".json", JSON.stringify(data));
}
for (const file of ["index.html", "style.css"])
  copyFileSync(file, "dist/" + file);
await build({
  entryPoints: ["app.ts"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
  define: { ngDevMode: "false" },
});

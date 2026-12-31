// Only explicit public entries are published. The compiler also uses
// private workspace operations that are not application APIs.
export function libraryGuide(source, example, output, development) {
  const sections = [
    "# Standard library",
    "Import a package by its path and call functions through the package name. The compiler provides both packages without a separate download.",
  ];
  const entries = new Map();
  if (development) {
    for (const match of source.matchAll(
      /\/\*\* @api ([^\n]+)\n([\s\S]*?)\*\//g,
    )) {
      const signature = match[1].trim();
      const name = signature.split("(")[0];
      const description = match[2].replace(/^\s*\* ?/gm, "").trim();
      if (!/^(text|io)\.\w+$/.test(name) || !description || entries.has(name)) {
        throw Error("Invalid or duplicate API entry " + name);
      }
      if (!source.includes('name == "' + name.split(".")[1] + '"')) {
        throw Error("Missing compiler handler for " + name);
      }
      entries.set(name, { signature, description });
    }
  }
  for (const pkg of ["text", "io"]) {
    sections.push("## std/" + pkg, '```parmanu\nimport "std/' + pkg + '"\n```');
    if (!development) {
      sections.push(
        pkg === "text"
          ? "Use `text.byte(value, index)` to read a UTF-8 byte and `text.slice(value, start, stop)` for a half-open range. Keep both offsets on scalar boundaries."
          : "Use `io.print(value)` for inline output, `io.println(value)` for a line and `io.eprintln(value)` for a diagnostic on standard error.",
      );
      continue;
    }
    if (pkg === "io") {
      sections.push(
        "File operations use UTF-8 paths of 1–4095 bytes without NUL. Handle FileError with catch or propagate it with ?. The value argument of the print functions accepts printable types.",
      );
    }
    const functions = [...entries].filter(([name]) =>
      name.startsWith(pkg + "."),
    );
    if (!functions.length) throw Error("No API entries for " + pkg);
    for (const [name, entry] of functions) {
      sections.push(
        "### " + name,
        "```parmanu\n" + entry.signature + "\n```",
        entry.description,
      );
    }
  }
  sections.push(
    "## Example",
    "```parmanu\n" + example.trim() + "\n```",
    "Expected output",
    "```text\n" + output.trim() + "\n```",
  );
  return sections.join("\n\n");
}

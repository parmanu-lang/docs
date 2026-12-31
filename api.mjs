// Read the documented top-level function in the billing tutorial.
// Fail the build if its signature or documentation no longer fits this example.
export function billingGuide(source) {
  const match = source.match(
    /\/\*\*([^]*?)\*\/\s*pub fn total\(([^)]*)\) -> int \{/,
  );
  if (!match) throw Error("Missing documented billing.total");
  const lines = match[1]
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s*/, ""))
    .filter(Boolean);
  const tag = (name) =>
    lines
      .find((line) => line.startsWith("@" + name + " "))
      ?.slice(name.length + 2);
  const params = match[2].split(", ").map((param) => {
    const [type, name] = param.split(" ");
    const description = tag("param " + name);
    if (!description)
      throw Error("Missing parameter documentation for " + name);
    return "| " + name + " | " + type + " | " + description + " |";
  });
  if (!tag("return")) throw Error("Missing result documentation");
  return [
    "# Example API reference",
    "This reference comes from the shop example's billing package. It illustrates how to document an exported function.",
    "## billing.total",
    tag("deprecated") ? "**Deprecated** · " + tag("deprecated") : "",
    "```parmanu\npub fn total(" + match[2] + ") -> int\n```",
    lines.filter((line) => !line.startsWith("@")).join(" "),
    "| Parameter | Type | Description |\n| --- | --- | --- |\n" +
      params.join("\n"),
    "**Returns** · " + tag("return"),
    "## Example",
    "```parmanu\nio.println(billing.total(20, 2))\n```",
    "Two units at 20 each plus the flat fee of 2 produce **42**. The private fee helper stays out of the public API.",
    "## Check the comments",
    "From the compiler checkout on Windows, run the following command in PowerShell.",
    "```powershell\n.\\parmanu.ps1 doc examples/shop --check\n```",
  ].join("\n\n");
}

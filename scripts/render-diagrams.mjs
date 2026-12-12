// Renders every PlantUML diagram under docs/ to an SVG next to its source.
// Needs Java and the PlantUML jar: path from PLANTUML_JAR, otherwise tools/plantuml.jar (not versioned).
// Diagrams other than sequence diagrams use the built-in layout "smetana", so Graphviz is not required.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const jar = process.env.PLANTUML_JAR ?? join(root, "tools", "plantuml.jar");

if (!existsSync(jar)) {
  console.error(
    `PlantUML nicht gefunden: ${jar}\n` +
      "Lade das Jar von https://plantuml.com/download (oder Maven Central, net.sourceforge.plantuml:plantuml)\n" +
      "nach tools/plantuml.jar oder setze PLANTUML_JAR.",
  );
  process.exit(1);
}

function collect(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return collect(path);
    // Files starting with "_" are includes (shared style), not diagrams.
    return name.endsWith(".puml") && !name.startsWith("_") ? [path] : [];
  });
}

const files = collect(join(root, "docs"));
execFileSync(
  "java",
  ["-jar", jar, "-tsvg", "-charset", "UTF-8", "-failfast2", ...files],
  { stdio: "inherit" },
);
console.log(
  `${files.length} Diagramme gerendert:\n` +
    files.map((file) => `  ${relative(root, file)}`).join("\n"),
);

import { categorizeFile } from "@/lib/analyzer/graph-builder";
import { FileMetric, ImportItem } from "@/types/analyzer";

/**
 * Universal source code parser for TypeScript, JavaScript, Python, Vue, and Svelte.
 */
export function parseSourceCode(filePath: string, content: string): FileMetric {
  const normalizedPath = filePath.replace(/\\/g, "/");
  const name = normalizedPath.split("/").pop() || "";
  const extMatch = name.match(/\.[^.]+$/);
  const extension = extMatch ? extMatch[0].toLowerCase() : "";
  const lines = content.split(/\r?\n/);
  const loc = lines.filter((l) => l.trim().length > 0).length;
  const sizeBytes = new Blob([content]).size;
  const category = categorizeFile(normalizedPath);

  const imports: ImportItem[] = [];
  const exports: string[] = [];
  const functions: string[] = [];

  // ==========================================
  // PYTHON PARSER (.py)
  // ==========================================
  if (extension === ".py") {
    // 1. from module import item1, item2
    const fromImportRegex = /^\s*from\s+([a-zA-Z0-9_.]+)\s+import\s+([a-zA-Z0-9_*, ]+)/gm;
    let match: RegExpExecArray | null;
    while ((match = fromImportRegex.exec(content)) !== null) {
      const source = match[1];
      const specifiers = match[2].split(",").map((s) => s.trim()).filter(Boolean);
      imports.push({
        source,
        specifiers,
        isInternal: true,
      });
    }

    // 2. import module
    const directImportRegex = /^\s*import\s+([a-zA-Z0-9_., ]+)/gm;
    while ((match = directImportRegex.exec(content)) !== null) {
      const items = match[1].split(",").map((s) => s.trim()).filter(Boolean);
      items.forEach((item) => {
        const parts = item.split(/\s+as\s+/);
        imports.push({
          source: parts[0].trim(),
          specifiers: [parts[parts.length - 1].trim()],
          isInternal: true,
        });
      });
    }

    // 3. Functions & Classes
    const defRegex = /^\s*def\s+([a-zA-Z0-9_]+)\s*\(/gm;
    while ((match = defRegex.exec(content)) !== null) {
      functions.push(match[1]);
      if (!match[1].startsWith("_")) exports.push(match[1]);
    }
    const classRegex = /^\s*class\s+([a-zA-Z0-9_]+)/gm;
    while ((match = classRegex.exec(content)) !== null) {
      exports.push(match[1]);
    }

    return {
      path: normalizedPath,
      name,
      extension,
      loc,
      sizeBytes,
      category,
      exports,
      imports,
      functions,
    };
  }

  // ==========================================
  // JAVASCRIPT / TYPESCRIPT / VUE / SVELTE
  // ==========================================
  let match: RegExpExecArray | null;

  // 1. ES Imports: import ... from "..."
  const importRegex =
    /import\s+(?:type\s+)?(?:([\w*\s{},$]+)\s+from\s+)?['"]([^'"]+)['"]/g;
  while ((match = importRegex.exec(content)) !== null) {
    const rawClause = match[1] ? match[1].trim() : "";
    const source = match[2];
    const isTypeOnly = match[0].startsWith("import type") || rawClause.startsWith("type ");

    const specifiers: string[] = [];
    if (rawClause) {
      const cleaned = rawClause
        .replace(/[{}]/g, "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      cleaned.forEach((item) => {
        const parts = item.split(/\s+as\s+/);
        specifiers.push(parts[0].trim());
      });
    }

    imports.push({
      source,
      specifiers,
      isInternal: source.startsWith(".") || source.startsWith("@/") || source.startsWith("~/"),
      isTypeOnly,
    });
  }

  // 2. Dynamic import("...")
  const dynamicImportRegex = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicImportRegex.exec(content)) !== null) {
    imports.push({
      source: match[1],
      specifiers: ["*dynamic*"],
      isInternal: match[1].startsWith(".") || match[1].startsWith("@/"),
    });
  }

  // 3. CommonJS require("...")
  const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = requireRegex.exec(content)) !== null) {
    imports.push({
      source: match[1],
      specifiers: ["*require*"],
      isInternal: match[1].startsWith(".") || match[1].startsWith("@/"),
    });
  }

  // 4. Exports
  const exportDeclRegex =
    /export\s+(?:default\s+)?(?:const|let|var|function|class|type|interface|enum)\s+([a-zA-Z0-9_$]+)/g;
  while ((match = exportDeclRegex.exec(content)) !== null) {
    exports.push(match[1]);
  }

  const exportDefaultRegex = /export\s+default\s+([a-zA-Z0-9_$]+)/g;
  while ((match = exportDefaultRegex.exec(content)) !== null) {
    if (!exports.includes(match[1]) && match[1] !== "function" && match[1] !== "class") {
      exports.push(`default (${match[1]})`);
    }
  }

  const exportClauseRegex = /export\s*\{([^}]+)\}/g;
  while ((match = exportClauseRegex.exec(content)) !== null) {
    const items = match[1].split(",").map((s) => s.trim()).filter(Boolean);
    items.forEach((item) => {
      const parts = item.split(/\s+as\s+/);
      const exp = parts[parts.length - 1].trim();
      if (!exports.includes(exp)) {
        exports.push(exp);
      }
    });
  }

  // 5. Functions
  const funcDeclRegex = /(?:async\s+)?function\s+([a-zA-Z0-9_$]+)\s*\(/g;
  while ((match = funcDeclRegex.exec(content)) !== null) {
    if (!functions.includes(match[1])) {
      functions.push(match[1]);
    }
  }

  const arrowFuncRegex =
    /(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z0-9_$]+)\s*=>/g;
  while ((match = arrowFuncRegex.exec(content)) !== null) {
    if (!functions.includes(match[1])) {
      functions.push(match[1]);
    }
  }

  return {
    path: normalizedPath,
    name,
    extension,
    loc,
    sizeBytes,
    category,
    exports,
    imports,
    functions,
  };
}

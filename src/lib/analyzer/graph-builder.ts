import {
  FileCategory,
  FileMetric,
  GraphNodeData,
  GraphEdgeData,
  AnalysisResult,
  AnalysisSummary,
  BlastRadiusResult,
  CircularDependency,
} from "@/types/analyzer";

export function categorizeFile(filePath: string): FileCategory {
  const normalized = filePath.replace(/\\/g, "/").toLowerCase();
  const baseName = normalized.split("/").pop() || "";

  if (
    normalized.includes("/api/") ||
    normalized.includes("/routes/") ||
    normalized.includes("/controllers/") ||
    normalized.includes("/services/") ||
    baseName.startsWith("route.") ||
    baseName.includes(".controller.") ||
    baseName.includes(".service.")
  ) {
    return "api";
  }
  if (
    baseName.startsWith("page.") ||
    baseName.startsWith("layout.") ||
    baseName.startsWith("template.") ||
    normalized.includes("/pages/") ||
    (normalized.includes("/app/") && (baseName.includes("page") || baseName.includes("layout")))
  ) {
    return "page";
  }
  if (
    normalized.includes("/hooks/") ||
    (baseName.startsWith("use") && (baseName.endsWith(".ts") || baseName.endsWith(".tsx") || baseName.endsWith(".js")))
  ) {
    return "hook";
  }
  if (
    normalized.includes("/components/") ||
    normalized.includes("/ui/") ||
    normalized.includes("/views/") ||
    baseName.endsWith(".tsx") ||
    baseName.endsWith(".jsx") ||
    baseName.endsWith(".vue") ||
    baseName.endsWith(".svelte")
  ) {
    return "component";
  }
  if (
    normalized.includes("/types/") ||
    normalized.includes("/interfaces/") ||
    baseName.includes(".types.") ||
    baseName.includes(".d.ts")
  ) {
    return "type";
  }
  if (
    baseName.includes("config.") ||
    baseName.includes(".config") ||
    baseName.startsWith("tsconfig") ||
    baseName === "package.json"
  ) {
    return "config";
  }
  if (
    baseName.endsWith(".css") ||
    baseName.endsWith(".scss") ||
    baseName.endsWith(".module.css")
  ) {
    return "style";
  }
  if (
    normalized.includes("/lib/") ||
    normalized.includes("/utils/") ||
    normalized.includes("/helpers/") ||
    normalized.includes("/common/") ||
    baseName.includes("util")
  ) {
    return "util";
  }

  return "other";
}

/**
 * Universal Import Resolver:
 * Resolves imports in JS, TS, Python, etc. across any project structure.
 */
export function resolveImportPath(
  source: string,
  importerPath: string,
  availablePaths: Set<string>
): string | null {
  const normalizedSource = source.replace(/\\/g, "/").trim();
  const normalizedImporter = importerPath.replace(/\\/g, "/");

  // If already directly in availablePaths
  if (availablePaths.has(normalizedSource)) return normalizedSource;

  const importerDirParts = normalizedImporter.split("/").slice(0, -1);

  // 1. Relative imports (./ or ../)
  if (normalizedSource.startsWith(".")) {
    const relativeParts = normalizedSource.split("/");
    const resolvedParts = [...importerDirParts];

    for (const part of relativeParts) {
      if (part === ".") continue;
      if (part === "..") {
        resolvedParts.pop();
      } else {
        resolvedParts.push(part);
      }
    }
    const targetBase = resolvedParts.join("/");
    const match = matchFileExtension(targetBase, availablePaths);
    if (match) return match;
  }

  // 2. Alias prefixes (@/, ~/)
  if (normalizedSource.startsWith("@/") || normalizedSource.startsWith("~/")) {
    const stripped = normalizedSource.replace(/^[@~]\//, "");
    const candidates = [
      stripped,
      `src/${stripped}`,
      `app/${stripped}`,
      `lib/${stripped}`,
    ];
    for (const c of candidates) {
      const match = matchFileExtension(c, availablePaths);
      if (match) return match;
    }
  }

  // 3. Root-relative or baseUrl imports (e.g. "components/button", "src/lib/utils", "services/auth")
  const directMatch = matchFileExtension(normalizedSource, availablePaths);
  if (directMatch) return directMatch;

  const srcPrefixMatch = matchFileExtension(`src/${normalizedSource}`, availablePaths);
  if (srcPrefixMatch) return srcPrefixMatch;

  // 4. Relative to importer directory even without ./ (common in Python or some bundlers)
  if (importerDirParts.length > 0) {
    const localCandidate = `${importerDirParts.join("/")}/${normalizedSource}`;
    const localMatch = matchFileExtension(localCandidate, availablePaths);
    if (localMatch) return localMatch;
  }

  // 5. Python module path: "services.auth" -> "services/auth.py"
  if (normalizedSource.includes(".") && !normalizedSource.startsWith(".")) {
    const pyPath = normalizedSource.replace(/\./g, "/");
    const pyMatch = matchFileExtension(pyPath, availablePaths);
    if (pyMatch) return pyMatch;
  }

  // 6. Fuzzy match: check if any file in availablePaths ends with the import target
  for (const p of availablePaths) {
    const withoutExt = p.replace(/\.[^/.]+$/, "");
    if (withoutExt === normalizedSource || withoutExt.endsWith(`/${normalizedSource}`)) {
      return p;
    }
  }

  return null;
}

function matchFileExtension(basePath: string, availablePaths: Set<string>): string | null {
  if (availablePaths.has(basePath)) return basePath;

  const extensions = [
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".py",
    ".mjs",
    ".cjs",
    ".json",
    ".vue",
    ".svelte",
    "/index.ts",
    "/index.tsx",
    "/index.js",
    "/index.jsx",
    "/__init__.py",
  ];

  for (const ext of extensions) {
    const candidate = `${basePath}${ext}`;
    if (availablePaths.has(candidate)) return candidate;
  }
  return null;
}

/**
 * Calculates Blast Radius (Transitive Downstream Dependents)
 */
export function computeBlastRadius(
  targetFile: string,
  transposedAdj: Map<string, string[]>,
  totalFiles: number
): BlastRadiusResult {
  const visited = new Set<string>();
  const depthLevels: Record<string, number> = {};
  const queue: { file: string; depth: number }[] = [];

  const directDependents = transposedAdj.get(targetFile) || [];
  for (const dep of directDependents) {
    visited.add(dep);
    depthLevels[dep] = 1;
    queue.push({ file: dep, depth: 1 });
  }

  while (queue.length > 0) {
    const { file, depth } = queue.shift()!;
    const nextFiles = transposedAdj.get(file) || [];
    for (const n of nextFiles) {
      if (!visited.has(n) && n !== targetFile) {
        visited.add(n);
        depthLevels[n] = depth + 1;
        queue.push({ file: n, depth: depth + 1 });
      }
    }
  }

  const affectedFiles = Array.from(visited);
  const score = totalFiles > 0 ? Math.round((affectedFiles.length / totalFiles) * 100) : 0;

  return {
    rootFile: targetFile,
    score,
    affectedFiles,
    downstreamCount: affectedFiles.length,
    directDependents,
    depthLevels,
  };
}

/**
 * Detects circular import dependencies using DFS
 */
export function detectCircularDependencies(
  adjacencyList: Map<string, string[]>
): CircularDependency[] {
  const visited = new Set<string>();
  const recStack = new Set<string>();
  const cycles: CircularDependency[] = [];
  const path: string[] = [];

  function dfs(node: string) {
    visited.add(node);
    recStack.add(node);
    path.push(node);

    const neighbors = adjacencyList.get(node) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        dfs(neighbor);
      } else if (recStack.has(neighbor)) {
        const cycleStartIndex = path.indexOf(neighbor);
        if (cycleStartIndex !== -1) {
          const cyclePath = path.slice(cycleStartIndex).concat(neighbor);
          cycles.push({ cycle: cyclePath });
        }
      }
    }

    path.pop();
    recStack.delete(node);
  }

  for (const node of adjacencyList.keys()) {
    if (!visited.has(node)) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Builds the complete Codebase Dependency Graph
 */
export function buildCodebaseGraph(
  projectName: string,
  files: FileMetric[],
  fileContents?: Record<string, string>
): AnalysisResult {
  const availablePaths = new Set(files.map((f) => f.path));
  const fileMap: Record<string, FileMetric> = {};
  files.forEach((f) => {
    fileMap[f.path] = f;
  });

  const adj = new Map<string, string[]>();
  const transposedAdj = new Map<string, string[]>();

  files.forEach((f) => {
    adj.set(f.path, []);
    transposedAdj.set(f.path, []);
  });

  const edges: GraphEdgeData[] = [];
  const externalPkgs = new Set<string>();

  files.forEach((file) => {
    file.imports.forEach((imp) => {
      const resolved = resolveImportPath(imp.source, file.path, availablePaths);
      if (resolved && resolved !== file.path) {
        imp.resolvedPath = resolved;
        imp.isInternal = true;

        adj.get(file.path)?.push(resolved);
        transposedAdj.get(resolved)?.push(file.path);

        const edgeId = `${file.path}->${resolved}`;
        if (!edges.some((e) => e.id === edgeId)) {
          edges.push({
            id: edgeId,
            source: file.path,
            target: resolved,
            specifiers: imp.specifiers,
            isTypeOnly: imp.isTypeOnly,
          });
        }
      } else if (!imp.source.startsWith(".")) {
        externalPkgs.add(imp.source.split("/")[0]);
      }
    });
  });

  // Cycle detection
  const cycles = detectCircularDependencies(adj);
  const cycleEdges = new Set<string>();
  cycles.forEach((c) => {
    for (let i = 0; i < c.cycle.length - 1; i++) {
      cycleEdges.add(`${c.cycle[i]}->${c.cycle[i + 1]}`);
    }
  });

  edges.forEach((edge) => {
    if (cycleEdges.has(edge.id)) {
      edge.isCycle = true;
    }
  });

  const totalFiles = files.length;
  const categoriesCount: Record<FileCategory, number> = {
    component: 0,
    page: 0,
    hook: 0,
    api: 0,
    util: 0,
    type: 0,
    config: 0,
    style: 0,
    other: 0,
  };

  const orphanFiles: string[] = [];
  const blastScores: { path: string; blastScore: number; dependentCount: number }[] = [];

  const nodes: GraphNodeData[] = files.map((file) => {
    const inDeps = transposedAdj.get(file.path) || [];
    const outDeps = adj.get(file.path) || [];
    const blast = computeBlastRadius(file.path, transposedAdj, totalFiles);

    categoriesCount[file.category] = (categoriesCount[file.category] || 0) + 1;

    if (inDeps.length === 0 && outDeps.length === 0) {
      orphanFiles.push(file.path);
    }

    blastScores.push({
      path: file.path,
      blastScore: blast.score,
      dependentCount: blast.downstreamCount,
    });

    return {
      id: file.path,
      label: file.name,
      fullPath: file.path,
      category: file.category,
      loc: file.loc,
      exportsCount: file.exports.length,
      inDegree: inDeps.length,
      outDegree: outDeps.length,
      blastRadiusScore: blast.score,
      functions: file.functions,
      exports: file.exports,
    };
  });

  blastScores.sort((a, b) => b.blastScore - a.blastScore);

  const summary: AnalysisSummary = {
    projectName,
    totalFiles,
    totalLOC: files.reduce((acc, f) => acc + f.loc, 0),
    totalEdges: edges.length,
    externalPackages: Array.from(externalPkgs),
    categories: categoriesCount,
    orphanFiles,
    circularDependencies: cycles,
    highestImpactFiles: blastScores.slice(0, 10),
  };

  return {
    nodes,
    edges,
    fileMap,
    summary,
    fileContents,
  };
}

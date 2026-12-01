import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { parseSourceCode } from "@/lib/parser/universal-parser";
import { buildCodebaseGraph } from "@/lib/analyzer/graph-builder";
import { FileMetric } from "@/types/analyzer";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "out",
  ".turbo",
  ".cache",
  "coverage",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
]);

function walkDirectory(
  currentDir: string,
  rootDir: string,
  filesList: { fullPath: string; relPath: string }[]
) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".env.local" && entry.name !== ".env") {
      if (entry.isDirectory()) continue;
    }
    if (IGNORED_DIRS.has(entry.name)) continue;

    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkDirectory(fullPath, rootDir, filesList);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (ALLOWED_EXTENSIONS.has(ext)) {
        const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
        filesList.push({ fullPath, relPath });
      }
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dirPath } = body;

    if (!dirPath || typeof dirPath !== "string") {
      return NextResponse.json(
        { error: "A valid directory path (dirPath) is required." },
        { status: 400 }
      );
    }

    const resolvedDir = path.resolve(dirPath);
    if (!fs.existsSync(resolvedDir)) {
      return NextResponse.json(
        { error: `Directory does not exist: ${resolvedDir}` },
        { status: 404 }
      );
    }

    const stat = fs.statSync(resolvedDir);
    if (!stat.isDirectory()) {
      return NextResponse.json(
        { error: `Specified path is not a directory: ${resolvedDir}` },
        { status: 400 }
      );
    }

    const rawFiles: { fullPath: string; relPath: string }[] = [];
    walkDirectory(resolvedDir, resolvedDir, rawFiles);

    const fileMetrics: FileMetric[] = [];
    const fileContents: Record<string, string> = {};

    for (const file of rawFiles) {
      try {
        const content = fs.readFileSync(file.fullPath, "utf-8");
        fileContents[file.relPath] = content;
        const metric = parseSourceCode(file.relPath, content);
        fileMetrics.push(metric);
      } catch (err) {
        console.warn(`Could not read/parse ${file.fullPath}:`, err);
      }
    }

    const projectName = path.basename(resolvedDir);
    const graphData = buildCodebaseGraph(projectName, fileMetrics, fileContents);

    return NextResponse.json({
      success: true,
      data: graphData,
    });
  } catch (error: any) {
    console.error("Error scanning local project:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to scan local project." },
      { status: 500 }
    );
  }
}

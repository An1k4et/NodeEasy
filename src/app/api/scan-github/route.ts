import { NextRequest, NextResponse } from "next/server";
import { parseSourceCode } from "@/lib/parser/universal-parser";
import { buildCodebaseGraph } from "@/lib/analyzer/graph-builder";
import { FileMetric } from "@/types/analyzer";

const ALLOWED_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs"];
const IGNORED_PATHS = ["node_modules/", ".git/", "dist/", "build/", ".next/"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let { repoUrl } = body;

    if (!repoUrl) {
      return NextResponse.json({ error: "Repository URL is required" }, { status: 400 });
    }

    // Clean URL into owner/repo format
    repoUrl = repoUrl.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    const parts = repoUrl.split("/");
    if (parts.length < 2) {
      return NextResponse.json(
        { error: "Invalid GitHub repository format. Use 'owner/repo' or full GitHub URL." },
        { status: 400 }
      );
    }

    const owner = parts[0];
    const repo = parts[1];

    // Fetch repository default branch info
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: {
        "User-Agent": "NodeEasy-Cartograph-App",
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!repoRes.ok) {
      return NextResponse.json(
        { error: `GitHub repository not found or rate-limited: ${owner}/${repo}` },
        { status: repoRes.status }
      );
    }

    const repoData = await repoRes.json();
    const defaultBranch = repoData.default_branch || "main";

    // Fetch recursive tree
    const treeRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
      {
        headers: {
          "User-Agent": "NodeEasy-Cartograph-App",
          Accept: "application/vnd.github.v3+json",
        },
      }
    );

    if (!treeRes.ok) {
      return NextResponse.json(
        { error: "Failed to fetch repository tree from GitHub" },
        { status: treeRes.status }
      );
    }

    const treeData = await treeRes.json();
    const allFiles: { path: string; size: number }[] = treeData.tree || [];

    // Filter relevant code files (limit to top 100 files for public API performance)
    const targetFiles = allFiles
      .filter((item: any) => {
        if (item.type !== "blob") return false;
        const p = item.path;
        if (IGNORED_PATHS.some((ignored) => p.startsWith(ignored) || p.includes("/" + ignored))) return false;
        return ALLOWED_EXTENSIONS.some((ext) => p.endsWith(ext));
      })
      .slice(0, 80);

    const fileMetrics: FileMetric[] = [];
    const fileContents: Record<string, string> = {};

    // Fetch file contents in parallel batches of 10
    const batchSize = 10;
    for (let i = 0; i < targetFiles.length; i += batchSize) {
      const batch = targetFiles.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (file) => {
          try {
            const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/${file.path}`;
            const res = await fetch(rawUrl, {
              headers: { "User-Agent": "NodeEasy-Cartograph-App" },
            });
            if (res.ok) {
              const content = await res.text();
              fileContents[file.path] = content;
              const metric = parseSourceCode(file.path, content);
              fileMetrics.push(metric);
            }
          } catch (e) {
            console.warn(`Failed to fetch file content for ${file.path}:`, e);
          }
        })
      );
    }

    const graphData = buildCodebaseGraph(repo, fileMetrics, fileContents);

    return NextResponse.json({
      success: true,
      data: graphData,
    });
  } catch (err: any) {
    console.error("Error in scan-github route:", err);
    return NextResponse.json({ error: err?.message || "Failed to analyze GitHub repo" }, { status: 500 });
  }
}

"use client";

import React, { useState } from "react";
import {
  X,
  FolderOpen,
  GitBranch,
  HardDrive,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { parseSourceCode } from "@/lib/parser/universal-parser";
import { buildCodebaseGraph } from "@/lib/analyzer/graph-builder";
import { AnalysisResult, FileMetric } from "@/types/analyzer";

interface ScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
}

export default function ScanModal({
  isOpen,
  onClose,
  onAnalysisComplete,
}: ScanModalProps) {
  const [activeTab, setActiveTab] = useState<"local" | "github">("local");
  const [localPath, setLocalPath] = useState("d:/Aniket/Project/NodeEasy");
  const [githubUrl, setGithubUrl] = useState("vercel/swr");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // 1. Scan Local Filesystem using server API route
  const handleScanLocalPath = async () => {
    if (!localPath.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scan-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dirPath: localPath.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to scan directory");
      }

      onAnalysisComplete(json.data);
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to scan local project");
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Scan Local Folder directly via HTML5 File System Access API
  const handlePickDirectory = async () => {
    if (!("showDirectoryPicker" in window)) {
      setError("Directory Picker is not supported in this browser. Please use the Local Path input above.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      // @ts-ignore
      const dirHandle = await window.showDirectoryPicker();
      const files: FileMetric[] = [];
      const fileContents: Record<string, string> = {};

      const IGNORED = new Set(["node_modules", ".git", ".next", "dist", "build"]);
      const ALLOWED_EXTS = [".ts", ".tsx", ".js", ".jsx", ".mjs"];

      async function scanHandle(handle: any, currentPath = "") {
        for await (const entry of handle.values()) {
          if (IGNORED.has(entry.name)) continue;
          const entryPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;

          if (entry.kind === "directory") {
            await scanHandle(entry, entryPath);
          } else if (entry.kind === "file") {
            const hasAllowedExt = ALLOWED_EXTS.some((ext) => entry.name.endsWith(ext));
            if (hasAllowedExt) {
              const file = await entry.getFile();
              const text = await file.text();
              fileContents[entryPath] = text;
              const metric = parseSourceCode(entryPath, text);
              files.push(metric);
            }
          }
        }
      }

      await scanHandle(dirHandle);

      if (files.length === 0) {
        throw new Error("No TypeScript/JavaScript files found in selected directory.");
      }

      const graphData = buildCodebaseGraph(dirHandle.name, files, fileContents);
      onAnalysisComplete(graphData);
      onClose();
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setError(err.message || "Failed to read folder");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Scan GitHub Repo
  const handleScanGithub = async () => {
    if (!githubUrl.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/scan-github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl: githubUrl.trim() }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch GitHub repository");
      }

      onAnalysisComplete(json.data);
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to analyze GitHub repository");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0F1117] border border-[#232733] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#232733] flex items-center justify-between bg-[#0B0E14]">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-100">
              Select Project to Analyze
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#1A1D27] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ingestion Type Tabs */}
        <div className="flex border-b border-[#232733] bg-[#0E1118] text-xs font-medium">
          <button
            onClick={() => setActiveTab("local")}
            className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === "local"
                ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            Local Project (+1 Feature)
          </button>
          <button
            onClick={() => setActiveTab("github")}
            className={`flex-1 py-3 flex items-center justify-center gap-2 border-b-2 transition-colors ${
              activeTab === "github"
                ? "border-cyan-400 text-cyan-400 bg-cyan-500/5"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <GitBranch className="w-4 h-4" />
            GitHub Repository
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === "local" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Local Directory Absolute Path:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={localPath}
                    onChange={(e) => setLocalPath(e.target.value)}
                    placeholder="e.g. D:/MyProject or C:/Users/.../app"
                    className="flex-1 bg-[#090B10] border border-[#232733] rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 font-mono"
                  />
                  <button
                    onClick={handleScanLocalPath}
                    disabled={isLoading || !localPath.trim()}
                    className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    Scan Path
                  </button>
                </div>
              </div>

              <div className="relative flex items-center justify-center my-3">
                <div className="border-t border-[#232733] w-full" />
                <span className="bg-[#0F1117] px-2 text-[11px] text-slate-500 uppercase tracking-wider absolute">
                  or choose folder
                </span>
              </div>

              <button
                onClick={handlePickDirectory}
                disabled={isLoading}
                className="w-full py-4 border-2 border-dashed border-[#2D3344] hover:border-cyan-500/50 rounded-xl bg-[#141721] hover:bg-[#181C28] flex flex-col items-center justify-center gap-2 transition-all group cursor-pointer"
              >
                <FolderOpen className="w-8 h-8 text-cyan-400 group-hover:scale-110 transition-transform" />
                <div className="text-center">
                  <span className="text-xs font-medium text-slate-200 block">
                    Pick Local Folder via Browser
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Works offline directly from your device
                  </span>
                </div>
              </button>
            </div>
          )}

          {activeTab === "github" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  GitHub Repository:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="e.g. vercel/swr or https://github.com/facebook/react"
                    className="flex-1 bg-[#090B10] border border-[#232733] rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 font-mono"
                  />
                  <button
                    onClick={handleScanGithub}
                    disabled={isLoading || !githubUrl.trim()}
                    className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    Analyze
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Enter any public GitHub repository. Top code files and imports will be parsed deterministically.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

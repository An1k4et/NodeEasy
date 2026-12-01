"use client";

import React, { useState } from "react";
import {
  X,
  FolderOpen,
  GitBranch,
  Loader2,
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

  const handlePickDirectory = async () => {
    if (!("showDirectoryPicker" in window)) {
      setError(
        "Directory Picker is unavailable in this browser. Enter a local path above instead."
      );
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
      const ALLOWED_EXTS = [".ts", ".tsx", ".js", ".jsx", ".py", ".mjs"];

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
              files.push(parseSourceCode(entryPath, text));
            }
          }
        }
      }

      await scanHandle(dirHandle);

      if (files.length === 0) {
        throw new Error("No supported source files found in selected directory.");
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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[#121214] border border-[#27272A] rounded-[8px] w-full max-w-lg shadow-[0_24px_64px_rgba(0,0,0,0.7)] overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#27272A] flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-[#F4F4F5]">
            Open codebase
          </h3>
          <button
            onClick={onClose}
            className="btn-tactile p-1 rounded-[4px] text-[#71717A] hover:text-[#F4F4F5] hover:bg-[#1F1F23]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source Tabs */}
        <div className="flex border-b border-[#27272A] px-4 gap-4 text-[12px] font-medium">
          <button
            onClick={() => setActiveTab("local")}
            className={`relative py-2.5 flex items-center gap-1.5 transition-colors ${
              activeTab === "local"
                ? "text-[#F4F4F5]"
                : "text-[#71717A] hover:text-[#E4E4E7]"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Local directory</span>
            {activeTab === "local" && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#38BDF8]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("github")}
            className={`relative py-2.5 flex items-center gap-1.5 transition-colors ${
              activeTab === "github"
                ? "text-[#F4F4F5]"
                : "text-[#71717A] hover:text-[#E4E4E7]"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>GitHub repository</span>
            {activeTab === "github" && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#38BDF8]" />
            )}
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-[6px] bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-start gap-2.5 text-[12px] text-[#FCA5A5]">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#EF4444] mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === "local" && (
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#A1A1AA] mb-1.5">
                  Directory path
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={localPath}
                    onChange={(e) => setLocalPath(e.target.value)}
                    placeholder="D:/Projects/my-app"
                    className="flex-1 bg-[#0B0B0C] border border-[#27272A] rounded-[4px] px-3 py-1.5 text-[12px] text-[#F4F4F5] placeholder-[#52525B] focus:outline-none focus:border-[#38BDF8] font-mono"
                  />
                  <button
                    onClick={handleScanLocalPath}
                    disabled={isLoading || !localPath.trim()}
                    className="btn-tactile px-3.5 py-1.5 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0B0B0C] font-medium text-[12px] rounded-[4px] disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Scan path</span>
                  </button>
                </div>
              </div>

              <div className="relative flex items-center justify-center py-1">
                <div className="border-t border-[#27272A] w-full" />
                <span className="bg-[#121214] px-2.5 text-[11px] text-[#71717A] absolute">
                  or
                </span>
              </div>

              <button
                onClick={handlePickDirectory}
                disabled={isLoading}
                className="btn-tactile w-full py-4 border border-dashed border-[#3F3F46] hover:border-[#38BDF8] rounded-[6px] bg-[#141416] hover:bg-[#18181B] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-5 h-5 text-[#38BDF8]" />
                <span className="text-[12px] font-medium text-[#F4F4F5]">
                  Choose local folder in browser
                </span>
                <span className="text-[11px] text-[#71717A]">
                  Parses files locally without uploading source code
                </span>
              </button>
            </div>
          )}

          {activeTab === "github" && (
            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#A1A1AA] mb-1.5">
                  Repository slug or URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="owner/repository"
                    className="flex-1 bg-[#0B0B0C] border border-[#27272A] rounded-[4px] px-3 py-1.5 text-[12px] text-[#F4F4F5] placeholder-[#52525B] focus:outline-none focus:border-[#38BDF8] font-mono"
                  />
                  <button
                    onClick={handleScanGithub}
                    disabled={isLoading || !githubUrl.trim()}
                    className="btn-tactile px-3.5 py-1.5 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0B0B0C] font-medium text-[12px] rounded-[4px] disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Analyze</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#71717A] mt-2">
                  Parses public GitHub repositories deterministically via tree inspection.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

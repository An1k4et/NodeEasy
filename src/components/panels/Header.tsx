"use client";

import React from "react";
import {
  Compass,
  FolderOpen,
  GitBranch,
  Layers,
  AlertTriangle,
  RotateCw,
  Search,
} from "lucide-react";
import { AnalysisSummary } from "@/types/analyzer";

interface HeaderProps {
  summary: AnalysisSummary | null;
  onOpenScanModal: () => void;
  onRescan: () => void;
  isLoading: boolean;
}

export default function Header({
  summary,
  onOpenScanModal,
  onRescan,
  isLoading,
}: HeaderProps) {
  const cyclesCount = summary?.circularDependencies.length || 0;

  return (
    <header className="h-14 bg-[#0B0D13] border-b border-[#232733] px-4 flex items-center justify-between z-30 select-none">
      {/* Brand & Active Project */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Compass className="w-5 h-5 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black tracking-tight text-slate-100">
                NodeEasy
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Cartograph UI
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono leading-none">
              Codebase Intelligence & Dependency Mapper
            </p>
          </div>
        </div>

        {summary && (
          <div className="hidden md:flex items-center gap-2 pl-3 ml-3 border-l border-[#232733]">
            <span className="px-2 py-1 rounded-md bg-[#141721] border border-[#232733] text-xs font-mono text-cyan-300 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
              {summary.projectName}
            </span>
          </div>
        )}
      </div>

      {/* Center Statistics Pills */}
      {summary && (
        <div className="hidden lg:flex items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#12151E] border border-[#232733] text-slate-300">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>{summary.totalFiles} files</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#12151E] border border-[#232733] text-slate-300">
            <span>{summary.totalLOC.toLocaleString()} LOC</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#12151E] border border-[#232733] text-slate-300">
            <span>{summary.totalEdges} dependencies</span>
          </div>

          {cyclesCount > 0 ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{cyclesCount} cyclic loop{cyclesCount > 1 ? "s" : ""}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <span>0 cycles</span>
            </div>
          )}
        </div>
      )}

      {/* Right Action Buttons */}
      <div className="flex items-center gap-2">
        {summary && (
          <button
            onClick={onRescan}
            disabled={isLoading}
            className="p-2 rounded-lg bg-[#141721] hover:bg-[#1A1D27] border border-[#232733] text-slate-300 hover:text-cyan-400 transition-colors"
            title="Re-scan active project"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
          </button>
        )}

        <button
          onClick={onOpenScanModal}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs rounded-lg shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Scan Project</span>
        </button>
      </div>
    </header>
  );
}

"use client";

import React from "react";
import { FolderOpen, AlertTriangle, RotateCw } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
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
    <header className="h-12 bg-[#121214] border-b border-[#27272A] px-4 flex items-center justify-between gap-4 z-30 select-none">
      {/* Brand & Project */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <BrandMark className="w-5 h-5" />
          <span className="text-[14px] font-semibold tracking-[-0.015em] text-[#F4F4F5]">
            NodeEasy
          </span>
        </div>

        {summary && (
          <>
            <span className="h-3.5 w-[1px] bg-[#27272A] shrink-0" />
            <span className="text-[12px] font-mono text-[#A1A1AA] truncate">
              {summary.projectName}
            </span>
          </>
        )}
      </div>

      {/* Tabular Project Metrics */}
      {summary && (
        <div className="hidden lg:flex items-center gap-3.5 text-[12px] font-mono tabular-nums text-[#71717A]">
          <span>
            <strong className="font-medium text-[#E4E4E7]">
              {summary.totalFiles}
            </strong>{" "}
            files
          </span>
          <span className="text-[#27272A]">/</span>
          <span>
            <strong className="font-medium text-[#E4E4E7]">
              {summary.totalLOC.toLocaleString()}
            </strong>{" "}
            lines
          </span>
          <span className="text-[#27272A]">/</span>
          <span>
            <strong className="font-medium text-[#E4E4E7]">
              {summary.totalEdges}
            </strong>{" "}
            edges
          </span>
          <span className="text-[#27272A]">/</span>
          {cyclesCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-[#EF4444] font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              {cyclesCount} cycle{cyclesCount === 1 ? "" : "s"}
            </span>
          ) : (
            <span className="text-[#10B981]">0 cycles</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {summary && (
          <button
            onClick={onRescan}
            disabled={isLoading}
            className="btn-tactile p-1.5 rounded-[4px] bg-[#18181B] hover:bg-[#1F1F23] border border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA] hover:text-[#F4F4F5]"
            title="Re-scan active project"
            aria-label="Re-scan active project"
          >
            <RotateCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#38BDF8]" : ""}`}
            />
          </button>
        )}

        <button
          onClick={onOpenScanModal}
          className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0B0B0C] font-medium text-[12px] rounded-[4px] cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>Open project</span>
        </button>
      </div>
    </header>
  );
}

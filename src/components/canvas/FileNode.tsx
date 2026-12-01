"use client";

import React, { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import {
  Component,
  FileCode,
  Globe,
  Radio,
  Server,
  Wrench,
  Layers,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { FileCategory, GraphNodeData } from "@/types/analyzer";

const categoryConfig: Record<
  FileCategory,
  { label: string; bg: string; text: string; border: string; icon: any }
> = {
  component: {
    label: "Component",
    bg: "bg-cyan-500/10",
    text: "text-cyan-400",
    border: "border-cyan-500/30",
    icon: Component,
  },
  page: {
    label: "Page",
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    border: "border-blue-500/30",
    icon: Globe,
  },
  hook: {
    label: "Hook",
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    icon: Radio,
  },
  api: {
    label: "API / Server",
    bg: "bg-purple-500/10",
    text: "text-purple-400",
    border: "border-purple-500/30",
    icon: Server,
  },
  util: {
    label: "Util / Lib",
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    border: "border-amber-500/30",
    icon: Wrench,
  },
  type: {
    label: "Types",
    bg: "bg-indigo-500/10",
    text: "text-indigo-400",
    border: "border-indigo-500/30",
    icon: Layers,
  },
  config: {
    label: "Config",
    bg: "bg-zinc-500/10",
    text: "text-zinc-400",
    border: "border-zinc-500/30",
    icon: FileCode,
  },
  style: {
    label: "Style",
    bg: "bg-pink-500/10",
    text: "text-pink-400",
    border: "border-pink-500/30",
    icon: Sparkles,
  },
  other: {
    label: "File",
    bg: "bg-slate-500/10",
    text: "text-slate-400",
    border: "border-slate-500/30",
    icon: FileCode,
  },
};

function FileNode({ data, selected }: NodeProps) {
  const nodeData = data as unknown as GraphNodeData;
  const config = categoryConfig[nodeData.category] || categoryConfig.other;
  const Icon = config.icon;

  const blastScore = nodeData.blastRadiusScore || 0;
  let blastBadgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  if (blastScore > 40) {
    blastBadgeClass = "bg-rose-500/10 text-rose-400 border-rose-500/30";
  } else if (blastScore > 15) {
    blastBadgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }

  return (
    <div
      className={`relative w-[260px] rounded-xl border transition-all duration-200 shadow-lg group cursor-pointer ${
        selected
          ? "border-cyan-400 bg-surface-raised shadow-cyan-500/20 ring-2 ring-cyan-500/30"
          : nodeData.isBlastAffected
          ? "border-rose-500/80 bg-rose-950/20 shadow-rose-500/20 ring-1 ring-rose-500/50"
          : nodeData.isHighlighted
          ? "border-cyan-500/60 bg-surface-raised shadow-cyan-500/10"
          : "border-[#232733] bg-[#0F1117] hover:border-[#384054] hover:bg-[#141720]"
      }`}
    >
      {/* Handles for connections */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-[#475569] !border-2 !border-[#0F1117] transition-colors group-hover:!bg-cyan-400"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-2.5 !h-2.5 !bg-[#475569] !border-2 !border-[#0F1117] transition-colors group-hover:!bg-cyan-400"
      />

      <div className="p-3">
        {/* Top Header: Category & Blast badge */}
        <div className="flex items-center justify-between gap-1 mb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${config.bg} ${config.text} ${config.border}`}
          >
            <Icon className="w-3 h-3" />
            {config.label}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border ${blastBadgeClass}`}
            title={`Blast Radius: ${blastScore}% of codebase affected`}
          >
            {blastScore > 35 && <AlertTriangle className="w-2.5 h-2.5" />}
            {blastScore}% blast
          </span>
        </div>

        {/* File Name & Path */}
        <div className="mb-2">
          <h4 className="text-sm font-semibold text-slate-100 truncate group-hover:text-cyan-300 transition-colors">
            {nodeData.label}
          </h4>
          <p className="text-[11px] text-slate-400 truncate font-mono">
            {nodeData.fullPath}
          </p>
        </div>

        {/* Bottom stats row */}
        <div className="flex items-center justify-between pt-2 border-t border-[#1F2432] text-[11px] text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <span>{nodeData.loc} LOC</span>
            <span>•</span>
            <span>{nodeData.exportsCount} exp</span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px]">
            <span
              className="text-cyan-400"
              title={`Imported by ${nodeData.inDegree} files (Dependents)`}
            >
              ↓{nodeData.inDegree}
            </span>
            <span
              className="text-blue-400"
              title={`Imports ${nodeData.outDegree} files (Dependencies)`}
            >
              ↑{nodeData.outDegree}
            </span>
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-[#475569] !border-2 !border-[#0F1117] transition-colors group-hover:!bg-cyan-400"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-2.5 !h-2.5 !bg-[#475569] !border-2 !border-[#0F1117] transition-colors group-hover:!bg-cyan-400"
      />
    </div>
  );
}

export default memo(FileNode);

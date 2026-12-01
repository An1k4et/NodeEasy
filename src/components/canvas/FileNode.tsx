"use client";

import React, { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import {
  Component,
  FileCode2,
  Globe,
  Anchor,
  Server,
  Wrench,
  Braces,
  SlidersHorizontal,
  Palette,
} from "lucide-react";
import { FileCategory, GraphNodeData } from "@/types/analyzer";

const categoryMeta: Record<
  FileCategory,
  { label: string; dotColor: string; icon: React.ComponentType<{ className?: string }> }
> = {
  component: { label: "Component", dotColor: "bg-[#38BDF8]", icon: Component },
  page: { label: "Page", dotColor: "bg-[#E4E4E7]", icon: Globe },
  hook: { label: "Hook", dotColor: "bg-[#10B981]", icon: Anchor },
  api: { label: "API", dotColor: "bg-[#F59E0B]", icon: Server },
  util: { label: "Utility", dotColor: "bg-[#A1A1AA]", icon: Wrench },
  type: { label: "Types", dotColor: "bg-[#71717A]", icon: Braces },
  config: { label: "Config", dotColor: "bg-[#52525B]", icon: SlidersHorizontal },
  style: { label: "Style", dotColor: "bg-[#A1A1AA]", icon: Palette },
  other: { label: "Module", dotColor: "bg-[#52525B]", icon: FileCode2 },
};

function getDirectoryPath(fullPath: string): string {
  const parts = fullPath.split("/");
  if (parts.length <= 1) return "root";
  return parts.slice(0, -1).join("/");
}

function FileNode({ data, selected }: NodeProps) {
  const nodeData = data as unknown as GraphNodeData;
  const meta = categoryMeta[nodeData.category] || categoryMeta.other;
  const Icon = meta.icon;
  const dirPath = getDirectoryPath(nodeData.fullPath);

  const blastScore = nodeData.blastRadiusScore || 0;
  const isCriticalBlast = blastScore > 40;
  const isModerateBlast = blastScore > 15 && blastScore <= 40;

  let containerStyle =
    "border-[#27272A] bg-[#121214] hover:border-[#3F3F46] hover:bg-[#161619] hover:-translate-y-[1px]";
  let topBarColor = "bg-transparent";

  if (selected) {
    containerStyle =
      "border-[#38BDF8] bg-[#18181B] shadow-[0_8px_28px_rgba(0,0,0,0.6)]";
    topBarColor = "bg-[#38BDF8]";
  } else if (nodeData.isBlastAffected) {
    containerStyle =
      "border-[#F59E0B]/70 bg-[#181614] shadow-[0_4px_20px_rgba(0,0,0,0.45)]";
    topBarColor = "bg-[#F59E0B]";
  } else if (nodeData.isHighlighted) {
    containerStyle = "border-[#38BDF8]/60 bg-[#161619]";
    topBarColor = "bg-[#38BDF8]/60";
  }

  return (
    <div
      className={`relative w-[256px] rounded-[6px] border overflow-hidden cursor-pointer group transition-all duration-150 ease-out ${containerStyle}`}
    >
      {/* Top 2px status rule */}
      <div className={`h-[2px] w-full ${topBarColor}`} />

      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-[#3F3F46] !border !border-[#121214] !rounded-full transition-colors group-hover:!bg-[#38BDF8]"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-2 !h-2 !bg-[#3F3F46] !border !border-[#121214] !rounded-full transition-colors group-hover:!bg-[#38BDF8]"
      />

      <div className="px-3.5 py-3">
        {/* Meta strip: category + blast score */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1AA]">
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
            <Icon className="w-3 h-3 text-[#71717A]" />
            <span>{meta.label}</span>
          </div>

          <span
            className={`text-[11px] font-mono tabular-nums ${
              isCriticalBlast
                ? "text-[#EF4444] font-semibold"
                : isModerateBlast
                ? "text-[#F59E0B] font-medium"
                : "text-[#71717A]"
            }`}
            title={`Modifying this file affects ${blastScore}% of the codebase`}
          >
            {blastScore}% impact
          </span>
        </div>

        {/* File Title & Directory */}
        <div className="mb-3">
          <h4 className="text-[13px] font-semibold tracking-[-0.01em] text-[#F4F4F5] truncate group-hover:text-white">
            {nodeData.label}
          </h4>
          <p className="text-[11px] text-[#71717A] truncate font-mono mt-0.5">
            {dirPath}
          </p>
        </div>

        {/* Hairline metrics footer */}
        <div className="flex items-center justify-between pt-2 border-t border-[#222226] text-[11px] font-mono tabular-nums text-[#71717A]">
          <span>
            {nodeData.loc} lines · {nodeData.exportsCount} exp
          </span>

          <div className="flex items-center gap-2">
            <span
              className={nodeData.inDegree > 0 ? "text-[#E4E4E7]" : "text-[#52525B]"}
              title={`Imported by ${nodeData.inDegree} files`}
            >
              {nodeData.inDegree} in
            </span>
            <span
              className={nodeData.outDegree > 0 ? "text-[#38BDF8]" : "text-[#52525B]"}
              title={`Imports ${nodeData.outDegree} files`}
            >
              {nodeData.outDegree} out
            </span>
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !bg-[#3F3F46] !border !border-[#121214] !rounded-full transition-colors group-hover:!bg-[#38BDF8]"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-2 !h-2 !bg-[#3F3F46] !border !border-[#121214] !rounded-full transition-colors group-hover:!bg-[#38BDF8]"
      />
    </div>
  );
}

export default memo(FileNode);

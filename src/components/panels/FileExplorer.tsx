"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  FileCode2,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
} from "lucide-react";
import { FileCategory, GraphNodeData } from "@/types/analyzer";

interface FileExplorerProps {
  nodes: GraphNodeData[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  categoriesCount: Record<FileCategory, number>;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

const categoryLabels: Record<FileCategory, string> = {
  component: "Component",
  page: "Page",
  hook: "Hook",
  api: "API",
  util: "Utility",
  type: "Types",
  config: "Config",
  style: "Style",
  other: "Module",
};

export default function FileExplorer({
  nodes,
  selectedNodeId,
  onSelectNode,
  categoriesCount,
  isCollapsed: controlledCollapsed,
  onToggleCollapse,
}: FileExplorerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FileCategory | "all">("all");
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const isCollapsed =
    controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  const toggleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const filteredNodes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return nodes.filter((node) => {
      const matchesSearch =
        !q ||
        node.label.toLowerCase().includes(q) ||
        node.fullPath.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory === "all" || node.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [nodes, searchTerm, selectedCategory]);

  return (
    <aside
      className={`h-full bg-[#121214] border-r border-[#27272A] flex flex-col shrink-0 z-10 transition-[width] duration-200 ease-out ${
        isCollapsed ? "w-10" : "w-60"
      }`}
    >
      {/* Header bar */}
      <div className="h-10 px-2.5 border-b border-[#27272A] flex items-center justify-between shrink-0">
        {!isCollapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12px] font-medium text-[#E4E4E7] truncate">
              Files
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
              {filteredNodes.length}
            </span>
          </div>
        )}
        <button
          onClick={toggleCollapse}
          className="btn-tactile p-1 rounded-[4px] text-[#71717A] hover:text-[#F4F4F5] hover:bg-[#1F1F23] mx-auto"
          title={isCollapsed ? "Expand file list" : "Collapse file list"}
          aria-label={isCollapsed ? "Expand file list" : "Collapse file list"}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-3.5 h-3.5" />
          ) : (
            <PanelLeftClose className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {!isCollapsed && (
        <>
          {/* Filter & Category Controls */}
          <div className="p-2.5 border-b border-[#27272A] space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                placeholder="Filter by name or path"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#0B0B0C] border border-[#27272A] rounded-[4px] pl-8 pr-2.5 py-1.5 text-[12px] text-[#F4F4F5] placeholder-[#71717A] focus:outline-none focus:border-[#38BDF8] transition-colors"
              />
            </div>

            {/* Category filter strip */}
            <div className="flex flex-wrap gap-1 text-[11px]">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-2 py-0.5 rounded-[4px] border transition-colors ${
                  selectedCategory === "all"
                    ? "bg-[#27272A] text-[#F4F4F5] border-[#3F3F46] font-medium"
                    : "bg-transparent text-[#71717A] border-transparent hover:text-[#E4E4E7] hover:bg-[#18181B]"
                }`}
              >
                All ({nodes.length})
              </button>
              {(Object.keys(categoriesCount) as FileCategory[])
                .filter((cat) => categoriesCount[cat] > 0)
                .map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-0.5 rounded-[4px] border transition-colors ${
                      selectedCategory === cat
                        ? "bg-[#27272A] text-[#F4F4F5] border-[#3F3F46] font-medium"
                        : "bg-transparent text-[#71717A] border-transparent hover:text-[#E4E4E7] hover:bg-[#18181B]"
                    }`}
                  >
                    {categoryLabels[cat]} ({categoriesCount[cat]})
                  </button>
                ))}
            </div>
          </div>

          {/* File list */}
          <div className="flex-1 overflow-y-auto py-1.5 px-1.5 space-y-0.5">
            {filteredNodes.length > 0 ? (
              filteredNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className={`relative w-full text-left px-2.5 py-1.5 rounded-[4px] text-[12px] transition-colors flex items-center justify-between gap-2 group ${
                      isSelected
                        ? "bg-[#18181B] text-[#F4F4F5] font-medium"
                        : "text-[#A1A1AA] hover:bg-[#18181B]/70 hover:text-[#F4F4F5]"
                    }`}
                    title={node.fullPath}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full bg-[#38BDF8]" />
                    )}

                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected
                            ? "text-[#38BDF8]"
                            : "text-[#71717A] group-hover:text-[#A1A1AA]"
                        }`}
                      />
                      <span className="truncate">{node.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono tabular-nums">
                      {node.blastRadiusScore > 35 && (
                        <AlertTriangle
                          className="w-3 h-3 text-[#EF4444]"
                          aria-label={`Impact ${node.blastRadiusScore}%`}
                        />
                      )}
                      <span className="text-[#71717A]">{node.loc}</span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-6 text-center text-[12px] text-[#71717A]">
                No files match &ldquo;{searchTerm}&rdquo;.
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}

"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Folder,
  FolderOpen,
  FileCode,
  Filter,
  ChevronRight,
  ChevronDown,
  Layers,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { FileCategory, GraphNodeData } from "@/types/analyzer";

interface FileExplorerProps {
  nodes: GraphNodeData[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  categoriesCount: Record<FileCategory, number>;
}

export default function FileExplorer({
  nodes,
  selectedNodeId,
  onSelectNode,
  categoriesCount,
}: FileExplorerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<FileCategory | "all">("all");
  const [isCollapsed, setIsCollapsed] = useState(false);

  const filteredNodes = useMemo(() => {
    return nodes.filter((node) => {
      const matchesSearch =
        node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.fullPath.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" || node.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [nodes, searchTerm, selectedCategory]);

  return (
    <aside
      className={`h-full bg-[#0F1117] border-r border-[#232733] flex flex-col z-10 transition-all duration-300 ${
        isCollapsed ? "w-12" : "w-72"
      }`}
    >
      {/* Header bar */}
      <div className="p-3 border-b border-[#232733] flex items-center justify-between">
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Files ({filteredNodes.length})
            </h2>
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#1A1D27] transition-colors mx-auto"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {!isCollapsed && (
        <>
          {/* Search bar */}
          <div className="p-3 border-b border-[#232733] space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filter files..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#090B10] border border-[#232733] rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
              />
            </div>

            {/* Quick category filter tags */}
            <div className="flex flex-wrap gap-1 text-[10px]">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-2 py-0.5 rounded transition-colors ${
                  selectedCategory === "all"
                    ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                    : "bg-[#141721] text-slate-400 hover:text-slate-200"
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
                    className={`px-2 py-0.5 rounded capitalize transition-colors ${
                      selectedCategory === cat
                        ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/40"
                        : "bg-[#141721] text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {cat} ({categoriesCount[cat]})
                  </button>
                ))}
            </div>
          </div>

          {/* Files List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredNodes.length > 0 ? (
              filteredNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-center justify-between group ${
                      isSelected
                        ? "bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-semibold"
                        : "text-slate-300 hover:bg-[#141721] hover:text-slate-100 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? "text-cyan-400" : "text-slate-400 group-hover:text-cyan-400"
                        }`}
                      />
                      <span className="truncate">{node.label}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 text-[10px] font-mono">
                      {node.blastRadiusScore > 35 && (
                        <span className="text-rose-400" title={`Blast radius: ${node.blastRadiusScore}%`}>
                          <AlertTriangle className="w-3 h-3" />
                        </span>
                      )}
                      <span className="text-slate-400">{node.loc}L</span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center text-xs text-slate-500 italic">
                No matching files found.
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}

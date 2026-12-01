"use client";

import React, { useState } from "react";
import {
  X,
  AlertTriangle,
  Code2,
  GitFork,
  Sparkles,
  ExternalLink,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Check,
} from "lucide-react";
import { GraphNodeData, FileMetric, BlastRadiusResult } from "@/types/analyzer";

interface InspectorDrawerProps {
  node: GraphNodeData | null;
  fileMetric?: FileMetric;
  fileContent?: string;
  blastInfo?: BlastRadiusResult;
  onClose: () => void;
  onNavigateToFile: (filePath: string) => void;
}

export default function InspectorDrawer({
  node,
  fileMetric,
  fileContent,
  blastInfo,
  onClose,
  onNavigateToFile,
}: InspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<"blast" | "deps" | "code" | "ai">("blast");
  const [copied, setCopied] = useState(false);

  if (!node) return null;

  const blastScore = blastInfo?.score ?? node.blastRadiusScore ?? 0;
  let blastRiskText = "Low Impact";
  let blastRiskColor = "text-emerald-400";
  let blastProgressColor = "bg-emerald-500";

  if (blastScore > 40) {
    blastRiskText = "High / Critical Impact";
    blastRiskColor = "text-rose-400";
    blastProgressColor = "bg-rose-500";
  } else if (blastScore > 15) {
    blastRiskText = "Moderate Impact";
    blastRiskColor = "text-amber-400";
    blastProgressColor = "bg-amber-500";
  }

  const handleCopyPath = () => {
    navigator.clipboard.writeText(node.fullPath);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside className="w-[420px] h-full bg-[#0F1117] border-l border-[#232733] flex flex-col z-20 shadow-2xl transition-all duration-300">
      {/* Header */}
      <div className="p-4 border-b border-[#232733] bg-[#0B0E14] flex items-start justify-between gap-2">
        <div className="overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {node.category}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {node.loc} LOC
            </span>
          </div>
          <h3 className="text-base font-bold text-slate-100 truncate" title={node.label}>
            {node.label}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono mt-0.5">
            <span className="truncate" title={node.fullPath}>
              {node.fullPath}
            </span>
            <button
              onClick={handleCopyPath}
              className="p-1 hover:text-cyan-400 transition-colors"
              title="Copy path"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#1A1D27] transition-colors"
          title="Close inspector"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-[#232733] bg-[#0E1118] px-2 text-xs">
        <button
          onClick={() => setActiveTab("blast")}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 font-medium transition-colors ${
            activeTab === "blast"
              ? "border-cyan-400 text-cyan-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Blast Radius
        </button>

        <button
          onClick={() => setActiveTab("deps")}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 font-medium transition-colors ${
            activeTab === "deps"
              ? "border-cyan-400 text-cyan-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <GitFork className="w-3.5 h-3.5" />
          Dependencies
        </button>

        <button
          onClick={() => setActiveTab("code")}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 font-medium transition-colors ${
            activeTab === "code"
              ? "border-cyan-400 text-cyan-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          Code
        </button>

        <button
          onClick={() => setActiveTab("ai")}
          className={`flex items-center gap-1.5 py-3 px-3 border-b-2 font-medium transition-colors ${
            activeTab === "ai"
              ? "border-cyan-400 text-cyan-400"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          AI Breakdown
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* TAB 1: BLAST RADIUS */}
        {activeTab === "blast" && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#141721] border border-[#232733]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Blast Radius Score
                </span>
                <span className={`text-sm font-bold font-mono ${blastRiskColor}`}>
                  {blastScore}% • {blastRiskText}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-2 rounded-full bg-[#1F2432] overflow-hidden mb-3">
                <div
                  className={`h-full ${blastProgressColor} transition-all duration-500`}
                  style={{ width: `${Math.max(blastScore, 4)}%` }}
                />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                If this file is modified or broken, it directly or transitively impacts{" "}
                <strong className="text-slate-100">
                  {blastInfo?.downstreamCount ?? 0} other file(s)
                </strong>{" "}
                in the codebase.
              </p>
            </div>

            {/* Direct Dependents */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <ArrowDownLeft className="w-3.5 h-3.5 text-cyan-400" />
                Direct Dependents ({blastInfo?.directDependents.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {blastInfo?.directDependents.length ? (
                  blastInfo.directDependents.map((dep) => (
                    <button
                      key={dep}
                      onClick={() => onNavigateToFile(dep)}
                      className="w-full text-left p-2 rounded-lg bg-[#141721] hover:bg-[#1C202C] border border-[#232733] text-xs text-slate-300 hover:text-cyan-400 transition-colors flex items-center justify-between group"
                    >
                      <span className="truncate font-mono">{dep}</span>
                      <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">
                    No files import this directly (Root entry or leaf).
                  </p>
                )}
              </div>
            </div>

            {/* Downstream Ripple Files */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                All Affected Downstream Files ({blastInfo?.affectedFiles.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                {blastInfo?.affectedFiles.length ? (
                  blastInfo.affectedFiles.map((file) => {
                    const depth = blastInfo.depthLevels[file] || 1;
                    return (
                      <button
                        key={file}
                        onClick={() => onNavigateToFile(file)}
                        className="w-full text-left p-2 rounded-lg bg-[#141721] hover:bg-[#1C202C] border border-[#232733] text-xs text-slate-300 hover:text-cyan-400 transition-colors flex items-center justify-between group"
                      >
                        <span className="truncate font-mono">{file}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          depth {depth}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">
                    No downstream ripple effects.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DEPENDENCIES & EXPORTS */}
        {activeTab === "deps" && (
          <div className="space-y-4">
            {/* Outbound Imports (What this file needs) */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <ArrowUpRight className="w-3.5 h-3.5 text-blue-400" />
                Imports ({fileMetric?.imports.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
                {fileMetric?.imports.length ? (
                  fileMetric.imports.map((imp, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-[#141721] border border-[#232733] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-cyan-300 font-medium">
                          {imp.source}
                        </span>
                        {imp.isInternal ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                            internal
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
                            npm pkg
                          </span>
                        )}
                      </div>
                      {imp.specifiers.length > 0 && (
                        <p className="text-[11px] text-slate-400 font-mono truncate">
                          {`{ ${imp.specifiers.join(", ")} }`}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">No imports detected.</p>
                )}
              </div>
            </div>

            {/* Exported Symbols */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                Exported Symbols ({fileMetric?.exports.length || 0})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {fileMetric?.exports.length ? (
                  fileMetric.exports.map((exp, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 rounded bg-[#1A1D27] border border-[#232733] text-[11px] font-mono text-emerald-300"
                    >
                      {exp}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">No named exports.</p>
                )}
              </div>
            </div>

            {/* Functions & Hooks */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-purple-400" />
                Declared Functions ({fileMetric?.functions.length || 0})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {fileMetric?.functions.length ? (
                  fileMetric.functions.map((fn, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 rounded bg-[#1A1D27] border border-[#232733] text-[11px] font-mono text-purple-300"
                    >
                      {fn}()
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 italic p-2">No function declarations.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CODE VIEWER */}
        {activeTab === "code" && (
          <div className="h-full flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 font-mono">
                {fileMetric?.loc || 0} lines
              </span>
              <button
                onClick={() => {
                  if (fileContent) {
                    navigator.clipboard.writeText(fileContent);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }
                }}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-mono"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                Copy code
              </button>
            </div>

            <div className="flex-1 bg-[#090B10] rounded-xl border border-[#232733] p-3 overflow-x-auto font-mono text-xs text-slate-200 max-h-[500px]">
              {fileContent ? (
                <pre className="whitespace-pre">
                  <code>{fileContent}</code>
                </pre>
              ) : (
                <div className="text-slate-500 italic text-center py-8">
                  File content not loaded or preview unavailable.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: AI INTELLIGENCE */}
        {activeTab === "ai" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  AI Architecture Insight
                </h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Automated architectural role analysis based on code AST signatures and graph topology.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-[#141721] border border-[#232733]">
                <strong className="text-cyan-300 block mb-1">Role & Responsibility</strong>
                <p className="text-slate-300 leading-relaxed">
                  Acts as a {node.category} module in the project. Exposes{" "}
                  <code className="text-cyan-400 font-mono">{node.exportsCount} export(s)</code>{" "}
                  and encapsulates{" "}
                  <code className="text-purple-400 font-mono">{node.functions.length} function(s)</code>.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#141721] border border-[#232733]">
                <strong className="text-amber-300 block mb-1">Refactoring & Debugging Advice</strong>
                <p className="text-slate-300 leading-relaxed">
                  {blastScore > 40
                    ? "⚠️ High coupling detected! Modifying function signatures or export shapes here carries substantial regression risk across downstream consumers. Ensure unit test coverage before modifying."
                    : "✅ Low coupling. Changes to this file are localized and have minimal chance of unexpected side effects elsewhere."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

"use client";

import React, { useState } from "react";
import {
  X,
  AlertTriangle,
  Code2,
  GitFork,
  Activity,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Check,
  Braces,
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

type InspectorTab = "blast" | "deps" | "code" | "summary";

export default function InspectorDrawer({
  node,
  fileMetric,
  fileContent,
  blastInfo,
  onClose,
  onNavigateToFile,
}: InspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("blast");
  const [copiedPath, setCopiedPath] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!node) return null;

  const blastScore = blastInfo?.score ?? node.blastRadiusScore ?? 0;
  let impactLabel = "Low impact";
  let impactTextClass = "text-[#10B981]";
  let impactBarClass = "bg-[#10B981]";

  if (blastScore > 40) {
    impactLabel = "Critical impact";
    impactTextClass = "text-[#EF4444]";
    impactBarClass = "bg-[#EF4444]";
  } else if (blastScore > 15) {
    impactLabel = "Moderate impact";
    impactTextClass = "text-[#F59E0B]";
    impactBarClass = "bg-[#F59E0B]";
  }

  const handleCopyPath = () => {
    navigator.clipboard.writeText(node.fullPath);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1600);
  };

  const handleCopyCode = () => {
    if (!fileContent) return;
    navigator.clipboard.writeText(fileContent);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const codeLines = fileContent ? fileContent.split(/\r?\n/) : [];

  return (
    <aside className="w-[348px] h-full bg-[#121214] border-l border-[#27272A] flex flex-col shrink-0 z-20 shadow-[-12px_0_32px_rgba(0,0,0,0.45)]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#27272A] flex items-start justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-mono text-[#71717A] mb-1">
            <span className="capitalize text-[#A1A1AA]">{node.category}</span>
            <span>·</span>
            <span className="tabular-nums">{node.loc} lines</span>
          </div>
          <h3
            className="text-[14px] font-semibold tracking-[-0.01em] text-[#F4F4F5] truncate"
            title={node.label}
          >
            {node.label}
          </h3>
          <div className="flex items-start gap-1.5 text-[11px] text-[#71717A] font-mono mt-0.5">
            <span className="leading-snug" title={node.fullPath}>
              {node.fullPath.split("/").map((seg, idx, arr) => (
                <React.Fragment key={idx}>
                  {seg}
                  {idx < arr.length - 1 ? (
                    <>
                      /<wbr />
                    </>
                  ) : null}
                </React.Fragment>
              ))}
            </span>
            <button
              onClick={handleCopyPath}
              className="p-0.5 mt-0.5 rounded hover:text-[#F4F4F5] transition-colors shrink-0"
              title="Copy relative path"
              aria-label="Copy relative path"
            >
              {copiedPath ? (
                <Check className="w-3 h-3 text-[#10B981]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        <button
          onClick={onClose}
          className="btn-tactile p-1 rounded-[4px] text-[#71717A] hover:text-[#F4F4F5] hover:bg-[#1F1F23] shrink-0"
          title="Close inspector"
          aria-label="Close inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-[#27272A] px-2 text-[12px] shrink-0">
        {(
          [
            { id: "blast", label: "Impact", icon: AlertTriangle },
            { id: "deps", label: "Imports", icon: GitFork },
            { id: "code", label: "Source", icon: Code2 },
            { id: "summary", label: "Summary", icon: Activity },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-1.5 py-2.5 px-2.5 font-medium transition-colors ${
                isActive
                  ? "text-[#F4F4F5]"
                  : "text-[#71717A] hover:text-[#E4E4E7]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#38BDF8]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* TAB 1: IMPACT / BLAST RADIUS */}
        {activeTab === "blast" && (
          <div className="space-y-5">
            <div className="p-3.5 rounded-[6px] bg-[#18181B] border border-[#27272A]">
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-[12px] font-medium text-[#A1A1AA]">
                  Blast radius
                </span>
                <span className={`text-[13px] font-mono font-semibold tabular-nums ${impactTextClass}`}>
                  {blastScore}% · {impactLabel}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#27272A] overflow-hidden mb-3">
                <div
                  className={`h-full ${impactBarClass} transition-all duration-300`}
                  style={{ width: `${Math.max(blastScore, 3)}%` }}
                />
              </div>

              <p className="text-[12px] text-[#A1A1AA] leading-relaxed">
                Changes here propagate to{" "}
                <span className="text-[#F4F4F5] font-medium tabular-nums">
                  {blastInfo?.downstreamCount ?? 0} dependent file
                  {(blastInfo?.downstreamCount ?? 0) === 1 ? "" : "s"}
                </span>{" "}
                across the workspace.
              </p>
            </div>

            {/* Direct Dependents */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[12px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                  <ArrowDownLeft className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Direct dependents</span>
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                  {blastInfo?.directDependents.length || 0}
                </span>
              </div>
              <div className="divide-y divide-[#222226] rounded-[6px] border border-[#27272A] bg-[#141416] max-h-[168px] overflow-y-auto">
                {blastInfo?.directDependents.length ? (
                  blastInfo.directDependents.map((dep) => (
                    <button
                      key={dep}
                      onClick={() => onNavigateToFile(dep)}
                      className="w-full text-left px-3 py-2 hover:bg-[#1C1C20] text-[11px] text-[#D4D4D8] hover:text-[#38BDF8] transition-colors flex items-center justify-between gap-2 group"
                    >
                      <span className="truncate font-mono">{dep}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))
                ) : (
                  <p className="text-[12px] text-[#71717A] px-3 py-2.5">
                    Entry point or leaf — no files import this directly.
                  </p>
                )}
              </div>
            </div>

            {/* Downstream Ripple Files */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[12px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Transitive downstream</span>
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                  {blastInfo?.affectedFiles.length || 0}
                </span>
              </div>
              <div className="divide-y divide-[#222226] rounded-[6px] border border-[#27272A] bg-[#141416] max-h-[210px] overflow-y-auto">
                {blastInfo?.affectedFiles.length ? (
                  blastInfo.affectedFiles.map((file) => {
                    const depth = blastInfo.depthLevels[file] || 1;
                    return (
                      <button
                        key={file}
                        onClick={() => onNavigateToFile(file)}
                        className="w-full text-left px-3 py-2 hover:bg-[#1C1C20] text-[11px] text-[#D4D4D8] hover:text-[#38BDF8] transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-mono">{file}</span>
                        <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-[4px] bg-[#1F1F23] text-[#A1A1AA] border border-[#27272A] shrink-0">
                          hop {depth}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-[12px] text-[#71717A] px-3 py-2.5">
                    No transitive downstream impact.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: IMPORTS & SYMBOLS */}
        {activeTab === "deps" && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[12px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Outbound imports</span>
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                  {fileMetric?.imports.length || 0}
                </span>
              </div>
              <div className="divide-y divide-[#222226] rounded-[6px] border border-[#27272A] bg-[#141416]">
                {fileMetric?.imports.length ? (
                  fileMetric.imports.map((imp, idx) => (
                    <div key={idx} className="px-3 py-2 text-[11px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[#E4E4E7] truncate">
                          {imp.source}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-[4px] border shrink-0 ${
                            imp.isInternal
                              ? "bg-[#38BDF8]/10 text-[#38BDF8] border-[#38BDF8]/30"
                              : "bg-[#1F1F23] text-[#71717A] border-[#27272A]"
                          }`}
                        >
                          {imp.isInternal ? "local" : "pkg"}
                        </span>
                      </div>
                      {imp.specifiers.length > 0 && (
                        <p className="text-[11px] text-[#71717A] font-mono truncate">
                          {imp.specifiers.join(", ")}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] text-[#71717A] px-3 py-2.5">
                    No import declarations found.
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[12px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                  <Braces className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>Exports</span>
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                  {fileMetric?.exports.length || 0}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {fileMetric?.exports.length ? (
                  fileMetric.exports.map((exp, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-[4px] bg-[#18181B] border border-[#27272A] text-[11px] font-mono text-[#E4E4E7]"
                    >
                      {exp}
                    </span>
                  ))
                ) : (
                  <p className="text-[12px] text-[#71717A]">No named exports.</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[12px] font-medium text-[#E4E4E7] flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>Functions</span>
                </h4>
                <span className="text-[11px] font-mono tabular-nums text-[#71717A]">
                  {fileMetric?.functions.length || 0}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {fileMetric?.functions.length ? (
                  fileMetric.functions.map((fn, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-[4px] bg-[#18181B] border border-[#27272A] text-[11px] font-mono text-[#A1A1AA]"
                    >
                      {fn}()
                    </span>
                  ))
                ) : (
                  <p className="text-[12px] text-[#71717A]">
                    No top-level functions detected.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SOURCE CODE */}
        {activeTab === "code" && (
          <div className="flex flex-col h-full space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#71717A] font-mono tabular-nums">
                {fileMetric?.loc || 0} non-empty lines
              </span>
              <button
                onClick={handleCopyCode}
                className="btn-tactile px-2 py-1 rounded-[4px] bg-[#18181B] hover:bg-[#1F1F23] border border-[#27272A] text-[11px] text-[#E4E4E7] flex items-center gap-1.5 font-mono"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3 h-3 text-[#10B981]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 bg-[#0B0B0C] rounded-[6px] border border-[#27272A] overflow-auto font-mono text-[11px] leading-[1.6] text-[#D4D4D8] max-h-[520px]">
              {codeLines.length > 0 ? (
                <table className="w-full border-collapse">
                  <tbody>
                    {codeLines.map((line, index) => (
                      <tr key={index} className="hover:bg-[#18181B]/60">
                        <td className="select-none text-right pr-3 pl-2.5 py-0 text-[#52525B] w-9 align-top tabular-nums">
                          {index + 1}
                        </td>
                        <td className="pr-3 py-0 whitespace-pre">{line}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-[#71717A] text-center py-8">
                  Source preview unavailable.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: DETERMINISTIC TOPOLOGY SUMMARY */}
        {activeTab === "summary" && (
          <div className="space-y-4 text-[12px]">
            <div className="rounded-[6px] border border-[#27272A] bg-[#141416] divide-y divide-[#222226]">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Module role</span>
                <span className="font-mono text-[#F4F4F5] capitalize">
                  {node.category}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Fan-in (dependents)</span>
                <span className="font-mono tabular-nums text-[#F4F4F5]">
                  {node.inDegree}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Fan-out (imports)</span>
                <span className="font-mono tabular-nums text-[#F4F4F5]">
                  {node.outDegree}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Exported symbols</span>
                <span className="font-mono tabular-nums text-[#F4F4F5]">
                  {node.exportsCount}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[#71717A]">Functions declared</span>
                <span className="font-mono tabular-nums text-[#F4F4F5]">
                  {node.functions.length}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-[6px] bg-[#18181B] border border-[#27272A] space-y-1.5">
              <h4 className="text-[12px] font-medium text-[#E4E4E7]">
                Coupling note
              </h4>
              <p className="text-[#A1A1AA] leading-relaxed">
                {blastScore > 40
                  ? `High fan-in module (${blastScore}% downstream reach). Signature or export edits affect ${blastInfo?.downstreamCount ?? 0} files; verify downstream callers before refactoring.`
                  : blastScore > 15
                  ? `Moderate coupling (${blastScore}% reach). Review the ${blastInfo?.directDependents.length ?? 0} direct dependent(s) after interface changes.`
                  : "Low coupling. Modifications remain localized with minimal downstream blast radius."}
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

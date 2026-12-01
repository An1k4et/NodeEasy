import React, { useState, useEffect, useMemo, useCallback } from "react";
import DependencyCanvas from "@/components/canvas/DependencyCanvas";
import FileExplorer from "@/components/panels/FileExplorer";
import InspectorDrawer from "@/components/panels/InspectorDrawer";
import { BrandMark } from "@/components/BrandMark";
import { computeBlastRadius } from "@/lib/analyzer/graph-builder";
import { AnalysisResult } from "@/types/analyzer";
import {
  FolderOpen,
  AlertTriangle,
  RotateCw,
  ExternalLink,
} from "lucide-react";

let vscodeApi: any = null;
try {
  // @ts-ignore
  if (typeof acquireVsCodeApi !== "undefined") {
    // @ts-ignore
    vscodeApi = acquireVsCodeApi();
  }
} catch (e) {
  console.warn("VS Code API unavailable");
}

export default function WebviewApp() {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeProjectName, setActiveProjectName] = useState<string>("Workspace");
  const [workspacePath, setWorkspacePath] = useState<string>("");
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExplorerCollapsed, setIsExplorerCollapsed] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg) return;

      switch (msg.type) {
        case "SET_GRAPH":
          setAnalysis(msg.data);
          if (msg.projectName) setActiveProjectName(msg.projectName);
          if (msg.workspacePath) setWorkspacePath(msg.workspacePath);
          setWarningMessage(msg.warning || null);
          setIsLoading(false);
          break;
        case "SELECT_ACTIVE_FILE":
          if (msg.filePath) {
            setSelectedNodeId(msg.filePath);
          }
          break;
        case "ERROR":
          console.error(msg.message);
          setIsLoading(false);
          break;
      }
    };

    window.addEventListener("message", handleMessage);

    if (vscodeApi) {
      vscodeApi.postMessage({ type: "REQUEST_DATA" });
    }

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Keep the graph canvas spacious inside narrow VS Code right-side splits
  const selectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId && typeof window !== "undefined" && window.innerWidth < 1040) {
      setIsExplorerCollapsed(true);
    }
  }, []);

  const selectedNode = useMemo(() => {
    if (!analysis || !selectedNodeId) return null;
    return analysis.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [analysis, selectedNodeId]);

  const blastInfo = useMemo(() => {
    if (!analysis || !selectedNodeId) return undefined;

    const transposedAdj = new Map<string, string[]>();
    analysis.nodes.forEach((n) => transposedAdj.set(n.id, []));
    analysis.edges.forEach((e) => {
      transposedAdj.get(e.target)?.push(e.source);
    });

    return computeBlastRadius(selectedNodeId, transposedAdj, analysis.nodes.length);
  }, [analysis, selectedNodeId]);

  const affectedFileIds = useMemo(() => {
    return blastInfo?.affectedFiles || [];
  }, [blastInfo]);

  const handleOpenFileInEditor = useCallback((filePath: string) => {
    if (vscodeApi) {
      vscodeApi.postMessage({
        type: "OPEN_FILE",
        filePath,
      });
    }
  }, []);

  const handleChooseFolder = useCallback(() => {
    if (vscodeApi) {
      vscodeApi.postMessage({ type: "CHOOSE_FOLDER" });
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setIsLoading(true);
    if (vscodeApi) {
      vscodeApi.postMessage({ type: "REQUEST_DATA" });
    }
  }, []);

  const cyclesCount = analysis?.summary.circularDependencies.length || 0;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0B0B0C] text-[#F4F4F5] select-none font-sans">
      {/* Top Workbench Bar */}
      <header className="h-12 bg-[#121214] border-b border-[#27272A] px-3.5 flex items-center justify-between gap-3 shrink-0 z-30">
        {/* Brand & Active Project */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <BrandMark className="w-5 h-5" />
            <span className="text-[13px] font-semibold tracking-[-0.015em] text-[#F4F4F5]">
              NodeEasy
            </span>
          </div>

          <span className="h-3.5 w-[1px] bg-[#27272A] shrink-0" />

          <span
            className="text-[12px] font-mono text-[#A1A1AA] truncate max-w-[160px]"
            title={workspacePath || activeProjectName}
          >
            {activeProjectName}
          </span>
        </div>

        {/* Warning banner if fallback */}
        {warningMessage && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#18181B] border border-[#F59E0B]/40 text-[11px] text-[#F59E0B] font-mono">
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Quiet tabular summary */}
        {analysis && (
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono tabular-nums text-[#71717A]">
            <span>
              <strong className="font-medium text-[#E4E4E7]">
                {analysis.summary.totalFiles}
              </strong>{" "}
              files
            </span>
            <span className="text-[#27272A]">/</span>
            <span>
              <strong className="font-medium text-[#E4E4E7]">
                {analysis.summary.totalEdges}
              </strong>{" "}
              edges
            </span>
            <span className="text-[#27272A]">/</span>
            {cyclesCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[#EF4444] font-medium">
                <AlertTriangle className="w-3 h-3" />
                {cyclesCount} cycle{cyclesCount === 1 ? "" : "s"}
              </span>
            ) : (
              <span className="text-[#10B981]">0 cycles</span>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {selectedNode && (
            <button
              onClick={() => handleOpenFileInEditor(selectedNode.id)}
              className="btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0B0B0C] text-[12px] font-medium"
              title="Open selected file in left editor pane"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="hidden md:inline">Open file</span>
            </button>
          )}

          <button
            onClick={handleChooseFolder}
            className="btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#18181B] hover:bg-[#1F1F23] border border-[#27272A] hover:border-[#3F3F46] text-[12px] text-[#E4E4E7]"
            title="Switch workspace folder"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#A1A1AA]" />
            <span className="hidden sm:inline">Folder</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="btn-tactile p-1.5 rounded-[4px] bg-[#18181B] hover:bg-[#1F1F23] border border-[#27272A] hover:border-[#3F3F46] text-[#A1A1AA] hover:text-[#F4F4F5]"
            title="Refresh graph"
            aria-label="Refresh graph"
          >
            <RotateCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#38BDF8]" : ""}`}
            />
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        {analysis ? (
          <>
            <FileExplorer
              nodes={analysis.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                selectNode(id);
                handleOpenFileInEditor(id);
              }}
              categoriesCount={analysis.summary.categories}
              isCollapsed={isExplorerCollapsed}
              onToggleCollapse={() => setIsExplorerCollapsed((prev) => !prev)}
            />

            <div className="flex-1 h-full relative min-w-0">
              <DependencyCanvas
                initialNodes={analysis.nodes}
                initialEdges={analysis.edges}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => {
                  selectNode(id);
                  if (id) handleOpenFileInEditor(id);
                }}
                affectedFileIds={affectedFileIds}
              />
            </div>

            {selectedNode && (
              <InspectorDrawer
                node={selectedNode}
                fileMetric={analysis.fileMap[selectedNode.id]}
                fileContent={analysis.fileContents?.[selectedNode.id]}
                blastInfo={blastInfo}
                onClose={() => setSelectedNodeId(null)}
                onNavigateToFile={(filePath) => {
                  selectNode(filePath);
                  handleOpenFileInEditor(filePath);
                }}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-[#0B0B0C]">
            <div className="text-center space-y-2.5">
              <div className="w-6 h-6 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-[12px] font-mono text-[#71717A]">
                Indexing workspace dependencies...
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

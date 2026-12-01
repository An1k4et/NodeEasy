import React, { useState, useEffect, useMemo, useCallback } from "react";
import DependencyCanvas from "@/components/canvas/DependencyCanvas";
import FileExplorer from "@/components/panels/FileExplorer";
import InspectorDrawer from "@/components/panels/InspectorDrawer";
import { computeBlastRadius } from "@/lib/analyzer/graph-builder";
import { AnalysisResult } from "@/types/analyzer";
import {
  Compass,
  FolderOpen,
  Layers,
  AlertTriangle,
  RotateCw,
  ExternalLink,
  FolderGit2,
  GitBranch,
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
  const [activeProjectName, setActiveProjectName] = useState<string>("Loading...");
  const [workspacePath, setWorkspacePath] = useState<string>("");
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Listen for messages from extension.ts
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg) return;

      switch (msg.type) {
        case "SET_GRAPH":
          setAnalysis(msg.data);
          if (msg.projectName) {
            setActiveProjectName(msg.projectName);
          }
          if (msg.workspacePath) {
            setWorkspacePath(msg.workspacePath);
          }
          if (msg.warning) {
            setWarningMessage(msg.warning);
          } else {
            setWarningMessage(null);
          }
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

    // Initial request for graph data
    if (vscodeApi) {
      vscodeApi.postMessage({ type: "REQUEST_DATA" });
    }

    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const selectedNode = useMemo(() => {
    if (!analysis || !selectedNodeId) return null;
    return analysis.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [analysis, selectedNodeId]);

  // Compute blast radius info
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
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#08090C] text-[#F1F5F9] select-none font-sans">
      {/* Top Header Bar */}
      <header className="h-13 bg-[#0B0D13] border-b border-[#232733] px-3 py-2 flex items-center justify-between shrink-0 z-30">
        {/* Brand & Project Info */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Compass className="w-4 h-4 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-tight text-slate-100">
                NodeEasy
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Cartograph
              </span>
            </div>
            {/* Active Project Pill */}
            <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono mt-0.5" title={workspacePath}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate max-w-[150px] font-semibold text-slate-200">
                {activeProjectName}
              </span>
            </div>
          </div>
        </div>

        {/* Warning pill if fallback demo is shown */}
        {warningMessage && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-300 font-mono">
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Dynamic Project Stats */}
        {analysis && (
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#12151E] border border-[#232733] text-slate-300">
              <Layers className="w-3 h-3 text-cyan-400" />
              <span>{analysis.summary.totalFiles} files</span>
            </div>

            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded bg-[#12151E] border border-[#232733] text-slate-300">
              <GitBranch className="w-3 h-3 text-blue-400" />
              <span>{analysis.summary.totalEdges} dependencies</span>
            </div>

            {cyclesCount > 0 ? (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold">
                <AlertTriangle className="w-3 h-3" />
                <span>{cyclesCount} loops</span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <span>0 cycles</span>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {selectedNode && (
            <button
              onClick={() => handleOpenFileInEditor(selectedNode.id)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-xs text-cyan-300 font-medium transition-colors"
              title="Open file in VS Code editor"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="hidden sm:inline">Open in Editor</span>
            </button>
          )}

          <button
            onClick={handleChooseFolder}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#141721] hover:bg-[#1A1D27] border border-[#232733] text-xs text-slate-300 hover:text-cyan-400 transition-colors"
            title="Switch or open another project folder"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Switch Folder</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-1.5 rounded-md bg-[#141721] hover:bg-[#1A1D27] border border-[#232733] text-slate-300 hover:text-cyan-400 transition-colors"
            title="Re-scan current workspace dependencies"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
          </button>
        </div>
      </header>

      {/* Main Graph & Panes */}
      <main className="flex-1 flex overflow-hidden relative">
        {analysis ? (
          <>
            {/* Left File Tree Explorer */}
            <FileExplorer
              nodes={analysis.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                setSelectedNodeId(id);
                handleOpenFileInEditor(id);
              }}
              categoriesCount={analysis.summary.categories}
            />

            {/* Central React Flow Canvas */}
            <div className="flex-1 h-full relative">
              <DependencyCanvas
                initialNodes={analysis.nodes}
                initialEdges={analysis.edges}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  if (id) handleOpenFileInEditor(id);
                }}
                affectedFileIds={affectedFileIds}
              />
            </div>

            {/* Right Slide-over Inspector Drawer */}
            {selectedNode && (
              <InspectorDrawer
                node={selectedNode}
                fileMetric={analysis.fileMap[selectedNode.id]}
                fileContent={analysis.fileContents?.[selectedNode.id]}
                blastInfo={blastInfo}
                onClose={() => setSelectedNodeId(null)}
                onNavigateToFile={(path) => {
                  setSelectedNodeId(path);
                  handleOpenFileInEditor(path);
                }}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-9 h-9 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-mono text-slate-400">
                Scanning project dependencies...
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

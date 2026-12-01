"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Header from "@/components/panels/Header";
import DependencyCanvas from "@/components/canvas/DependencyCanvas";
import FileExplorer from "@/components/panels/FileExplorer";
import InspectorDrawer from "@/components/panels/InspectorDrawer";
import ScanModal from "@/components/modals/ScanModal";
import { getDemoProject } from "@/lib/demo-data";
import { computeBlastRadius } from "@/lib/analyzer/graph-builder";
import { AnalysisResult } from "@/types/analyzer";

export default function Home() {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isExplorerCollapsed, setIsExplorerCollapsed] = useState(false);

  useEffect(() => {
    async function loadInitial() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/scan-local", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dirPath: "." }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.nodes.length > 0) {
            setAnalysis(json.data);
            setIsLoading(false);
            return;
          }
        }
      } catch (e) {
        console.warn("Initial local auto-scan fallback to demo:", e);
      }

      setAnalysis(getDemoProject());
      setIsLoading(false);
    }

    loadInitial();
  }, []);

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

  const handleRescan = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/scan-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dirPath: "." }),
      });
      if (res.ok) {
        const json = await res.json();
        setAnalysis(json.data);
      }
    } catch (e) {
      console.error("Rescan failed:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0B0B0C] text-[#F4F4F5]">
      <Header
        summary={analysis?.summary || null}
        onOpenScanModal={() => setIsScanModalOpen(true)}
        onRescan={handleRescan}
        isLoading={isLoading}
      />

      <main className="flex-1 flex overflow-hidden relative">
        {analysis ? (
          <>
            <FileExplorer
              nodes={analysis.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => selectNode(id)}
              categoriesCount={analysis.summary.categories}
              isCollapsed={isExplorerCollapsed}
              onToggleCollapse={() => setIsExplorerCollapsed((prev) => !prev)}
            />

            <div className="flex-1 h-full relative min-w-0">
              <DependencyCanvas
                initialNodes={analysis.nodes}
                initialEdges={analysis.edges}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => selectNode(id)}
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
                onNavigateToFile={(filePath) => selectNode(filePath)}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-[#0B0B0C]">
            <div className="text-center space-y-2.5">
              <div className="w-6 h-6 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-[12px] font-mono text-[#71717A]">
                Indexing codebase map...
              </p>
            </div>
          </div>
        )}
      </main>

      <ScanModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onAnalysisComplete={(data) => {
          setAnalysis(data);
          setSelectedNodeId(null);
        }}
      />
    </div>
  );
}

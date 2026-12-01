"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Header from "@/components/panels/Header";
import DependencyCanvas from "@/components/canvas/DependencyCanvas";
import FileExplorer from "@/components/panels/FileExplorer";
import InspectorDrawer from "@/components/panels/InspectorDrawer";
import ScanModal from "@/components/modals/ScanModal";
import { getDemoProject } from "@/lib/demo-data";
import { computeBlastRadius } from "@/lib/analyzer/graph-builder";
import { AnalysisResult, GraphNodeData } from "@/types/analyzer";

export default function Home() {
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize with the current project or fallback demo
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

      // Fallback demo graph
      setAnalysis(getDemoProject());
      setIsLoading(false);
    }

    loadInitial();
  }, []);

  const selectedNode = useMemo(() => {
    if (!analysis || !selectedNodeId) return null;
    return analysis.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [analysis, selectedNodeId]);

  // Compute blast radius info for the selected node
  const blastInfo = useMemo(() => {
    if (!analysis || !selectedNodeId) return undefined;

    // Build transposed adjacency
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
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#08090C]">
      {/* Top Header */}
      <Header
        summary={analysis?.summary || null}
        onOpenScanModal={() => setIsScanModalOpen(true)}
        onRescan={handleRescan}
        isLoading={isLoading}
      />

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        {analysis ? (
          <>
            {/* Left File Tree Explorer */}
            <FileExplorer
              nodes={analysis.nodes}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => setSelectedNodeId(id)}
              categoriesCount={analysis.summary.categories}
            />

            {/* Central React Flow Graph Canvas */}
            <div className="flex-1 h-full relative">
              <DependencyCanvas
                initialNodes={analysis.nodes}
                initialEdges={analysis.edges}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => setSelectedNodeId(id)}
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
                onNavigateToFile={(path) => setSelectedNodeId(path)}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-mono text-slate-400">Loading codebase map...</p>
            </div>
          </div>
        )}
      </main>

      {/* Ingestion Modal */}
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

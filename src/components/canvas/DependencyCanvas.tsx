"use client";

import React, { useMemo, useCallback } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import FileNode from "./FileNode";
import { GraphNodeData, GraphEdgeData } from "@/types/analyzer";
import { getLayoutedElements } from "@/lib/layout/dagre-layout";
import { ArrowDownRight, ArrowRight, RotateCcw, ZoomIn } from "lucide-react";

interface DependencyCanvasProps {
  initialNodes: GraphNodeData[];
  initialEdges: GraphEdgeData[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  affectedFileIds?: string[];
}

const nodeTypes = {
  fileNode: FileNode,
};

export default function DependencyCanvas({
  initialNodes,
  initialEdges,
  selectedNodeId,
  onSelectNode,
  affectedFileIds = [],
}: DependencyCanvasProps) {
  const [direction, setDirection] = React.useState<"TB" | "LR">("TB");

  // Transform GraphNodeData to React Flow Nodes
  const flowNodes: Node[] = useMemo(() => {
    return initialNodes.map((n) => {
      const isSelected = n.id === selectedNodeId;
      const isAffected = affectedFileIds.includes(n.id);
      return {
        id: n.id,
        type: "fileNode",
        position: { x: 0, y: 0 },
        data: {
          ...n,
          isBlastAffected: isAffected && !isSelected,
        },
        selected: isSelected,
      };
    });
  }, [initialNodes, selectedNodeId, affectedFileIds]);

  // Transform GraphEdgeData to React Flow Edges
  const flowEdges: Edge[] = useMemo(() => {
    return initialEdges.map((e) => {
      const isConnected =
        selectedNodeId && (e.source === selectedNodeId || e.target === selectedNodeId);
      const isAffectedEdge =
        selectedNodeId &&
        (affectedFileIds.includes(e.source) || affectedFileIds.includes(e.target));

      let strokeColor = "#334155";
      if (e.isCycle) {
        strokeColor = "#F43F5E"; // Red for cycle
      } else if (isConnected) {
        strokeColor = "#06B6D4"; // Cyan for active selection
      } else if (isAffectedEdge) {
        strokeColor = "#F59E0B"; // Amber for blast ripple
      }

      return {
        id: e.id,
        source: e.source,
        target: e.target,
        animated: isConnected || e.isCycle || false,
        className: isConnected ? "edge-flow-active" : "",
        style: {
          stroke: strokeColor,
          strokeWidth: isConnected ? 2.5 : e.isCycle ? 2 : 1.5,
          opacity: selectedNodeId ? (isConnected || isAffectedEdge ? 1 : 0.25) : 0.75,
        },
      };
    });
  }, [initialEdges, selectedNodeId, affectedFileIds]);

  // Compute Layout with Dagre
  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    return getLayoutedElements(flowNodes, flowEdges, direction);
  }, [flowNodes, flowEdges, direction]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  React.useEffect(() => {
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [layoutedNodes, layoutedEdges, setNodes, setEdges]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onSelectNode(node.id);
    },
    [onSelectNode]
  );

  const handlePaneClick = useCallback(() => {
    onSelectNode(null);
  }, [onSelectNode]);

  const toggleDirection = () => {
    setDirection((prev) => (prev === "TB" ? "LR" : "TB"));
  };

  return (
    <div className="w-full h-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.1}
        maxZoom={2.5}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1.5}
          color="#1E293B"
        />

        <Controls showInteractive={false} position="bottom-left" />

        <MiniMap
          nodeStrokeColor="#06B6D4"
          nodeColor="#1E293B"
          nodeBorderRadius={6}
          position="bottom-right"
          className="!m-4"
        />

        {/* Layout Direction & Quick Controls Panel */}
        <Panel position="top-right" className="!m-4">
          <div className="flex items-center gap-2 bg-[#0F1117] p-1.5 rounded-lg border border-[#232733] shadow-xl">
            <button
              onClick={toggleDirection}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-slate-300 hover:text-cyan-400 hover:bg-[#1A1D27] transition-colors"
              title="Toggle graph layout direction (Top-to-Bottom / Left-to-Right)"
            >
              {direction === "TB" ? (
                <>
                  <ArrowDownRight className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Vertical (TB)</span>
                </>
              ) : (
                <>
                  <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Horizontal (LR)</span>
                </>
              )}
            </button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

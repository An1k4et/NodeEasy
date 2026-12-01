"use client";

import React, { useMemo, useCallback, useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  useReactFlow,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import FileNode from "./FileNode";
import { GraphNodeData, GraphEdgeData } from "@/types/analyzer";
import { getLayoutedElements } from "@/lib/layout/dagre-layout";
import { ArrowDown, ArrowRight } from "lucide-react";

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

function ViewportSync({
  direction,
  selectedNodeId,
  nodeCount,
  onlyConnected,
  containerRef,
}: {
  direction: "TB" | "LR";
  selectedNodeId: string | null;
  nodeCount: number;
  onlyConnected: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { fitView } = useReactFlow();

  useEffect(() => {
    const id = window.setTimeout(() => {
      fitView({ padding: 0.14, duration: 220 });
    }, 40);
    return () => window.clearTimeout(id);
  }, [direction, selectedNodeId, nodeCount, onlyConnected, fitView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let timer: number | undefined;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        fitView({ padding: 0.14, duration: 180 });
      }, 60);
    });
    ro.observe(el);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [containerRef, fitView]);

  return null;
}

export default function DependencyCanvas({
  initialNodes,
  initialEdges,
  selectedNodeId,
  onSelectNode,
  affectedFileIds = [],
}: DependencyCanvasProps) {
  const [direction, setDirection] = useState<"TB" | "LR">("TB");
  const [onlyConnected, setOnlyConnected] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const visibleRawNodes = useMemo(() => {
    if (!onlyConnected) return initialNodes;
    return initialNodes.filter(
      (n) => n.inDegree > 0 || n.outDegree > 0 || n.id === selectedNodeId
    );
  }, [initialNodes, onlyConnected, selectedNodeId]);

  const flowNodes: Node[] = useMemo(() => {
    return visibleRawNodes.map((n) => {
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
  }, [visibleRawNodes, selectedNodeId, affectedFileIds]);

  const visibleNodeIds = useMemo(
    () => new Set(visibleRawNodes.map((n) => n.id)),
    [visibleRawNodes]
  );

  const flowEdges: Edge[] = useMemo(() => {
    return initialEdges
      .filter((e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target))
      .map((e) => {
        const isConnected =
          selectedNodeId && (e.source === selectedNodeId || e.target === selectedNodeId);
        const isAffectedEdge =
          selectedNodeId &&
          (affectedFileIds.includes(e.source) || affectedFileIds.includes(e.target));

        let strokeColor = "#323238";
        if (e.isCycle) {
          strokeColor = "#EF4444";
        } else if (isConnected) {
          strokeColor = "#38BDF8";
        } else if (isAffectedEdge) {
          strokeColor = "#F59E0B";
        }

        return {
          id: e.id,
          source: e.source,
          target: e.target,
          animated: Boolean(isConnected || e.isCycle),
          className: isConnected ? "edge-flow-active" : "",
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: strokeColor,
          },
          style: {
            stroke: strokeColor,
            strokeWidth: isConnected ? 2 : e.isCycle ? 1.75 : 1.25,
            opacity: selectedNodeId ? (isConnected || isAffectedEdge ? 1 : 0.16) : 0.72,
          },
        };
      });
  }, [initialEdges, visibleNodeIds, selectedNodeId, affectedFileIds]);

  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    return getLayoutedElements(flowNodes, flowEdges, direction);
  }, [flowNodes, flowEdges, direction]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  useEffect(() => {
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

  return (
    <div ref={containerRef} className="w-full h-full relative bg-[#0B0B0C]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.14 }}
        minZoom={0.12}
        maxZoom={2.2}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <ViewportSync
          direction={direction}
          selectedNodeId={selectedNodeId}
          nodeCount={layoutedNodes.length}
          onlyConnected={onlyConnected}
          containerRef={containerRef}
        />

        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.2}
          color="#1E1E22"
        />

        <Controls showInteractive={false} position="bottom-left" className="!m-3" />

        <MiniMap
          nodeStrokeColor="#3F3F46"
          nodeColor="#18181B"
          maskColor="rgba(11, 11, 12, 0.72)"
          nodeBorderRadius={3}
          position="bottom-right"
          className="!m-3 !w-[144px] !h-[92px]"
        />

        {/* Segmented Canvas Toolbar */}
        <Panel position="top-right" className="!m-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-[6px] bg-[#121214] border border-[#27272A] shadow-lg">
              <button
                onClick={() => setOnlyConnected(false)}
                className={`btn-tactile px-2.5 py-1 rounded-[4px] text-xs font-medium ${
                  !onlyConnected
                    ? "bg-[#27272A] text-[#F4F4F5]"
                    : "text-[#71717A] hover:text-[#E4E4E7]"
                }`}
                title="Show all project files"
              >
                All
              </button>
              <button
                onClick={() => setOnlyConnected(true)}
                className={`btn-tactile px-2.5 py-1 rounded-[4px] text-xs font-medium ${
                  onlyConnected
                    ? "bg-[#27272A] text-[#F4F4F5]"
                    : "text-[#71717A] hover:text-[#E4E4E7]"
                }`}
                title="Hide isolated files with no imports"
              >
                Linked
              </button>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-[6px] bg-[#121214] border border-[#27272A] shadow-lg">
              <button
                onClick={() => setDirection("TB")}
                className={`btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-medium ${
                  direction === "TB"
                    ? "bg-[#27272A] text-[#F4F4F5]"
                    : "text-[#71717A] hover:text-[#E4E4E7]"
                }`}
                title="Top-to-bottom dependency hierarchy"
              >
                <ArrowDown className="w-3 h-3" />
                <span>Vertical</span>
              </button>
              <button
                onClick={() => setDirection("LR")}
                className={`btn-tactile flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-medium ${
                  direction === "LR"
                    ? "bg-[#27272A] text-[#F4F4F5]"
                    : "text-[#71717A] hover:text-[#E4E4E7]"
                }`}
                title="Left-to-right dependency hierarchy"
              >
                <ArrowRight className="w-3 h-3" />
                <span>Horizontal</span>
              </button>
            </div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

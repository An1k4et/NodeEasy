import dagre from "@dagrejs/dagre";
import { Node, Edge } from "@xyflow/react";

const NODE_WIDTH = 256;
const NODE_HEIGHT = 118;

export function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: "TB" | "LR" = "TB"
): { nodes: Node[]; edges: Edge[] } {
  const connectedIds = new Set<string>();
  edges.forEach((e) => {
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  });

  const connectedNodes = nodes.filter((n) => connectedIds.has(n.id));
  const isolatedNodes = nodes.filter((n) => !connectedIds.has(n.id));

  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: 36,
    ranksep: 68,
    marginx: 24,
    marginy: 24,
  });

  connectedNodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    if (connectedIds.has(edge.source) && connectedIds.has(edge.target)) {
      dagreGraph.setEdge(edge.source, edge.target);
    }
  });

  if (connectedNodes.length > 0) {
    dagre.layout(dagreGraph);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const positionedConnected = connectedNodes.map((node) => {
    const pos = dagreGraph.node(node.id);
    const x = pos.x - NODE_WIDTH / 2;
    const y = pos.y - NODE_HEIGHT / 2;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x + NODE_WIDTH);
    maxY = Math.max(maxY, y + NODE_HEIGHT);
    return {
      ...node,
      position: { x, y },
    };
  });

  if (!isFinite(minX)) minX = 0;
  if (!isFinite(maxY)) maxY = 0;

  // Arrange standalone/isolated nodes in a compact horizontal shelf below the connected DAG
  // so they never stretch the graph into a single 2000px-wide line.
  const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(isolatedNodes.length))));
  const gapX = 24;
  const gapY = 24;
  const startY = connectedNodes.length > 0 ? maxY + 72 : 0;

  const positionedIsolated = isolatedNodes.map((node, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      ...node,
      position: {
        x: minX + col * (NODE_WIDTH + gapX),
        y: startY + row * (NODE_HEIGHT + gapY),
      },
    };
  });

  const positionMap = new Map<string, { x: number; y: number }>();
  [...positionedConnected, ...positionedIsolated].forEach((n) => {
    positionMap.set(n.id, n.position);
  });

  const layoutedNodes = nodes.map((node) => ({
    ...node,
    position: positionMap.get(node.id) || { x: 0, y: 0 },
  }));

  return { nodes: layoutedNodes, edges };
}

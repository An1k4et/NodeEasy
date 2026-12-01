import { buildCodebaseGraph } from "@/lib/analyzer/graph-builder";
import { parseSourceCode } from "@/lib/parser/universal-parser";
import { AnalysisResult, FileMetric } from "@/types/analyzer";

export function getDemoProject(): AnalysisResult {
  const sampleFiles: { path: string; content: string }[] = [
    {
      path: "src/app/page.tsx",
      content: `
import React from 'react';
import Header from '@/components/panels/Header';
import DependencyCanvas from '@/components/canvas/DependencyCanvas';
import FileExplorer from '@/components/panels/FileExplorer';
import InspectorDrawer from '@/components/panels/InspectorDrawer';
import { useGraphStore } from '@/hooks/useGraphStore';

export default function Page() {
  const { nodes, edges, selectedNode } = useGraphStore();
  return (
    <main className="flex h-screen flex-col">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <FileExplorer />
        <DependencyCanvas />
        {selectedNode && <InspectorDrawer />}
      </div>
    </main>
  );
}
      `,
    },
    {
      path: "src/components/canvas/DependencyCanvas.tsx",
      content: `
import React from 'react';
import { ReactFlow, MiniMap, Controls } from '@xyflow/react';
import FileNode from './FileNode';
import { getLayoutedElements } from '@/lib/layout/dagre-layout';
import { useGraphStore } from '@/hooks/useGraphStore';

export default function DependencyCanvas() {
  const { nodes, edges, selectNode } = useGraphStore();
  return (
    <div className="flex-1 h-full">
      <ReactFlow nodeTypes={{ fileNode: FileNode }} />
    </div>
  );
}
      `,
    },
    {
      path: "src/components/canvas/FileNode.tsx",
      content: `
import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { FileCategory, GraphNodeData } from '@/types/analyzer';
import { formatLoc } from '@/lib/utils';

export default function FileNode({ data }: { data: GraphNodeData }) {
  return (
    <div className="p-3 bg-surface border rounded-xl">
      <Handle type="target" position={Position.Top} />
      <h4>{data.label}</h4>
      <span>{formatLoc(data.loc)}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
      `,
    },
    {
      path: "src/components/panels/Header.tsx",
      content: `
import React from 'react';
import { Compass, FolderOpen } from 'lucide-react';
import { useGraphStore } from '@/hooks/useGraphStore';

export default function Header() {
  const { summary, openScanModal } = useGraphStore();
  return (
    <header className="h-14 border-b flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Compass />
        <h2>NodeEasy</h2>
      </div>
      <button onClick={openScanModal}>Scan Project</button>
    </header>
  );
}
      `,
    },
    {
      path: "src/components/panels/FileExplorer.tsx",
      content: `
import React, { useState } from 'react';
import { Search, FileCode } from 'lucide-react';
import { useGraphStore } from '@/hooks/useGraphStore';

export default function FileExplorer() {
  const { nodes, selectNode } = useGraphStore();
  const [query, setQuery] = useState('');
  return (
    <aside className="w-72 border-r p-2">
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
    </aside>
  );
}
      `,
    },
    {
      path: "src/components/panels/InspectorDrawer.tsx",
      content: `
import React, { useState } from 'react';
import { AlertTriangle, Code2 } from 'lucide-react';
import { useGraphStore } from '@/hooks/useGraphStore';
import { computeBlastRadius } from '@/lib/analyzer/graph-builder';

export default function InspectorDrawer() {
  const { selectedNode, fileMetrics } = useGraphStore();
  return (
    <aside className="w-96 border-l p-4">
      <h3>{selectedNode?.label}</h3>
    </aside>
  );
}
      `,
    },
    {
      path: "src/hooks/useGraphStore.ts",
      content: `
import { useState } from 'react';
import { GraphNodeData, GraphEdgeData, AnalysisSummary } from '@/types/analyzer';

export function useGraphStore() {
  const [nodes, setNodes] = useState<GraphNodeData[]>([]);
  const [edges, setEdges] = useState<GraphEdgeData[]>([]);
  const [selectedNode, setSelectedNode] = useState<GraphNodeData | null>(null);
  return { nodes, edges, selectedNode, selectNode: setSelectedNode };
}
      `,
    },
    {
      path: "src/lib/analyzer/graph-builder.ts",
      content: `
import { FileCategory, FileMetric, BlastRadiusResult } from '@/types/analyzer';

export function categorizeFile(path: string): FileCategory {
  return 'component';
}
export function computeBlastRadius(): BlastRadiusResult {
  return { score: 45, downstreamCount: 5 } as any;
}
export function buildCodebaseGraph() {
  return {} as any;
}
      `,
    },
    {
      path: "src/lib/layout/dagre-layout.ts",
      content: `
import dagre from '@dagrejs/dagre';
import { Node, Edge } from '@xyflow/react';

export function getLayoutedElements(nodes: Node[], edges: Edge[]) {
  return { nodes, edges };
}
      `,
    },
    {
      path: "src/lib/utils.ts",
      content: `
export function formatLoc(loc: number): string {
  return loc + ' LOC';
}
export function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
      `,
    },
    {
      path: "src/types/analyzer.ts",
      content: `
export type FileCategory = 'component' | 'page' | 'hook' | 'api' | 'util' | 'type';
export interface FileMetric { path: string; loc: number; }
export interface GraphNodeData { id: string; label: string; loc: number; }
export interface GraphEdgeData { id: string; source: string; target: string; }
export interface AnalysisSummary { projectName: string; totalFiles: number; }
      `,
    },
  ];

  const fileContents: Record<string, string> = {};
  const metrics: FileMetric[] = sampleFiles.map((sf) => {
    fileContents[sf.path] = sf.content.trim();
    return parseSourceCode(sf.path, sf.content);
  });

  return buildCodebaseGraph("NodeEasy (Cartograph Engine)", metrics, fileContents);
}

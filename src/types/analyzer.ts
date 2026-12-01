export type FileCategory =
  | "component"
  | "page"
  | "hook"
  | "api"
  | "util"
  | "type"
  | "config"
  | "style"
  | "other";

export interface FileMetric {
  path: string;
  name: string;
  extension: string;
  loc: number;
  sizeBytes: number;
  category: FileCategory;
  exports: string[];
  imports: ImportItem[];
  functions: string[];
}

export interface ImportItem {
  source: string; // e.g. './button' or 'lucide-react'
  resolvedPath?: string; // e.g. 'src/components/button.tsx'
  specifiers: string[]; // e.g. ['Button', 'ButtonProps']
  isInternal: boolean;
  isTypeOnly?: boolean;
}

export interface GraphNodeData {
  id: string; // full relative file path
  label: string; // file name
  fullPath: string;
  category: FileCategory;
  loc: number;
  exportsCount: number;
  inDegree: number; // files importing this
  outDegree: number; // files this imports
  blastRadiusScore: number; // 0 - 100 percentage
  functions: string[];
  exports: string[];
  isHighlighted?: boolean;
  isBlastAffected?: boolean;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  specifiers: string[];
  isTypeOnly?: boolean;
  isCycle?: boolean;
  isHighlighted?: boolean;
}

export interface BlastRadiusResult {
  rootFile: string;
  score: number; // 0 - 100
  affectedFiles: string[];
  downstreamCount: number;
  directDependents: string[];
  depthLevels: Record<string, number>;
}

export interface CircularDependency {
  cycle: string[];
}

export interface AnalysisSummary {
  projectName: string;
  totalFiles: number;
  totalLOC: number;
  totalEdges: number;
  externalPackages: string[];
  categories: Record<FileCategory, number>;
  orphanFiles: string[];
  circularDependencies: CircularDependency[];
  highestImpactFiles: { path: string; blastScore: number; dependentCount: number }[];
}

export interface AnalysisResult {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  fileMap: Record<string, FileMetric>;
  summary: AnalysisSummary;
  fileContents?: Record<string, string>; // for code viewer
}

import { create } from 'zustand';

export interface CommitFile {
  filename: string;
  status: 'added' | 'modified' | 'removed' | 'renamed';
  additions: number;
  deletions: number;
  changes: number;
}

export interface Commit {
  sha: string;
  message: string;
  date: string;
  author: string;
  avatar: string;
  files: CommitFile[];
}

export interface FileNode {
  path: string;
  name: string;
  type: 'file' | 'directory';
  extension: string;
  size: number;
  lastModified: string;
  modCount: number;
  addedAt: number; // commit index
  children?: FileNode[];
  x?: number;
  y?: number;
  z?: number;
}

export interface RepoData {
  name: string;
  fullName: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  createdAt: string;
  commits: Commit[];
  totalCommits: number;
}

interface AppState {
  // App state
  phase: 'landing' | 'loading' | 'visualizing';
  repoUrl: string;
  repoData: RepoData | null;
  error: string | null;

  // Playback
  isPlaying: boolean;
  currentCommitIndex: number;
  playbackSpeed: number;
  
  // Visualization
  fileTree: Map<string, FileNode>;
  activeFiles: Set<string>;
  highlightedFiles: Set<string>;
  selectedFile: string | null;
  spotlightAuthor: string | null;

  // Contributors
  contributors: Map<string, { name: string; avatar: string; commits: number }>;

  // Actions
  setPhase: (phase: 'landing' | 'loading' | 'visualizing') => void;
  setRepoUrl: (url: string) => void;
  setRepoData: (data: RepoData) => void;
  setError: (error: string | null) => void;
  setPlaying: (playing: boolean) => void;
  setCurrentCommitIndex: (index: number) => void;
  setPlaybackSpeed: (speed: number) => void;
  setSelectedFile: (file: string | null) => void;
  setSpotlightAuthor: (author: string | null) => void;
  stepForward: () => void;
  reset: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  phase: 'landing',
  repoUrl: '',
  repoData: null,
  error: null,
  isPlaying: false,
  currentCommitIndex: 0,
  playbackSpeed: 1,
  fileTree: new Map(),
  activeFiles: new Set(),
  highlightedFiles: new Set(),
  selectedFile: null,
  spotlightAuthor: null,
  contributors: new Map(),

  setPhase: (phase) => set({ phase }),
  setRepoUrl: (repoUrl) => set({ repoUrl }),
  setRepoData: (data) => set({ repoData: data }),
  setError: (error) => set({ error }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  setCurrentCommitIndex: (index) => {
    const state = get();
    if (!state.repoData) return;
    const clamped = Math.max(0, Math.min(index, state.repoData.commits.length - 1));
    
    // Rebuild active files up to this commit
    const activeFiles = new Set<string>();
    const fileTree = new Map<string, FileNode>();
    const contributors = new Map<string, { name: string; avatar: string; commits: number }>();
    const highlightedFiles = new Set<string>();

    for (let i = 0; i <= clamped; i++) {
      const commit = state.repoData.commits[i];
      
      // Track contributors
      const existing = contributors.get(commit.author);
      if (existing) {
        existing.commits++;
      } else {
        contributors.set(commit.author, {
          name: commit.author,
          avatar: commit.avatar,
          commits: 1
        });
      }

      for (const file of commit.files) {
        if (file.status === 'added' || file.status === 'modified' || file.status === 'renamed') {
          activeFiles.add(file.filename);
          const ext = file.filename.split('.').pop() || '';
          const existingFile = fileTree.get(file.filename);
          fileTree.set(file.filename, {
            path: file.filename,
            name: file.filename.split('/').pop() || file.filename,
            type: 'file',
            extension: ext,
            size: (existingFile?.size || 0) + file.additions - file.deletions,
            lastModified: commit.date,
            modCount: (existingFile?.modCount || 0) + 1,
            addedAt: existingFile?.addedAt ?? i,
          });
          if (i === clamped) {
            highlightedFiles.add(file.filename);
          }
        } else if (file.status === 'removed') {
          activeFiles.delete(file.filename);
          fileTree.delete(file.filename);
        }
      }
    }

    set({ currentCommitIndex: clamped, activeFiles, fileTree, contributors, highlightedFiles });
  },
  setSelectedFile: (selectedFile) => set({ selectedFile }),
  setSpotlightAuthor: (spotlightAuthor) => set({ spotlightAuthor }),

  stepForward: () => {
    const state = get();
    if (!state.repoData) return;
    if (state.currentCommitIndex < state.repoData.commits.length - 1) {
      get().setCurrentCommitIndex(state.currentCommitIndex + 1);
    } else {
      set({ isPlaying: false });
    }
  },

  reset: () => set({
    phase: 'landing',
    repoData: null,
    error: null,
    isPlaying: false,
    currentCommitIndex: 0,
    fileTree: new Map(),
    activeFiles: new Set(),
    highlightedFiles: new Set(),
    selectedFile: null,
    spotlightAuthor: null,
    contributors: new Map(),
  }),
}));

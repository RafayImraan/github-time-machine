import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';
import { getFileColor } from '../github';

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
  extension: string;
  modCount: number;
  size: number;
}

function buildTree(paths: string[], fileTree: Map<string, { modCount: number; size: number; extension: string }>): TreeNode[] {
  const root: TreeNode[] = [];
  const dirMap = new Map<string, TreeNode>();

  const getOrCreateDir = (parts: string[], upTo: number): TreeNode[] => {
    const path = parts.slice(0, upTo).join('/');
    if (dirMap.has(path)) return dirMap.get(path)!.children;

    let parent = root;
    for (let i = 0; i < upTo; i++) {
      const partPath = parts.slice(0, i + 1).join('/');
      if (!dirMap.has(partPath)) {
        const node: TreeNode = {
          name: parts[i],
          path: partPath,
          isDir: true,
          children: [],
          extension: '',
          modCount: 0,
          size: 0,
        };
        parent.push(node);
        dirMap.set(partPath, node);
        parent = node.children;
      } else {
        parent = dirMap.get(partPath)!.children;
      }
    }
    return parent;
  };

  for (const p of paths) {
    const parts = p.split('/');
    if (parts.length === 1) {
      const meta = fileTree.get(p);
      root.push({
        name: p,
        path: p,
        isDir: false,
        children: [],
        extension: p.split('.').pop() || '',
        modCount: meta?.modCount || 0,
        size: meta?.size || 0,
      });
    } else {
      const parent = getOrCreateDir(parts, parts.length - 1);
      const meta = fileTree.get(p);
      parent.push({
        name: parts[parts.length - 1],
        path: p,
        isDir: false,
        children: [],
        extension: parts[parts.length - 1].split('.').pop() || '',
        modCount: meta?.modCount || 0,
        size: meta?.size || 0,
      });
    }
  }

  // Sort: dirs first, then files alphabetically
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const n of nodes) if (n.isDir) sortNodes(n.children);
  };
  sortNodes(root);

  return root;
}

function TreeRow({
  node,
  depth,
  selectedFile,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  selectedFile: string | null;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  const isSelected = node.path === selectedFile;

  const heatColor = useMemo(() => {
    if (node.isDir) return 'transparent';
    const heat = Math.min(node.modCount / 10, 1);
    const r = Math.round(212 + (heat * 43));
    const g = Math.round(160 - (heat * 128));
    const b = Math.round(23 - (heat * 23));
    return `rgb(${r},${g},${b})`;
  }, [node.isDir, node.modCount]);

  return (
    <>
      <div
        className="flex items-center gap-1.5 px-2 py-0.5 rounded cursor-pointer transition-all group"
        style={{
          paddingLeft: `${8 + depth * 14}px`,
          background: isSelected ? 'rgba(212,160,23,0.12)' : 'transparent',
        }}
        onClick={() => {
          if (node.isDir) setOpen(!open);
          else onSelect(node.path);
        }}
        onMouseEnter={e => {
          if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'rgba(212,160,23,0.05)';
        }}
        onMouseLeave={e => {
          if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
        }}
      >
        {/* Indent line */}
        {depth > 0 && (
          <div
            className="absolute"
            style={{
              left: `${depth * 14}px`,
              width: '1px',
              height: '100%',
              background: 'rgba(212,160,23,0.06)',
            }}
          />
        )}

        {/* Icon */}
        {node.isDir ? (
          <svg
            width="11" height="11" viewBox="0 0 24 24" fill="none"
            stroke="rgba(212,160,23,0.5)" strokeWidth="2"
            style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }}
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        ) : (
          <div
            className="w-2 h-2 rounded-sm flex-shrink-0"
            style={{ background: getFileColor(node.extension), opacity: 0.8 }}
          />
        )}

        {/* Name */}
        <span
          className="text-[11px] truncate flex-1"
          style={{
            color: isSelected ? '#f9d98a' : node.isDir ? '#c8ccd8' : '#94a3b8',
            fontFamily: 'monospace',
          }}
        >
          {node.name}
        </span>

        {/* Modification heat dot */}
        {!node.isDir && node.modCount > 0 && (
          <div
            className="w-1.5 h-1.5 rounded-full flex-shrink-0 opacity-60"
            style={{ background: heatColor }}
            title={`Modified ${node.modCount}×`}
          />
        )}
      </div>

      {node.isDir && open && (
        <div>
          {node.children.map(child => (
            <TreeRow
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedFile={selectedFile}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function FileExplorer() {
  const store = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const tree = useMemo(() => {
    const paths = Array.from(store.fileTree.keys());
    const filtered = search
      ? paths.filter(p => p.toLowerCase().includes(search.toLowerCase()))
      : paths;
    return buildTree(filtered, store.fileTree);
  }, [store.fileTree, search]);

  const totalFiles = store.fileTree.size;

  if (totalFiles === 0) return null;

  return (
    <div
      className="absolute right-3 md:right-4 z-20 pointer-events-auto hidden lg:block"
      style={{ bottom: '7.5rem', top: '5.5rem' }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 16, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mb-2 rounded-xl overflow-hidden flex flex-col"
            style={{
              width: 220,
              maxHeight: 'calc(100% - 48px)',
              background: 'linear-gradient(160deg, rgba(14,14,24,0.98), rgba(8,8,16,0.99))',
              border: '1px solid rgba(212,160,23,0.14)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
            }}
          >
            {/* Gold top accent */}
            <div className="h-px w-full flex-shrink-0" style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.5), transparent)' }} />

            {/* Header */}
            <div className="px-3 py-2.5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(212,160,23,0.07)' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: '#d4a017' }}>
                  ◈ Files
                </span>
                <span className="text-platinum-600 text-[10px] font-mono">{totalFiles}</span>
              </div>
              {/* Search */}
              <div className="relative">
                <svg className="absolute left-2 top-1/2 -translate-y-1/2" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#6b7190" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Filter files..."
                  className="w-full pl-6 pr-2 py-1 text-[11px] rounded outline-none"
                  style={{
                    background: 'rgba(212,160,23,0.05)',
                    border: '1px solid rgba(212,160,23,0.1)',
                    color: '#c8ccd8',
                    fontFamily: 'monospace',
                  }}
                />
              </div>
            </div>

            {/* Tree */}
            <div className="overflow-y-auto flex-1 py-1 relative" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(212,160,23,0.15) transparent' }}>
              {tree.length === 0 ? (
                <div className="px-3 py-4 text-center text-platinum-600 text-[11px]">No files match</div>
              ) : (
                tree.map(node => (
                  <TreeRow
                    key={node.path}
                    node={node}
                    depth={0}
                    selectedFile={store.selectedFile}
                    onSelect={(path) => store.setSelectedFile(path === store.selectedFile ? null : path)}
                  />
                ))
              )}
            </div>

            {/* Heat legend */}
            <div
              className="px-3 py-2 flex-shrink-0 flex items-center gap-2"
              style={{ borderTop: '1px solid rgba(212,160,23,0.06)' }}
            >
              <span className="text-platinum-700 text-[9px]">Churn:</span>
              <div className="flex gap-0.5">
                {[0.1, 0.3, 0.5, 0.7, 0.9, 1].map((h, i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-sm"
                    style={{
                      background: `rgb(${Math.round(212 + h * 43)},${Math.round(160 - h * 128)},${Math.round(23 - h * 23)})`,
                      opacity: 0.7,
                    }}
                  />
                ))}
              </div>
              <span className="text-platinum-700 text-[9px]">hot</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <div className="flex justify-end">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all"
          style={{
            background: isOpen
              ? 'linear-gradient(135deg, rgba(212,160,23,0.15), rgba(212,160,23,0.08))'
              : 'linear-gradient(135deg, rgba(14,14,24,0.95), rgba(8,8,16,0.97))',
            border: `1px solid ${isOpen ? 'rgba(212,160,23,0.35)' : 'rgba(212,160,23,0.12)'}`,
            boxShadow: isOpen ? '0 0 24px rgba(212,160,23,0.1)' : '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isOpen ? '#f9d98a' : '#6b7190'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
          <span className="text-[11px] font-semibold" style={{ color: isOpen ? '#f9d98a' : '#6b7190' }}>
            Explorer
          </span>
          <svg
            width="10" height="10" viewBox="0 0 24 24" fill="none"
            stroke={isOpen ? '#f9d98a' : '#6b7190'} strokeWidth="2"
            style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      </div>
    </div>
  );
}

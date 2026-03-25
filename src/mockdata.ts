import type { RepoData, Commit } from './store';

// Generates a realistic mock "React-like" repo history for demo mode
// Zero API calls needed!

const AUTHORS = [
  { name: 'dan_abramov', avatar: 'https://ui-avatars.com/api/?name=DA&background=6366f1&color=fff&bold=true' },
  { name: 'sophiebits', avatar: 'https://ui-avatars.com/api/?name=SB&background=ec4899&color=fff&bold=true' },
  { name: 'acdlite', avatar: 'https://ui-avatars.com/api/?name=AC&background=22d3ee&color=fff&bold=true' },
  { name: 'sebmarkbage', avatar: 'https://ui-avatars.com/api/?name=SM&background=10b981&color=fff&bold=true' },
  { name: 'gaearon', avatar: 'https://ui-avatars.com/api/?name=GA&background=f97316&color=fff&bold=true' },
  { name: 'rickhanlonii', avatar: 'https://ui-avatars.com/api/?name=RH&background=8b5cf6&color=fff&bold=true' },
  { name: 'lunaruan', avatar: 'https://ui-avatars.com/api/?name=LR&background=ef4444&color=fff&bold=true' },
  { name: 'tyao1', avatar: 'https://ui-avatars.com/api/?name=TY&background=14b8a6&color=fff&bold=true' },
];



function randomSha(): string {
  return Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

// Predefined commit timeline that tells a story
interface CommitTemplate {
  message: string;
  files: { filename: string; status: 'added' | 'modified' | 'removed' | 'renamed' }[];
  author?: number; // index into AUTHORS
}

const COMMIT_STORY: CommitTemplate[] = [
  // === Phase 1: Project inception ===
  {
    message: 'Initial commit 🎉',
    author: 0,
    files: [
      { filename: 'README.md', status: 'added' },
      { filename: 'package.json', status: 'added' },
      { filename: '.gitignore', status: 'added' },
      { filename: 'LICENSE', status: 'added' },
    ],
  },
  {
    message: 'Add basic project structure',
    author: 0,
    files: [
      { filename: 'src/index.js', status: 'added' },
      { filename: 'src/core/Component.js', status: 'added' },
      { filename: 'src/core/Element.js', status: 'added' },
      { filename: 'src/core/utils.js', status: 'added' },
    ],
  },
  {
    message: 'Set up build configuration',
    files: [
      { filename: 'webpack.config.js', status: 'added' },
      { filename: 'babel.config.js', status: 'added' },
      { filename: '.eslintrc.json', status: 'added' },
      { filename: 'tsconfig.json', status: 'added' },
    ],
  },
  {
    message: 'Add virtual DOM implementation',
    author: 1,
    files: [
      { filename: 'src/vdom/createElement.js', status: 'added' },
      { filename: 'src/vdom/diff.js', status: 'added' },
      { filename: 'src/vdom/patch.js', status: 'added' },
      { filename: 'src/vdom/types.js', status: 'added' },
      { filename: 'src/vdom/index.js', status: 'added' },
    ],
  },
  // === Phase 2: Core development ===
  {
    message: 'Implement component lifecycle methods',
    author: 2,
    files: [
      { filename: 'src/core/Component.js', status: 'modified' },
      { filename: 'src/core/lifecycle.js', status: 'added' },
      { filename: 'src/core/updater.js', status: 'added' },
    ],
  },
  {
    message: 'Add setState and state management',
    author: 0,
    files: [
      { filename: 'src/core/Component.js', status: 'modified' },
      { filename: 'src/core/state.js', status: 'added' },
      { filename: 'src/core/scheduler.js', status: 'added' },
    ],
  },
  {
    message: 'Add JSX transform support',
    files: [
      { filename: 'src/jsx/transform.js', status: 'added' },
      { filename: 'src/jsx/parser.js', status: 'added' },
      { filename: 'babel.config.js', status: 'modified' },
    ],
  },
  {
    message: 'Implement event system',
    author: 3,
    files: [
      { filename: 'src/events/SyntheticEvent.js', status: 'added' },
      { filename: 'src/events/EventPlugin.js', status: 'added' },
      { filename: 'src/events/EventPropagation.js', status: 'added' },
      { filename: 'src/events/index.js', status: 'added' },
    ],
  },
  {
    message: 'Add test infrastructure',
    files: [
      { filename: 'jest.config.js', status: 'added' },
      { filename: 'tests/setup.js', status: 'added' },
      { filename: 'tests/Component.test.js', status: 'added' },
      { filename: 'tests/vdom.test.js', status: 'added' },
    ],
  },
  {
    message: 'Add prop types validation',
    author: 4,
    files: [
      { filename: 'src/core/PropTypes.js', status: 'added' },
      { filename: 'src/core/Component.js', status: 'modified' },
    ],
  },
  // === Phase 3: Features ===
  {
    message: 'Implement context API',
    author: 2,
    files: [
      { filename: 'src/core/Context.js', status: 'added' },
      { filename: 'src/core/Provider.js', status: 'added' },
      { filename: 'src/core/Consumer.js', status: 'added' },
    ],
  },
  {
    message: 'Add refs support (createRef, forwardRef)',
    author: 1,
    files: [
      { filename: 'src/core/Ref.js', status: 'added' },
      { filename: 'src/core/forwardRef.js', status: 'added' },
      { filename: 'src/core/Component.js', status: 'modified' },
    ],
  },
  {
    message: 'Add error boundaries',
    author: 0,
    files: [
      { filename: 'src/core/ErrorBoundary.js', status: 'added' },
      { filename: 'src/core/lifecycle.js', status: 'modified' },
      { filename: 'tests/ErrorBoundary.test.js', status: 'added' },
    ],
  },
  {
    message: 'Implement portal rendering',
    author: 3,
    files: [
      { filename: 'src/dom/Portal.js', status: 'added' },
      { filename: 'src/dom/index.js', status: 'added' },
      { filename: 'src/dom/render.js', status: 'added' },
    ],
  },
  {
    message: 'Add suspense and lazy loading',
    author: 2,
    files: [
      { filename: 'src/core/Suspense.js', status: 'added' },
      { filename: 'src/core/lazy.js', status: 'added' },
      { filename: 'src/core/Component.js', status: 'modified' },
    ],
  },
  {
    message: 'Performance: Implement shouldComponentUpdate memo',
    author: 5,
    files: [
      { filename: 'src/core/memo.js', status: 'added' },
      { filename: 'src/core/PureComponent.js', status: 'added' },
      { filename: 'src/core/shallowEqual.js', status: 'added' },
    ],
  },
  {
    message: 'Migrate to monorepo structure (packages/)',
    author: 0,
    files: [
      { filename: 'packages/core/package.json', status: 'added' },
      { filename: 'packages/core/src/index.js', status: 'added' },
      { filename: 'packages/dom/package.json', status: 'added' },
      { filename: 'packages/dom/src/index.js', status: 'added' },
      { filename: 'packages/shared/package.json', status: 'added' },
      { filename: 'packages/shared/src/index.js', status: 'added' },
      { filename: 'lerna.json', status: 'added' },
      { filename: 'src/index.js', status: 'removed' },
    ],
  },
  // === Phase 4: The big one - Hooks ===
  {
    message: 'Add Fragment support',
    files: [
      { filename: 'packages/core/src/Fragment.js', status: 'added' },
      { filename: 'packages/core/src/index.js', status: 'modified' },
    ],
  },
  {
    message: 'Add StrictMode for development warnings',
    author: 4,
    files: [
      { filename: 'packages/core/src/StrictMode.js', status: 'added' },
      { filename: 'packages/core/src/index.js', status: 'modified' },
    ],
  },
  {
    message: 'RFC: Implement Fiber reconciler architecture 🏗️',
    author: 1,
    files: [
      { filename: 'packages/reconciler/package.json', status: 'added' },
      { filename: 'packages/reconciler/src/Fiber.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberWorkLoop.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberScheduler.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberCommitWork.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberBeginWork.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberCompleteWork.js', status: 'added' },
      { filename: 'packages/reconciler/src/index.js', status: 'added' },
    ],
  },
  {
    message: '✨ Implement React Hooks (useState, useEffect) ✨',
    author: 0,
    files: [
      { filename: 'packages/core/src/hooks/useState.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useEffect.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useContext.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useReducer.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useCallback.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useMemo.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useRef.js', status: 'added' },
      { filename: 'packages/core/src/hooks/index.js', status: 'added' },
      { filename: 'packages/core/src/index.js', status: 'modified' },
    ],
  },
  {
    message: 'Add useLayoutEffect and useImperativeHandle hooks',
    author: 2,
    files: [
      { filename: 'packages/core/src/hooks/useLayoutEffect.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useImperativeHandle.js', status: 'added' },
      { filename: 'packages/core/src/hooks/index.js', status: 'modified' },
    ],
  },
  {
    message: 'Add useDebugValue and useId hooks',
    author: 5,
    files: [
      { filename: 'packages/core/src/hooks/useDebugValue.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useId.js', status: 'added' },
      { filename: 'packages/core/src/hooks/index.js', status: 'modified' },
    ],
  },
  {
    message: 'Add comprehensive hooks tests',
    author: 6,
    files: [
      { filename: 'tests/hooks/useState.test.js', status: 'added' },
      { filename: 'tests/hooks/useEffect.test.js', status: 'added' },
      { filename: 'tests/hooks/useReducer.test.js', status: 'added' },
      { filename: 'tests/hooks/useContext.test.js', status: 'added' },
      { filename: 'tests/hooks/useMemo.test.js', status: 'added' },
    ],
  },
  // === Phase 5: Concurrent mode ===
  {
    message: 'Begin concurrent rendering experiments',
    author: 3,
    files: [
      { filename: 'packages/reconciler/src/FiberConcurrent.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberLane.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberWorkLoop.js', status: 'modified' },
    ],
  },
  {
    message: 'Add startTransition API',
    author: 2,
    files: [
      { filename: 'packages/core/src/startTransition.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useTransition.js', status: 'added' },
      { filename: 'packages/core/src/hooks/useDeferredValue.js', status: 'added' },
    ],
  },
  {
    message: 'Add Suspense SSR streaming support',
    author: 1,
    files: [
      { filename: 'packages/server/package.json', status: 'added' },
      { filename: 'packages/server/src/index.js', status: 'added' },
      { filename: 'packages/server/src/renderToStream.js', status: 'added' },
      { filename: 'packages/server/src/renderToString.js', status: 'added' },
    ],
  },
  {
    message: 'Add useSyncExternalStore hook',
    author: 0,
    files: [
      { filename: 'packages/core/src/hooks/useSyncExternalStore.js', status: 'added' },
      { filename: 'packages/core/src/hooks/index.js', status: 'modified' },
    ],
  },
  {
    message: 'Add automatic batching for state updates',
    author: 5,
    files: [
      { filename: 'packages/reconciler/src/FiberBatching.js', status: 'added' },
      { filename: 'packages/reconciler/src/FiberScheduler.js', status: 'modified' },
      { filename: 'packages/dom/src/events.js', status: 'modified' },
    ],
  },
  // === Phase 6: TypeScript migration ===
  {
    message: 'Begin TypeScript migration 🔄',
    author: 7,
    files: [
      { filename: 'packages/core/src/index.ts', status: 'added' },
      { filename: 'packages/core/src/types.ts', status: 'added' },
      { filename: 'packages/core/src/Component.ts', status: 'added' },
      { filename: 'packages/core/src/Component.js', status: 'removed' },
      { filename: 'tsconfig.json', status: 'modified' },
    ],
  },
  {
    message: 'Migrate hooks to TypeScript',
    author: 7,
    files: [
      { filename: 'packages/core/src/hooks/useState.ts', status: 'added' },
      { filename: 'packages/core/src/hooks/useEffect.ts', status: 'added' },
      { filename: 'packages/core/src/hooks/useContext.ts', status: 'added' },
      { filename: 'packages/core/src/hooks/useState.js', status: 'removed' },
      { filename: 'packages/core/src/hooks/useEffect.js', status: 'removed' },
      { filename: 'packages/core/src/hooks/useContext.js', status: 'removed' },
    ],
  },
  {
    message: 'Migrate reconciler to TypeScript',
    author: 6,
    files: [
      { filename: 'packages/reconciler/src/Fiber.ts', status: 'added' },
      { filename: 'packages/reconciler/src/FiberWorkLoop.ts', status: 'added' },
      { filename: 'packages/reconciler/src/Fiber.js', status: 'removed' },
      { filename: 'packages/reconciler/src/FiberWorkLoop.js', status: 'removed' },
    ],
  },
  // === Phase 7: Modern features ===
  {
    message: 'Add React Server Components support 🚀',
    author: 0,
    files: [
      { filename: 'packages/server-components/package.json', status: 'added' },
      { filename: 'packages/server-components/src/index.ts', status: 'added' },
      { filename: 'packages/server-components/src/FlightServer.ts', status: 'added' },
      { filename: 'packages/server-components/src/FlightClient.ts', status: 'added' },
      { filename: 'packages/server-components/src/parser.ts', status: 'added' },
    ],
  },
  {
    message: 'Add use() hook for reading promises and context',
    author: 2,
    files: [
      { filename: 'packages/core/src/hooks/use.ts', status: 'added' },
      { filename: 'packages/core/src/hooks/index.ts', status: 'modified' },
      { filename: 'tests/hooks/use.test.ts', status: 'added' },
    ],
  },
  {
    message: 'Add useFormStatus and useFormState hooks',
    author: 5,
    files: [
      { filename: 'packages/dom/src/hooks/useFormStatus.ts', status: 'added' },
      { filename: 'packages/dom/src/hooks/useFormState.ts', status: 'added' },
      { filename: 'packages/dom/src/hooks/index.ts', status: 'added' },
    ],
  },
  {
    message: 'Add useOptimistic hook',
    author: 0,
    files: [
      { filename: 'packages/core/src/hooks/useOptimistic.ts', status: 'added' },
      { filename: 'packages/core/src/hooks/index.ts', status: 'modified' },
    ],
  },
  {
    message: 'Add React Compiler (React Forget) experimental',
    author: 3,
    files: [
      { filename: 'packages/compiler/package.json', status: 'added' },
      { filename: 'packages/compiler/src/index.ts', status: 'added' },
      { filename: 'packages/compiler/src/HIR.ts', status: 'added' },
      { filename: 'packages/compiler/src/Codegen.ts', status: 'added' },
      { filename: 'packages/compiler/src/Optimizer.ts', status: 'added' },
      { filename: 'packages/compiler/src/Analysis.ts', status: 'added' },
    ],
  },
  // === Phase 8: Docs and ecosystem ===
  {
    message: 'Revamp documentation site (react.dev)',
    author: 4,
    files: [
      { filename: 'docs/src/pages/index.tsx', status: 'added' },
      { filename: 'docs/src/pages/learn.tsx', status: 'added' },
      { filename: 'docs/src/pages/reference.tsx', status: 'added' },
      { filename: 'docs/src/components/Layout.tsx', status: 'added' },
      { filename: 'docs/src/components/Sidebar.tsx', status: 'added' },
      { filename: 'docs/src/styles/global.css', status: 'added' },
      { filename: 'docs/package.json', status: 'added' },
    ],
  },
  {
    message: 'Update CI/CD pipeline',
    author: 6,
    files: [
      { filename: '.github/workflows/ci.yml', status: 'added' },
      { filename: '.github/workflows/release.yml', status: 'added' },
      { filename: '.github/CONTRIBUTING.md', status: 'added' },
      { filename: '.github/ISSUE_TEMPLATE.md', status: 'added' },
    ],
  },
  {
    message: 'Add performance benchmarks',
    author: 7,
    files: [
      { filename: 'benchmarks/fiber.bench.ts', status: 'added' },
      { filename: 'benchmarks/hooks.bench.ts', status: 'added' },
      { filename: 'benchmarks/reconciler.bench.ts', status: 'added' },
      { filename: 'benchmarks/setup.ts', status: 'added' },
    ],
  },
  {
    message: 'Add DevTools integration improvements',
    author: 1,
    files: [
      { filename: 'packages/devtools/package.json', status: 'added' },
      { filename: 'packages/devtools/src/index.ts', status: 'added' },
      { filename: 'packages/devtools/src/hook.ts', status: 'added' },
      { filename: 'packages/devtools/src/renderer.ts', status: 'added' },
    ],
  },
  {
    message: 'Add Activity component for concurrent rendering',
    author: 2,
    files: [
      { filename: 'packages/core/src/Activity.ts', status: 'added' },
      { filename: 'packages/reconciler/src/FiberActivity.ts', status: 'added' },
      { filename: 'tests/Activity.test.ts', status: 'added' },
    ],
  },
  {
    message: 'Fix: Resolve hydration mismatch warnings (#28456)',
    author: 3,
    files: [
      { filename: 'packages/dom/src/hydration.ts', status: 'modified' },
      { filename: 'packages/server/src/renderToStream.js', status: 'modified' },
      { filename: 'tests/hydration.test.ts', status: 'added' },
    ],
  },
  {
    message: 'Optimize bundle size - tree shake unused modules',
    author: 5,
    files: [
      { filename: 'packages/core/rollup.config.js', status: 'added' },
      { filename: 'packages/dom/rollup.config.js', status: 'added' },
      { filename: 'packages/core/src/index.ts', status: 'modified' },
    ],
  },
  {
    message: 'Add React 19 release notes and CHANGELOG',
    author: 0,
    files: [
      { filename: 'CHANGELOG.md', status: 'added' },
      { filename: 'README.md', status: 'modified' },
      { filename: 'packages/core/package.json', status: 'modified' },
      { filename: 'packages/dom/package.json', status: 'modified' },
    ],
  },
  {
    message: 'v19.0.0 — The future of React 🚀🎉',
    author: 0,
    files: [
      { filename: 'package.json', status: 'modified' },
      { filename: 'packages/core/package.json', status: 'modified' },
      { filename: 'packages/dom/package.json', status: 'modified' },
      { filename: 'packages/server/package.json', status: 'modified' },
      { filename: 'packages/reconciler/package.json', status: 'modified' },
    ],
  },
];

export function generateMockRepoData(): RepoData {
  // Generate dates spanning from 2013 to 2024
  const startDate = new Date('2013-05-29T04:00:00Z');
  const endDate = new Date('2024-12-15T12:00:00Z');
  const totalMs = endDate.getTime() - startDate.getTime();

  const commits: Commit[] = COMMIT_STORY.map((template, i) => {
    const fraction = i / (COMMIT_STORY.length - 1);
    // Non-linear time progression - more commits cluster toward the end
    const timeFraction = Math.pow(fraction, 0.7);
    const commitDate = new Date(startDate.getTime() + timeFraction * totalMs);

    const authorIdx = template.author ?? Math.floor(Math.random() * AUTHORS.length);
    const author = AUTHORS[authorIdx];

    return {
      sha: randomSha(),
      message: template.message,
      date: commitDate.toISOString(),
      author: author.name,
      avatar: author.avatar,
      files: template.files.map((f) => ({
        filename: f.filename,
        status: f.status,
        additions: f.status === 'added' ? 20 + Math.floor(Math.random() * 200) : Math.floor(Math.random() * 50),
        deletions: f.status === 'removed' ? 20 + Math.floor(Math.random() * 100) : Math.floor(Math.random() * 30),
        changes: Math.floor(Math.random() * 100),
      })),
    };
  });

  return {
    name: 'react',
    fullName: 'facebook/react',
    description: 'The library for web and native user interfaces. (Demo Mode — no API calls)',
    stars: 228000,
    forks: 46500,
    language: 'JavaScript',
    createdAt: '2013-05-24T16:15:54Z',
    commits,
    totalCommits: commits.length,
  };
}

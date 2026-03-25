import type { Commit, RepoData } from './store';

function parseRepoUrl(url: string): { owner: string; repo: string } | null {
  const cleaned = url.trim();
  if (!cleaned) return null;

  const normalize = (owner: string, repo: string) => {
    const normalizedOwner = owner.trim();
    const normalizedRepo = repo.trim().replace(/\.git$/i, '');

    if (!normalizedOwner || !normalizedRepo) return null;
    return { owner: normalizedOwner, repo: normalizedRepo };
  };

  const sshMatch = cleaned.match(/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?\/?$/i);
  if (sshMatch) {
    return normalize(sshMatch[1], sshMatch[2]);
  }

  const looksLikeUrl = /^[a-z]+:\/\//i.test(cleaned) || /^github\.com\//i.test(cleaned);
  if (looksLikeUrl) {
    try {
      const parsedUrl = new URL(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
      if (!/^(www\.)?github\.com$/i.test(parsedUrl.hostname)) return null;

      const [owner, repo] = parsedUrl.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
      if (owner && repo) {
        return normalize(owner, repo);
      }
    } catch {
      return null;
    }
  }

  const shortMatch = cleaned.replace(/\/+$/, '').match(/^([^/\s]+)\/([^/\s]+)$/);
  if (shortMatch) {
    return normalize(shortMatch[1], shortMatch[2]);
  }

  return null;
}

// Module-level token storage
let _githubToken: string | null = null;

export function setGitHubToken(token: string | null) {
  _githubToken = token;
}

export function getGitHubToken(): string | null {
  return _githubToken;
}

async function fetchJSON(url: string) {
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
  };
  if (_githubToken) {
    headers['Authorization'] = `Bearer ${_githubToken}`;
  }

  const res = await fetch(url, { headers });
  
  if (!res.ok) {
    if (res.status === 403) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      const resetTime = res.headers.get('x-ratelimit-reset');
      let message = 'GitHub API rate limit exceeded.';
      
      if (remaining === '0' && resetTime) {
        const resetDate = new Date(parseInt(resetTime) * 1000);
        const minutesLeft = Math.ceil((resetDate.getTime() - Date.now()) / 60000);
        message += ` Resets in ${minutesLeft} minute${minutesLeft !== 1 ? 's' : ''}.`;
      }
      
      if (!_githubToken) {
        message += '\n\nTo increase your limit from 60 to 5,000 requests/hour, add a GitHub Personal Access Token (Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate).';
      }
      
      throw new Error(message);
    }
    if (res.status === 404) throw new Error('Repository not found. Make sure it\'s a public repo.');
    if (res.status === 401) throw new Error('Invalid GitHub token. Please check your Personal Access Token.');
    throw new Error(`GitHub API error: ${res.status}`);
  }
  return res.json();
}

export async function fetchRepoData(
  repoUrl: string,
  onProgress?: (msg: string, pct: number) => void
): Promise<RepoData> {
  const parsed = parseRepoUrl(repoUrl);
  if (!parsed) throw new Error('Invalid GitHub URL. Try: owner/repo or https://github.com/owner/repo');

  const { owner, repo } = parsed;

  onProgress?.('Fetching repository info...', 5);

  // Fetch repo info
  const repoInfo = await fetchJSON(`https://api.github.com/repos/${owner}/${repo}`);

  onProgress?.('Fetching commit history...', 15);

  // Fetch commits (paginated, get up to 200 for demo)
  const allCommits: Commit[] = [];
  const maxPages = 7;
  const perPage = 30;

  for (let page = 1; page <= maxPages; page++) {
    onProgress?.(`Fetching commits (page ${page}/${maxPages})...`, 15 + (page / maxPages) * 40);
    
    try {
      const commits = await fetchJSON(
        `https://api.github.com/repos/${owner}/${repo}/commits?per_page=${perPage}&page=${page}`
      );
      
      if (!commits.length) break;

      for (const c of commits) {
        allCommits.push({
          sha: c.sha,
          message: c.commit?.message || 'No message',
          date: c.commit?.author?.date || c.commit?.committer?.date || '',
          author: c.author?.login || c.commit?.author?.name || 'unknown',
          avatar: c.author?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.commit?.author?.name || 'U')}&background=6366f1&color=fff`,
          files: [],
        });
      }
    } catch {
      break;
    }
  }

  if (allCommits.length === 0) {
    throw new Error('No commits found in this repository.');
  }

  // Reverse to chronological order
  allCommits.reverse();

  onProgress?.('Fetching file changes for commits...', 60);

  // Fetch file details for each commit (limit to avoid rate limits)
  const commitLimit = Math.min(allCommits.length, _githubToken ? 150 : 50);
  const step = allCommits.length > commitLimit 
    ? Math.floor(allCommits.length / commitLimit) 
    : 1;

  const sampledCommits: Commit[] = [];
  
  for (let i = 0; i < allCommits.length; i += step) {
    sampledCommits.push(allCommits[i]);
  }
  // Always include last commit
  if (sampledCommits[sampledCommits.length - 1]?.sha !== allCommits[allCommits.length - 1]?.sha) {
    sampledCommits.push(allCommits[allCommits.length - 1]);
  }

  for (let i = 0; i < sampledCommits.length; i++) {
    const commit = sampledCommits[i];
    const pct = 60 + (i / sampledCommits.length) * 35;
    onProgress?.(`Analyzing commit ${i + 1}/${sampledCommits.length}...`, pct);

    try {
      const detail = await fetchJSON(
        `https://api.github.com/repos/${owner}/${repo}/commits/${commit.sha}`
      );
      
      commit.files = (detail.files || []).map((f: Record<string, unknown>) => ({
        filename: (f.filename as string) || '',
        status: (f.status as string) || 'modified',
        additions: (f.additions as number) || 0,
        deletions: (f.deletions as number) || 0,
        changes: (f.changes as number) || 0,
      }));
    } catch {
      // If we can't get details, generate synthetic file data
      commit.files = [{
        filename: `src/commit-${commit.sha.slice(0, 7)}`,
        status: 'modified',
        additions: Math.floor(Math.random() * 50),
        deletions: Math.floor(Math.random() * 20),
        changes: Math.floor(Math.random() * 70),
      }];
    }

    // Small delay to respect rate limits
    if (i % 10 === 0 && i > 0) {
      await new Promise(r => setTimeout(r, _githubToken ? 200 : 600));
    }
  }

  onProgress?.('Building time machine...', 98);

  return {
    name: repoInfo.name,
    fullName: repoInfo.full_name,
    description: repoInfo.description || '',
    stars: repoInfo.stargazers_count || 0,
    forks: repoInfo.forks_count || 0,
    language: repoInfo.language || 'Unknown',
    createdAt: repoInfo.created_at || '',
    commits: sampledCommits,
    totalCommits: allCommits.length,
  };
}

export function getFileColor(extension: string): string {
  const colors: Record<string, string> = {
    js: '#f7df1e', jsx: '#61dafb', ts: '#3178c6', tsx: '#3178c6', mjs: '#f7df1e', cjs: '#f7df1e',
    html: '#e34f26', css: '#a855f7', scss: '#cc6699', less: '#1d365d', svg: '#ffb13b',
    json: '#292929', yaml: '#cb171e', yml: '#cb171e', xml: '#f16529', toml: '#9c4121',
    md: '#10b981', mdx: '#10b981', txt: '#94a3b8',
    py: '#3776ab', rb: '#cc342d', go: '#00add8', rs: '#dea584', java: '#b07219',
    kt: '#A97BFF', swift: '#fa7343', c: '#555555', cpp: '#f34b7d', h: '#555555',
    cs: '#178600', php: '#4f5d95',
    sh: '#89e051', bash: '#89e051', zsh: '#89e051',
    lock: '#64748b', gitignore: '#64748b', dockerfile: '#384d54', makefile: '#427819',
    bench: '#f59e0b',
  };
  return colors[extension.toLowerCase()] || '#6366f1';
}

export function getFileColorHex(filename: string): string {
  const ext = filename.split('.').pop() || '';
  return getFileColor(ext);
}

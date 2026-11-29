// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
import type { Loader } from 'astro/loaders';

/**
 * Content loader that fetches GitHub profile metadata, repositories across
 * varifocal + organizations (a12s-dev, themiddlezone), language breakdown,
 * and recent commit history at build time.
 *
 * Keeps cached store data locally if GitHub rate-limits or is unreachable.
 * Set GITHUB_TOKEN in CI to stay clear of the 60 req/hr anonymous limit.
 */

export const GITHUB_USER = 'varifocal';
export const GITHUB_ORGS = ['a12s-dev', 'themiddlezone'] as const;

const COMMIT_REPOS = [
  'a12s-dev/android_device_samsung_a12s',
  'a12s-dev/android_kernel_samsung_exynos850',
  'a12s-dev/android_device_samsung_a12s-common',
  'a12s-dev/proprietary_vendor_samsung_a12s',
  'a12s-dev/o',
  'themiddlezone/parfocal',
] as const;

interface RawUser {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  location: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

interface RawRepo {
  name: string;
  full_name: string;
  owner: { login: string };
  html_url: string;
  homepage: string | null;
  description: string | null;
  fork: boolean;
  archived: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  topics?: string[];
  pushed_at: string | null;
  updated_at: string;
  default_branch: string;
}

interface RawCommit {
  sha: string;
  html_url: string;
  author: { login?: string } | null;
  commit: {
    message: string;
    author: {
      name: string;
      email?: string;
      date: string;
    };
  };
}

function ghHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'varifocal-site',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function ghJson<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers: ghHeaders() });
  if (!res.ok) {
    throw new Error(`GitHub ${res.status} for ${path}`);
  }
  return (await res.json()) as T;
}

/** Fallback snapshot so local offline dev never renders an empty page. */
function fallbackPortfolio() {
  return {
    profile: {
      login: 'varifocal',
      name: 'Varifocal',
      bio: 'Varied focus on myself',
      company: 'TheMiddleZone',
      avatarUrl: 'https://avatars.githubusercontent.com/u/329376832?v=4',
      htmlUrl: 'https://github.com/varifocal',
      publicRepos: 18,
      followers: 1,
      following: 8,
      createdAt: '2026-09-15T04:42:27Z',
    },
    stats: {
      totalRepos: 29,
      orgRepos: 11,
      totalStars: 2,
      totalForks: 0,
      orgCount: 2,
    },
    languages: [
      { name: 'Makefile', count: 7, share: 44 },
      { name: 'C', count: 3, share: 19 },
      { name: 'C++', count: 1, share: 6 },
      { name: 'TypeScript', count: 1, share: 6 },
      { name: 'Astro', count: 1, share: 6 },
      { name: 'Shell', count: 1, share: 6 },
    ],
    repos: [] as Array<{
      fullName: string;
      name: string;
      owner: string;
      htmlUrl: string;
      homepage: string | null;
      description: string | null;
      fork: boolean;
      archived: boolean;
      language: string | null;
      stars: number;
      forks: number;
      topics: string[];
      pushedAt: string;
      defaultBranch: string;
    }>,
    commits: [] as Array<{
      sha: string;
      shortSha: string;
      message: string;
      repo: string;
      org: string;
      date: string;
      url: string;
    }>,
    fetchedAt: new Date().toISOString(),
  };
}

export function githubPortfolio(): Loader {
  return {
    name: 'github-portfolio',
    async load({ store, logger, parseData, generateDigest }) {
      const id = 'varifocal';
      try {
        const [user, userRepos, ...orgRepoBatches] = await Promise.all([
          ghJson<RawUser>(`/users/${GITHUB_USER}`),
          ghJson<RawRepo[]>(`/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`),
          ...GITHUB_ORGS.map((org) => ghJson<RawRepo[]>(`/orgs/${org}/repos?per_page=100&sort=pushed`)),
        ]);

        const orgReposList = orgRepoBatches.flat();
        const allReposMap = new Map<string, RawRepo>();
        for (const repo of [...orgReposList, ...userRepos]) {
          allReposMap.set(repo.full_name.toLowerCase(), repo);
        }
        const allRepos = [...allReposMap.values()];

        const langCounts = new Map<string, number>();
        let totalStars = 0;
        let totalForks = 0;
        for (const repo of allRepos) {
          totalStars += repo.stargazers_count;
          totalForks += repo.forks_count;
          if (repo.language) {
            langCounts.set(repo.language, (langCounts.get(repo.language) ?? 0) + 1);
          }
        }

        const totalWithLang = [...langCounts.values()].reduce((a, b) => a + b, 0) || 1;
        const languages = [...langCounts.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 6)
          .map(([name, count]) => ({
            name,
            count,
            share: Math.max(4, Math.round((count / totalWithLang) * 100)),
          }));

        // Fetch recent commits across the main active org repositories.
        const commitBatches = await Promise.all(
          COMMIT_REPOS.map(async (repo) => {
            try {
              const list = await ghJson<RawCommit[]>(`/repos/${repo}/commits?per_page=6`);
              return list.map((c) => ({ repo, commit: c }));
            } catch {
              return [];
            }
          }),
        );

        const seenShas = new Set<string>();
        const commits = commitBatches
          .flat()
          .filter(({ commit }) => {
            const login = commit.author?.login?.toLowerCase();
            const authorName = commit.commit.author.name.toLowerCase();
            const isMe =
              login === GITHUB_USER ||
              authorName.includes('varifocal') ||
              authorName === 'vari';
            if (!isMe || seenShas.has(commit.sha)) return false;
            seenShas.add(commit.sha);
            return true;
          })
          .map(({ repo, commit }) => {
            const [org] = repo.split('/');
            return {
              sha: commit.sha,
              shortSha: commit.sha.slice(0, 7),
              message: commit.commit.message.split('\n')[0]?.trim() || 'Update repository',
              repo,
              org: org ?? GITHUB_USER,
              date: commit.commit.author.date,
              url: commit.html_url,
            };
          })
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 14);

        const raw = {
          profile: {
            login: user.login,
            name: user.name ?? 'Varifocal',
            bio: user.bio ?? 'Varied focus on myself',
            company: user.company ?? 'TheMiddleZone',
            avatarUrl: user.avatar_url,
            htmlUrl: user.html_url,
            publicRepos: user.public_repos,
            followers: user.followers,
            following: user.following,
            createdAt: user.created_at,
          },
          stats: {
            totalRepos: allRepos.length,
            orgRepos: orgReposList.length,
            totalStars,
            totalForks,
            orgCount: GITHUB_ORGS.length,
          },
          languages,
          repos: allRepos.map((repo) => ({
            fullName: repo.full_name,
            name: repo.name,
            owner: repo.owner.login,
            htmlUrl: repo.html_url,
            homepage: repo.homepage || null,
            description: repo.description,
            fork: repo.fork,
            archived: repo.archived,
            language: repo.language,
            stars: repo.stargazers_count,
            forks: repo.forks_count,
            topics: repo.topics ?? [],
            pushedAt: repo.pushed_at ?? repo.updated_at,
            defaultBranch: repo.default_branch,
          })),
          commits,
          fetchedAt: new Date().toISOString(),
        };

        const digest = generateDigest(raw);
        if (store.get(id)?.digest !== digest) {
          const data = await parseData({ id, data: raw });
          store.set({ id, data, digest });
        }
        logger.info(`github-portfolio: ${allRepos.length} repos, ${commits.length} recent commits`);
      } catch (error) {
        if (store.get(id)) {
          logger.warn(`Keeping cached github-portfolio: ${(error as Error).message}`);
          return;
        }
        logger.warn(`Using fallback github-portfolio: ${(error as Error).message}`);
        const raw = fallbackPortfolio();
        const data = await parseData({ id, data: raw });
        store.set({ id, data, digest: generateDigest(raw) });
      }
    },
  };
}

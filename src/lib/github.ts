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

/** Pulls up to 300 public repos per owner/org so large accounts never truncate. */
async function ghAllRepos(basePath: string): Promise<RawRepo[]> {
  const out: RawRepo[] = [];
  for (let page = 1; page <= 3; page++) {
    const sep = basePath.includes('?') ? '&' : '?';
    const batch = await ghJson<RawRepo[]>(`${basePath}${sep}per_page=100&sort=pushed&page=${page}`);
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}

interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface ContributionSummary {
  total: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  avgPerActiveDay: number;
  bestDay: { date: string; count: number } | null;
  days: ContributionDay[];
  weeklyTotals: Array<{ weekStart: string; count: number }>;
  weekdayTotals: Array<{ day: string; count: number }>;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function emptyContributions(): ContributionSummary {
  return {
    total: 0,
    activeDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    avgPerActiveDay: 0,
    bestDay: null,
    days: [],
    weeklyTotals: [],
    weekdayTotals: WEEKDAY_NAMES.map((day) => ({ day, count: 0 })),
  };
}

function summarizeContributions(days: ContributionDay[], declaredTotal?: number): ContributionSummary {
  if (days.length === 0) return emptyContributions();

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let sum = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;
  let bestDay: { date: string; count: number } | null = null;
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const weeklyMap = new Map<string, number>();

  for (const day of sorted) {
    sum += day.count;
    if (day.count > 0) {
      activeDays++;
      run++;
      if (run > longestStreak) longestStreak = run;
      if (!bestDay || day.count > bestDay.count) {
        bestDay = { date: day.date, count: day.count };
      }
    } else {
      run = 0;
    }

    const dt = new Date(`${day.date}T00:00:00Z`);
    const dow = dt.getUTCDay();
    weekdayCounts[dow] = (weekdayCounts[dow] ?? 0) + day.count;

    // Group into Sunday-start weeks matching GitHub's calendar grid.
    const weekStartDate = new Date(dt.getTime() - dow * 86_400_000);
    const weekKey = weekStartDate.toISOString().slice(0, 10);
    weeklyMap.set(weekKey, (weeklyMap.get(weekKey) ?? 0) + day.count);
  }

  // Current streak: count backwards from the latest day (allowing today to be 0 if yesterday was active).
  let currentStreak = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx]!.count === 0) idx--;
  while (idx >= 0 && sorted[idx]!.count > 0) {
    currentStreak++;
    idx--;
  }

  const total = Math.max(sum, declaredTotal ?? 0);
  const avgPerActiveDay = activeDays > 0 ? Math.round((total / activeDays) * 10) / 10 : 0;

  const weeklyTotals = [...weeklyMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([weekStart, count]) => ({ weekStart, count }));

  const weekdayTotals = WEEKDAY_NAMES.map((day, i) => ({
    day,
    count: weekdayCounts[i] ?? 0,
  }));

  return {
    total,
    activeDays,
    currentStreak,
    longestStreak,
    avgPerActiveDay,
    bestDay,
    days: sorted,
    weeklyTotals,
    weekdayTotals,
  };
}

/** Fetches daily contributions via GitHub GraphQL (when GITHUB_TOKEN is set). */
async function fetchContributionsGraphQL(): Promise<ContributionSummary | null> {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) return null;

  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      ...ghHeaders(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables: { login: GITHUB_USER } }),
  });

  if (!res.ok) return null;

  interface GqlResponse {
    data?: {
      user?: {
        contributionsCollection?: {
          contributionCalendar?: {
            totalContributions: number;
            weeks: Array<{
              contributionDays: Array<{
                date: string;
                contributionCount: number;
                contributionLevel: string;
              }>;
            }>;
          };
        };
      };
    };
  }

  const json = (await res.json()) as GqlResponse;
  const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;

  const levelMap: Record<string, 0 | 1 | 2 | 3 | 4> = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const days: ContributionDay[] = [];
  for (const week of cal.weeks) {
    for (const d of week.contributionDays) {
      days.push({
        date: d.date,
        count: d.contributionCount,
        level: levelMap[d.contributionLevel] ?? 0,
      });
    }
  }
  return summarizeContributions(days, cal.totalContributions);
}

/**
 * Parses GitHub's public contribution calendar HTML fragment so daily counts
 * work locally even without a GITHUB_TOKEN.
 */
async function fetchContributionsPublicHtml(): Promise<ContributionSummary | null> {
  const res = await fetch(`https://github.com/users/${GITHUB_USER}/contributions`, {
    headers: { 'User-Agent': 'varifocal-site' },
  });
  if (!res.ok) return null;
  const html = await res.text();

  const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  const declaredTotal = totalMatch ? Number(totalMatch[1]!.replace(/,/g, '')) : undefined;

  // Map tooltip element id -> contribution count.
  const countById = new Map<string, number>();
  const tipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  let tipMatch: RegExpExecArray | null;
  while ((tipMatch = tipRegex.exec(html)) !== null) {
    const id = tipMatch[1]!;
    const text = tipMatch[2]!.trim();
    const numMatch = text.match(/^([\d,]+)\s+contribution/i);
    countById.set(id, numMatch ? Number(numMatch[1]!.replace(/,/g, '')) : 0);
  }

  const days: ContributionDay[] = [];
  const tdRegex = /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g;
  let tdMatch: RegExpExecArray | null;
  while ((tdMatch = tdRegex.exec(html)) !== null) {
    const tag = tdMatch[0];
    const date = tdMatch[1]!;
    const idMatch = tag.match(/\bid="([^"]+)"/);
    const levelMatch = tag.match(/\bdata-level="([0-4])"/);
    const level = (levelMatch ? Number(levelMatch[1]) : 0) as 0 | 1 | 2 | 3 | 4;
    const count = idMatch ? (countById.get(idMatch[1]!) ?? (level > 0 ? level : 0)) : 0;
    days.push({ date, count, level });
  }

  return days.length > 0 ? summarizeContributions(days, declaredTotal) : null;
}

async function fetchContributions(): Promise<ContributionSummary> {
  try {
    const gql = await fetchContributionsGraphQL();
    if (gql && gql.days.length > 0) return gql;
  } catch {
    // Fall through to public HTML calendar fragment.
  }
  try {
    const html = await fetchContributionsPublicHtml();
    if (html && html.days.length > 0) return html;
  } catch {
    // Fall through to empty summary.
  }
  return emptyContributions();
}

/** Fallback snapshot so local offline dev or mid-reload never throws a 500. */
export function fallbackPortfolio() {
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
    contributions: emptyContributions(),
    fetchedAt: new Date().toISOString(),
  };
}

export function githubPortfolio(): Loader {
  return {
    name: 'github-portfolio',
    async load({ store, logger, parseData, generateDigest }) {
      const id = 'varifocal';
      try {
        const [user, userRepos, contributions, ...orgRepoBatches] = await Promise.all([
          ghJson<RawUser>(`/users/${GITHUB_USER}`),
          ghAllRepos(`/users/${GITHUB_USER}/repos?type=owner`),
          fetchContributions(),
          ...GITHUB_ORGS.map((org) => ghAllRepos(`/orgs/${org}/repos?type=public`)),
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
          contributions,
          fetchedAt: new Date().toISOString(),
        };

        const digest = generateDigest(raw);
        if (store.get(id)?.digest !== digest) {
          const data = await parseData({ id, data: raw });
          store.set({ id, data, digest });
        }
        logger.info(
          `github-portfolio: ${allRepos.length} repos, ${commits.length} recent commits, ${contributions.total} yearly contributions`,
        );
      } catch (error) {
        const existing = store.get(id);
        if (existing) {
          // Even if the REST API rate-limits locally, still hydrate daily contributions if missing.
          const prevData = existing.data as Record<string, unknown>;
          const prevContribs = prevData.contributions as { days?: unknown[] } | undefined;
          if (!prevContribs || !Array.isArray(prevContribs.days) || prevContribs.days.length === 0) {
            const freshContribs = await fetchContributions();
            const patched = { ...prevData, contributions: freshContribs };
            const data = await parseData({ id, data: patched });
            store.set({ id, data, digest: generateDigest(patched) });
            logger.info(`github-portfolio: hydrated ${freshContribs.total} yearly contributions onto cached portfolio`);
            return;
          }
          logger.warn(`Keeping cached github-portfolio: ${(error as Error).message}`);
          return;
        }
        logger.warn(`Using fallback github-portfolio: ${(error as Error).message}`);
        const raw = fallbackPortfolio();
        raw.contributions = await fetchContributions();
        const data = await parseData({ id, data: raw });
        store.set({ id, data, digest: generateDigest(raw) });
      }
    },
  };
}

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { githubPortfolio } from './lib/github';
import { githubReleases } from './lib/releases';

const curatedMirror = z.object({
  label: z.string(),
  href: z.url(),
});

const curatedFile = z.object({
  name: z.string(),
  summary: z.string(),
  note: z.string(),
  href: z.string(),
  size: z.string().optional(),
  tag: z.string().optional(),
  folder: z.enum(['root', 'gapps', 'flashables', 'tools']).default('tools'),
  kind: z.enum(['zip', 'img', 'apk', 'tar', 'link']).default('zip'),
  mirrors: z.array(curatedMirror).default([]),
});

const category = z.object({
  /** owner/name of a single repo whose GitHub releases are the builds. */
  repo: z.string().optional(),
  /** Optional list of owner/name repos when builds in this category come from multiple repositories. */
  repos: z.array(z.string()).default([]),
  summary: z.string(),
  /** Curated direct downloads (e.g. TWRP images, LOS 15.1 activator, GSI tars). */
  files: z.array(curatedFile).default([]),
});

const specItem = z.object({
  label: z.string(),
  value: z.string(),
});

const specSection = z.object({
  title: z.string(),
  icon: z.string(),
  items: z.array(specItem),
});

const deviceCreditContributor = z.object({
  name: z.string(),
  role: z.string().optional(),
  url: z.url().optional(),
  avatar: z.url().optional(),
});

const deviceCredits = z.object({
  /** Explicit repo slugs (`owner/repo`) to resolve original upstream owners for. */
  repos: z.array(z.string()).default([]),
  /** Custom contributors added manually in the device config. */
  contributors: z.array(deviceCreditContributor).default([]),
});

const deviceSpecs = z.object({
  fullName: z.string(),
  released: z.string(),
  models: z.string(),
  summary: z.string(),
  highlights: z.array(specItem),
  sections: z.array(specSection),
});

const devices = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/data/devices' }),
  schema: z.object({
    name: z.string(),
    brand: z.string(),
    model: z.string(),
    codename: z.string(),
    soc: z.string(),
    order: z.number().default(0),
    tagline: z.string(),
    guide: z.string(),
    source: z.url(),
    specs: deviceSpecs.optional(),
    credits: deviceCredits.optional(),
    categories: z.object({
      roms: category,
      recoveries: category,
      kernels: category,
    }),
    extras: z.array(curatedFile).default([]),
  }),
});

const builds = defineCollection({
  loader: githubReleases(),
  schema: z.object({
    device: z.string(),
    category: z.enum(['roms', 'recoveries', 'kernels']),
    repo: z.string(),
    tag: z.string(),
    name: z.string(),
    title: z.string(),
    subtitle: z.string().optional(),
    prerelease: z.boolean(),
    publishedAt: z.coerce.date(),
    url: z.url(),
    assets: z.array(
      z.object({
        name: z.string(),
        rawName: z.string().optional(),
        size: z.number(),
        url: z.url(),
        pointerUrl: z.url().nullable().default(null),
        external: z.boolean().default(false),
        mirrorHost: z.string().nullable().default(null),
        contentType: z.string(),
        sha256: z.string().nullable(),
      }),
    ),
  }),
});

const portfolio = defineCollection({
  loader: githubPortfolio(),
  schema: z.object({
    profile: z.object({
      login: z.string(),
      name: z.string(),
      bio: z.string(),
      company: z.string(),
      avatarUrl: z.url(),
      htmlUrl: z.url(),
      publicRepos: z.number(),
      followers: z.number(),
      following: z.number(),
      createdAt: z.string(),
    }),
    stats: z.object({
      totalRepos: z.number(),
      orgRepos: z.number(),
      totalStars: z.number(),
      totalForks: z.number(),
      orgCount: z.number(),
    }),
    languages: z.array(
      z.object({
        name: z.string(),
        count: z.number(),
        share: z.number(),
      }),
    ),
    repos: z.array(
      z.object({
        fullName: z.string(),
        name: z.string(),
        owner: z.string(),
        htmlUrl: z.url(),
        homepage: z.string().nullable(),
        description: z.string().nullable(),
        fork: z.boolean(),
        archived: z.boolean(),
        language: z.string().nullable(),
        stars: z.number(),
        forks: z.number(),
        topics: z.array(z.string()),
        pushedAt: z.string(),
        defaultBranch: z.string(),
      }),
    ),
    commits: z.array(
      z.object({
        sha: z.string(),
        shortSha: z.string(),
        message: z.string(),
        repo: z.string(),
        org: z.string(),
        date: z.string(),
        url: z.url(),
      }),
    ),
    contributions: z.object({
      total: z.number(),
      activeDays: z.number(),
      currentStreak: z.number(),
      longestStreak: z.number(),
      avgPerActiveDay: z.number(),
      bestDay: z
        .object({
          date: z.string(),
          count: z.number(),
        })
        .nullable(),
      days: z.array(
        z.object({
          date: z.string(),
          count: z.number(),
          level: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
        }),
      ),
      weeklyTotals: z.array(
        z.object({
          weekStart: z.string(),
          count: z.number(),
        }),
      ),
      weekdayTotals: z.array(
        z.object({
          day: z.string(),
          count: z.number(),
        }),
      ),
    }),
    fetchedAt: z.string(),
  }),
});

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({
      extend: z.object({
        date: z.coerce.date().optional(),
        author: z.string().optional(),
        tags: z.array(z.string()).default([]),
      }),
    }),
  }),
  devices,
  builds,
  portfolio,
};

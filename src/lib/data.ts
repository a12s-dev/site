// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { CategoryId } from './categories';
import { projectCatalog, type ProjectMeta } from './projects';

export type Device = CollectionEntry<'devices'>;
export type Build = CollectionEntry<'builds'>;
export type Asset = Build['data']['assets'][number];
export type Portfolio = CollectionEntry<'portfolio'>['data'];

export interface EnrichedProject extends ProjectMeta {
  htmlUrl: string;
  language: string | null;
  stars: number;
  forks: number;
  pushedAt: string | null;
  isFork: boolean;
}

export async function getDevices(): Promise<Device[]> {
  const devices = await getCollection('devices');
  return devices.sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
}

export async function getDevice(id: string): Promise<Device | undefined> {
  return getEntry('devices', id);
}

/** Builds newest first, optionally narrowed to one device and category. */
export async function getBuilds(device?: string, category?: CategoryId): Promise<Build[]> {
  const builds = await getCollection(
    'builds',
    ({ data }) => (!device || data.device === device) && (!category || data.category === category),
  );
  return builds.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getPortfolio(): Promise<Portfolio> {
  const entry = await getEntry('portfolio', 'varifocal');
  if (!entry) throw new Error('Missing portfolio collection entry');
  return entry.data;
}

/** Project catalog enriched with live GitHub repository stats. */
export async function getEnrichedProjects(): Promise<EnrichedProject[]> {
  const portfolio = await getPortfolio();
  const byFullName = new Map(portfolio.repos.map((repo) => [repo.fullName.toLowerCase(), repo]));

  return projectCatalog.map((project) => {
    const live = byFullName.get(project.repo.toLowerCase());
    return {
      ...project,
      htmlUrl: live?.htmlUrl ?? `https://github.com/${project.repo}`,
      language: live?.language ?? project.fallbackLanguage ?? null,
      stars: live?.stars ?? 0,
      forks: live?.forks ?? 0,
      pushedAt: live?.pushedAt ?? null,
      isFork: live?.fork ?? false,
    };
  });
}

/** The file most people want: the flashable zip, or the first asset otherwise. */
export function primaryAsset(build: Build): Asset | undefined {
  return build.data.assets.find((asset) => asset.name.endsWith('.zip')) ?? build.data.assets[0];
}

/** Newest build that is not marked as a pre-release on GitHub. */
export function latestOfficial(builds: Build[]): Build | undefined {
  return builds.find((build) => !build.data.prerelease);
}

export function androidPath(device?: string): string {
  return device ? `/projects/android/${device}/` : '/projects/android/';
}

export function buildPath(build: Build): string {
  return `/projects/android/${build.data.device}/${build.data.category}/${build.data.tag}/`;
}

/** Which install guide covers a category. */
export function guideFor(device: string, category: CategoryId): string | undefined {
  if (category === 'roms') return `/docs/${device}/install-lineageos/`;
  if (category === 'kernels') return `/docs/${device}/flash-kernel/`;
  return undefined;
}

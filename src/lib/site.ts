// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.
export const site = {
  name: 'Varifocal',
  tagline: 'Android ROMs, kernels, and open-source tools',
  description:
    'Android ROMs, SukiSU kernels, projects, and documentation by Varifocal (a12s-dev / TheMiddleZone).',
  author: 'varifocal',
  email: 'varifocall@gmail.com',
  repo: 'https://github.com/themiddlezone/Help-me-out',
  sourceUrl: 'https://github.com/varifocal/varifocal',
  license: 'GNU AGPLv3',
  licenseUrl: 'https://github.com/varifocal/varifocal/blob/main/LICENSE',
  org: 'https://github.com/a12s-dev',
};

export const socials = [
  { label: 'GitHub', href: 'https://github.com/varifocal', icon: 'github' },
  { label: 'Telegram', href: 'https://t.me/Varifocal', icon: 'telegram' },
  { label: 'Discord', href: 'https://discord.gg/rmVETGuNx6', icon: 'discord' },
  { label: 'Email', href: `mailto:${site.email}`, icon: 'mail' },
] as const;

/** Destinations in the floating toolbar, in order. */
export const sections = [
  { id: 'home', label: 'Home', icon: 'home', href: '/' },
  { id: 'projects', label: 'Projects', icon: 'deployed_code', href: '/projects/' },
  { id: 'android', label: 'Android', icon: 'android', href: '/projects/android/' },
  { id: 'docs', label: 'Docs', icon: 'menu_book', href: '/docs/' },
  { id: 'about', label: 'About', icon: 'info', href: '/about/' },
] as const;

/** Full list of pages shown in the site footer. */
export const footerPages = [
  { label: 'Home', href: '/' },
  { label: 'Projects', href: '/projects/' },
  { label: 'Android ROMs', href: '/projects/android/' },
  { label: 'About', href: '/about/' },
  { label: 'Docs', href: '/docs/' },
  { label: 'FAQ', href: '/faq/' },
  { label: 'Changelog', href: '/changelog/' },
  { label: 'Support', href: '/support/' },
] as const;

export type SectionId = (typeof sections)[number]['id'];

/** Which toolbar item a path belongs to, ignoring the base path. */
export function sectionFor(path: string): SectionId {
  if (path.startsWith('/about/')) return 'about';
  if (path.startsWith('/projects/android/')) return 'android';
  if (path.startsWith('/projects/')) return 'projects';
  if (
    path.startsWith('/docs/') ||
    path.startsWith('/faq/') ||
    path.startsWith('/changelog/') ||
    path.startsWith('/support/')
  ) {
    return 'docs';
  }
  return 'home';
}

// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal — Licensed under the GNU AGPL v3.0 or later. See LICENSE.
import type { ShapeName } from './shapes';

export type ProjectOrg = 'a12s-dev' | 'themiddlezone' | 'varifocal';
export type ProjectKind = 'android' | 'web' | 'tools';

export interface ProjectMeta {
  id: string;
  name: string;
  repo: string;
  org: ProjectOrg;
  kind: ProjectKind;
  /** Shown in the curated org-projects section on /about/. */
  noteworthyOrg: boolean;
  /** Material 3 accent role on cards. */
  role: 'primary' | 'secondary' | 'tertiary';
  icon: string;
  shape: ShapeName;
  summary: string;
  description: string;
  /** Short personal aside shown in the detail popup. */
  note: string;
  stack: string[];
  /** Optional in-site destination (e.g. ROM/kernel downloads). */
  internalHref?: string;
  internalLabel?: string;
  fallbackLanguage?: string;
}

/**
 * Project catalog across a12s-dev, themiddlezone and varifocal.
 * Live stats (stars, forks, language, last push) get merged in from
 * the github-portfolio collection at build time.
 */
export const projectCatalog: ProjectMeta[] = [
  {
    id: 'a12s-lineageos',
    name: 'LineageOS 23.2 for Galaxy A12',
    repo: 'a12s-dev/android_device_samsung_a12s',
    org: 'a12s-dev',
    kind: 'android',
    noteworthyOrg: true,
    role: 'primary',
    icon: 'android',
    shape: 'Cookie9Sided',
    summary: 'Android 16 / LineageOS 23.2 device tree for SM-A127F (a12s).',
    description:
      'The device tree bringing LineageOS 23.2 to the Exynos 850 Galaxy A12. Handles VINTF manifests, bootloader checks, camera and audio wiring, and spits out the ROM zips you can grab on this site.',
    note: 'Samsung stopped updating this phone ages ago — Android 16 runs on it anyway.',
    stack: ['LineageOS 23.2', 'Android 16', 'Exynos 850', 'Makefiles'],
    internalHref: '/projects/android/a12s/roms/',
    internalLabel: 'Grab the ROM',
    fallbackLanguage: 'Makefile',
  },
  {
    id: 'exynos850-kernel',
    name: 'Exynos 850 Kernel + SukiSU',
    repo: 'a12s-dev/android_kernel_samsung_exynos850',
    org: 'a12s-dev',
    kind: 'android',
    noteworthyOrg: true,
    role: 'tertiary',
    icon: 'memory',
    shape: 'Sunny',
    summary: 'Custom A12s Linux kernel with SukiSU Ultra root baked in.',
    description:
      'My daily-driver Exynos 850 kernel tree. Bundles touch firmware for non-BOE screens, compiles camera DTBOs in Actions, and packs full Image + DTB + DTBO flashable zips with SukiSU Ultra.',
    note: 'Fixing touch on non-BOE panels took way too many kernel rebuilds, worth it though.',
    stack: ['Linux Kernel', 'C', 'SukiSU Ultra', 'DTBO'],
    internalHref: '/projects/android/a12s/kernels/',
    internalLabel: 'Grab the kernel',
    fallbackLanguage: 'C',
  },
  {
    id: 'a12s-common',
    name: 'Exynos 850 Common Tree',
    repo: 'a12s-dev/android_device_samsung_a12s-common',
    org: 'a12s-dev',
    kind: 'android',
    noteworthyOrg: true,
    role: 'secondary',
    icon: 'build',
    shape: 'Gem',
    summary: 'Shared HALs, C shims, SELinux rules, and early-boot logging.',
    description:
      'All the Exynos 850 plumbing underneath a12s builds — custom C shims for crypto, DSMS and sensorndkbridge, Android 16 SELinux rules, SoundBooster wiring, and a /cache early-boot logger for when a build refuses to boot.',
    note: 'Yes, I literally debugged silent bootloops by dumping early logs straight into /cache.',
    stack: ['C', 'SELinux', 'Android HALs', 'Shims'],
    fallbackLanguage: 'C',
  },
  {
    id: 'parfocal',
    name: 'Parfocal',
    repo: 'themiddlezone/parfocal',
    org: 'themiddlezone',
    kind: 'web',
    noteworthyOrg: true,
    role: 'primary',
    icon: 'terminal',
    shape: 'Clover4Leaf',
    summary: 'Server management app-server built with Astro and Go.',
    description:
      'My project over at TheMiddleZone — a Go backend paired with an Astro UI so running and managing self-hosted services feels fast and way less painful.',
    note: 'Named after parfocal lenses — stays in focus when you zoom in or out.',
    stack: ['Astro', 'Go', 'TypeScript'],
    fallbackLanguage: 'TypeScript',
  },
  {
    id: 'varifocal-site',
    name: 'This Site (a12s-dev/o)',
    repo: 'a12s-dev/o',
    org: 'a12s-dev',
    kind: 'web',
    noteworthyOrg: true,
    role: 'secondary',
    icon: 'deployed_code',
    shape: 'Arch',
    summary: 'Literally what you are looking at right now.',
    description:
      'Static Astro + Starlight site wired up with Material 3 Expressive springs, morphing shapes, live GitHub release & commit syncing, SHA-256 hashes, and offline Pagefind search.',
    note: 'Zero backend servers — every release and commit pulls straight from GitHub at build time.',
    stack: ['Astro', 'Starlight', 'TypeScript', 'M3 Expressive'],
    internalHref: '/docs/',
    internalLabel: 'Read the guides',
    fallbackLanguage: 'Astro',
  },
  {
    id: 'a12s-vendor',
    name: 'Galaxy A12 Vendor Blobs',
    repo: 'a12s-dev/proprietary_vendor_samsung_a12s',
    org: 'a12s-dev',
    kind: 'android',
    noteworthyOrg: false,
    role: 'secondary',
    icon: 'folder_zip',
    shape: 'Pill',
    summary: 'Samsung proprietary blobs, audio/sensor libs, and VNDK stuff.',
    description:
      'The extracted Samsung vendor tree for SM-A127F on LineageOS 23.2 — virtual proximity HAL, audio and sensor libs, and cleaned firmware with the leftover a21s junk ripped out.',
    note: 'Stripping out stray a21s blobs so the tree actually belongs to the A12s.',
    stack: ['Vendor Tree', 'Makefiles', 'Android VNDK'],
    fallbackLanguage: 'Makefile',
  },
  {
    id: 'a12s-manifests',
    name: 'a12s-dev Local Manifests',
    repo: 'a12s-dev/local_manifests',
    org: 'a12s-dev',
    kind: 'tools',
    noteworthyOrg: false,
    role: 'tertiary',
    icon: 'description',
    shape: 'Pentagon',
    summary: 'One manifest to pull all the A12s trees at once.',
    description:
      'Drop-in local manifest XML that pulls the device, common, vendor, and kernel repos together so you do not have to clone five repos by hand just to kick off a build.',
    note: 'Drop it into .repo/local_manifests, run repo sync, grab coffee.',
    stack: ['Repo Manifest', 'XML', 'LineageOS'],
    fallbackLanguage: 'XML',
  },
  {
    id: 'exynos850-gki',
    name: 'Exynos 850 5.10 GKI Bring-up',
    repo: 'varifocal/android_kernel_samsung_exynos850-5.10-gki',
    org: 'varifocal',
    kind: 'android',
    noteworthyOrg: false,
    role: 'tertiary',
    icon: 'science',
    shape: 'Cookie4Sided',
    summary: 'Experimental android13-5.10-lts GKI kernel work for A12s & M12.',
    description:
      'Poking at a 5.10 LTS GKI kernel tree for Exynos 850 devices (A12s and M12). Very much an experiment — seeing how far this chip can actually be pushed.',
    note: 'No promises it boots on the first try — that is half the fun.',
    stack: ['Linux 5.10', 'GKI', 'Exynos 850', 'C'],
    fallbackLanguage: 'C',
  },
  {
    id: 'heimdall-termux',
    name: 'Heimdall for Termux',
    repo: 'varifocal/heimdall-termux',
    org: 'varifocal',
    kind: 'tools',
    noteworthyOrg: false,
    role: 'primary',
    icon: 'bolt',
    shape: 'Arrow',
    summary: 'Flash a Samsung phone from another Android phone over USB.',
    description:
      'Heimdall patched in C++ to run straight inside non-rooted Termux using termux-usb. No PC needed — just a USB cable and another Android device.',
    note: 'Flashing a Samsung phone from another phone in Termux hits different.',
    stack: ['C++', 'Termux', 'libusb', 'Odin Protocol'],
    fallbackLanguage: 'C++',
  },
  {
    id: 'm12-bringup',
    name: 'Galaxy M12 Bring-up Trees',
    repo: 'varifocal/android_device_samsung_m12-common',
    org: 'varifocal',
    kind: 'android',
    noteworthyOrg: false,
    role: 'secondary',
    icon: 'smartphone',
    shape: 'SoftBurst',
    summary: 'Bringing the Exynos 850 work over to the Galaxy M12.',
    description:
      'Device and vendor bring-up trees for the Samsung Galaxy M12, reusing the Exynos 850 fixes and hardware work figured out on the A12s.',
    note: 'Same Exynos 850 heart as the A12s, so most platform fixes carry straight across.',
    stack: ['Exynos 850', 'Makefiles', 'Bring-up'],
    fallbackLanguage: 'Makefile',
  },
];

export const orgInfo: Record<ProjectOrg, { label: string; href: string; tagline: string }> = {
  'a12s-dev': {
    label: 'a12s-dev',
    href: 'https://github.com/a12s-dev',
    tagline: 'ROMs, kernels, recoveries, and everything Galaxy A12.',
  },
  themiddlezone: {
    label: 'TheMiddleZone',
    href: 'https://github.com/themiddlezone',
    tagline: 'Kind of in the middle of things — Parfocal and side projects.',
  },
  varifocal: {
    label: 'Personal',
    href: 'https://github.com/varifocal',
    tagline: 'GKI experiments, Termux flashing tools, and whatever else I break.',
  },
};

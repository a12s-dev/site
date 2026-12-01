// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Varifocal. Licensed under the GNU AGPL v3.0 or later. See LICENSE.

/**
 * Zero-dependency rehype plugin that wraps every rendered Markdown <table> in
 * `<div class="vf-table-wrap">`. That lets tables remain genuine `display: table;
 * width: 100%` (full-width flush headers and evenly distributed columns) while
 * scrolling horizontally cleanly on narrow viewports without breaking layout.
 */
export function rehypeTableWrap() {
  /** @param {any} node */
  function visit(node) {
    if (!node || !Array.isArray(node.children)) return;
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      if (child && child.type === 'element') {
        if (child.tagName === 'table') {
          node.children[i] = {
            type: 'element',
            tagName: 'div',
            properties: { className: ['vf-table-wrap'] },
            children: [child],
          };
          continue;
        }
        visit(child);
      }
    }
  }

  /** @param {any} tree */
  return (tree) => {
    visit(tree);
  };
}

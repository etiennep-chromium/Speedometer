## Description

Modern engineering workspaces (issue trackers, collaborative spec editors, and sprint analytics dashboards) are long-lived single-page applications where users rapidly navigate across projects and views, building up rich reactive component graphs, bounded client-side query caches, rich-text document states, and SVG data visualizations.

`Workspace-Vue` is an original, self-contained Vue 3 SPA that models this workflow across six projects and three distinct views:

-   **Issues Table** (`@tanstack/vue-table`): paginated table (`50` rendered rows per page over `450` issues/project) with facet filters, full-text search, sorting, expandable subtask panels, inline status cycling, starring, and inline SVG status indicators.
-   **Spec Doc & Threaded Comments** (`@tiptap/vue-3` + `@tiptap/starter-kit`): 12-section ProseMirror/TipTap rich-text architecture spec with formatting toggles, code blocks, section insertions, and undo/redo, paired with 16 nested (depth-2) interactive comment threads.
-   **Sprint Analytics** (`@observablehq/plot`): 24-week × 6-component SVG stacked bar and cycle-time scatter/mean charts with breakdown and time-window filters plus a computed per-component summary table.

Client-side project datasets are managed through a bounded LRU `@tanstack/vue-query` cache (up to 9 queries, configured with `queueMicrotask` notification scheduling so updates flush deterministically within each step) alongside a Back/Forward navigation history stack. All data is generated deterministically from seeded PRNGs with no network access or non-deterministic clock calls.

## Why `type: "continuous"`

`Workspace-Vue` opts into `type: "continuous"` so its 37 multi-step user actions execute continuously without unmeasured inter-step `requestAnimationFrame` idle gaps. Standard per-step `rAF` boundaries allow background/incremental GC work and Oilpan sweeping triggered by one step to slip into unmeasured idle gaps before the next step begins; continuous execution keeps natural `BeginMainFrame` paints, V8 young/old-gen collections, incremental/concurrent marking, and Oilpan sweeping inside the measured story window.

## Stack & Licenses

All dependencies are standard, permissively licensed open-source packages (no GPL/LGPL/AGPL/MPL or proprietary dependencies):

-   `vue` (MIT)
-   `@tanstack/vue-table` (MIT)
-   `@tanstack/vue-query` (MIT)
-   `@tiptap/vue-3`, `@tiptap/core`, `@tiptap/pm`, `@tiptap/starter-kit` (MIT)
-   `@observablehq/plot` (ISC)
-   `vite`, `@vitejs/plugin-vue` (dev, MIT)

## Developer Documentation

To preview locally during development:

```bash
npm install
npm run dev
```

To rebuild the committed `dist/` bundle (which also automatically generates `dist/resources.txt`):

```bash
npm install && npm run build
# or:
yarn install && yarn build
```

The built workload can be run in the Speedometer harness at `http://localhost:8080/?developerMode&suite=Workspace-Vue`, or opened directly at `http://localhost:8080/suites-experimental/workspace-vue/dist/index.html`.

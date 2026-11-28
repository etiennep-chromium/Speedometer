export const PROJECTS = [
    { id: "core-engine", key: "ENG", name: "Core Engine", lead: "M. Chen", color: "#2563eb", seed: 101 },
    { id: "web-platform", key: "WEB", name: "Web Platform", lead: "S. Patel", color: "#7c3aed", seed: 202 },
    { id: "cloud-sync", key: "SYN", name: "Cloud Sync", lead: "A. Kowalski", color: "#059669", seed: 303 },
    { id: "design-system", key: "DSN", name: "Design System", lead: "L. Morales", color: "#d97706", seed: 404 },
    { id: "mobile-shell", key: "MOB", name: "Mobile Shell", lead: "K. Tanaka", color: "#dc2626", seed: 505 },
    { id: "observability", key: "OBS", name: "Observability", lead: "J. Lindholm", color: "#0891b2", seed: 606 },
];

export const STATUSES = ["backlog", "todo", "in_progress", "in_review", "done"];
export const PRIORITIES = ["urgent", "high", "medium", "low"];
export const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };

const ASSIGNEES = ["M. Chen", "S. Patel", "A. Kowalski", "L. Morales", "K. Tanaka", "J. Lindholm", "R. Okafor", "E. Dubois"];
const COMPONENTS = ["scheduler", "layout", "storage", "networking", "ui-kit", "telemetry"];
const LABELS = ["bug", "perf", "architecture", "a11y", "security", "dx", "docs", "regression"];
const VERBS = ["Stabilize", "Optimize", "Refactor", "Harden", "Instrument", "Streamline", "Migrate", "Validate", "Decouple", "Audit"];
const TARGETS = [
    "incremental layout invalidation",
    "query cache eviction policy",
    "ProseMirror transaction batching",
    "SVG axis tick scaling",
    "keyboard focus restoration",
    "worker message framing",
    "reactive proxy tracking",
    "offline conflict reconciliation",
    "table column sort comparator",
    "nested thread collapse state",
    "scroll container paint containment",
    "telemetry span aggregation",
];
const ROLES = ["Staff Eng", "Tech Lead", "Frontend Eng", "Systems Eng", "Design Eng", "QA Lead"];
const COMMENT_SNIPPETS = [
    "Confirmed this reproduces on the release snapshot when switching views rapidly; caching the parsed model avoids re-allocating intermediate descriptors.",
    "Let's keep the state transitions deterministic so undo/redo and back navigation share the exact same snapshot shape.",
    "Measured a noticeable drop in redundant layout passes once we grouped badge updates inside the row component.",
    "Can we add a regression test covering nested reply insertion while a parent branch is collapsed?",
    "Looks clean — the bounded LRU cache keeps memory flat across project switches while preserving instant back navigation.",
    "Watch out for stale event listeners when swapping chart containers; replacing children cleanly prevents dangling closures.",
];

function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
}

export function getProject(projectId) {
    return PROJECTS.find((p) => p.id === projectId) ?? PROJECTS[0];
}

export function buildProjectIssues(projectId, count = 450) {
    const project = getProject(projectId);
    const rng = mulberry32(project.seed * 7919);
    const issues = new Array(count);
    for (let i = 0; i < count; i++) {
        const component = COMPONENTS[i % COMPONENTS.length];
        const status = pick(rng, STATUSES);
        const priority = pick(rng, PRIORITIES);
        const primaryLabel = pick(rng, LABELS);
        const secondaryLabel = LABELS[(LABELS.indexOf(primaryLabel) + 1 + Math.floor(rng() * 3)) % LABELS.length];
        const assignee = pick(rng, ASSIGNEES);
        const estimate = [1, 2, 3, 5, 8][Math.floor(rng() * 5)];
        const updatedDaysAgo = Math.floor(rng() * 45);
        const key = `${project.key}-${101 + i}`;
        issues[i] = {
            id: `${project.id}-${i}`,
            key,
            title: `${pick(rng, VERBS)} ${pick(rng, TARGETS)} in ${component}`,
            status,
            priority,
            priorityRank: PRIORITY_RANK[priority],
            assignee,
            component,
            labels: [primaryLabel, secondaryLabel],
            estimate,
            updatedDaysAgo,
            starred: rng() < 0.14,
            summary: `Tracks ${component} reliability and throughput improvements for ${project.name} (${key}), ensuring predictable reactive updates and clean teardown across route transitions.`,
            subtasks: [
                { id: `${key}-s1`, title: `Audit ${component} allocation hot path`, done: rng() < 0.6 },
                { id: `${key}-s2`, title: `Update ${primaryLabel} integration tests`, done: rng() < 0.4 },
                { id: `${key}-s3`, title: `Verify ${secondaryLabel} metrics in staging`, done: rng() < 0.25 },
            ],
            watchers: [assignee, pick(rng, ASSIGNEES)],
        };
    }
    return issues;
}

function buildCommentTree(rng, prefix, depth, maxDepth, count) {
    const items = [];
    for (let i = 0; i < count; i++) {
        const id = `${prefix}-${i}`;
        const childCount = depth < maxDepth ? 1 + Math.floor(rng() * 2) : 0;
        items.push({
            id,
            author: pick(rng, ASSIGNEES),
            role: pick(rng, ROLES),
            timeAgo: `${1 + Math.floor(rng() * 14)}d ago`,
            body: `${pick(rng, COMMENT_SNIPPETS)} [${id}]`,
            votes: Math.floor(rng() * 12),
            upvoted: false,
            collapsed: false,
            replies: childCount ? buildCommentTree(rng, id, depth + 1, maxDepth, childCount) : [],
        });
    }
    return items;
}

export function buildIssueDoc(projectId, issueKey) {
    const project = getProject(projectId);
    const keyHash = Array.from(issueKey).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, project.seed);
    const rng = mulberry32(keyHash);
    const sectionTitles = [
        "1. Context & Problem Statement",
        "2. User-Facing Requirements & Scope",
        "3. Architecture & Component Boundaries",
        "4. Reactive State & Query Cache Lifecycle",
        "5. Data Flow & Pagination Semantics",
        "6. Rich Document Transactions & History",
        "7. Telemetry & SVG Rendering Pipeline",
        "8. Accessibility & Keyboard Navigation",
        "9. Performance Budget & Memory Ownership",
        "10. Migration Strategy & Backward Compatibility",
        "11. Rollout Plan & Verification Checklist",
        "12. Open Risks & Follow-up Items",
    ];
    const bodyHtml = sectionTitles
        .map((heading, idx) => {
            const target = pick(rng, TARGETS);
            const secondary = pick(rng, TARGETS);
            const comp = COMPONENTS[idx % COMPONENTS.length];
            const owner = pick(rng, ASSIGNEES);
            const listTag = idx % 3 === 2 ? "ol" : "ul";
            const codeBlock
                = idx === 3 || idx === 6 || idx === 9
                    ? `<pre><code>function reconcile${comp.replace("-", "")}(project, key, page) {\n  const entry = cache.touch([project, key, page]);\n  return entry.commit({ owner: "${owner}", step: ${idx + 1} });\n}</code></pre>`
                    : "";
            const quote = idx === 1 || idx === 5 || idx === 10 ? `<blockquote>Design invariant (${issueKey} §${idx + 1}): keep ${comp} teardown deterministic and free of detached listeners during cross-project transitions.</blockquote>` : "";
            return `
            <h2>${heading}</h2>
            <p>For <strong>${project.name}</strong> (<code>${issueKey}</code>), this milestone addresses <em>${target}</em> alongside ${secondary} across interactive table, document, and chart views. Primary reviewer: <strong>${owner}</strong>.</p>
            <p>Implementation isolates <code>${comp}</code> updates so pagination, query cache eviction, and editor history remain predictable under sustained multi-project navigation.</p>
            <${listTag}>
                <li>Keep <code>${comp}</code> state normalized with explicit ownership and clean unmount teardown.</li>
                <li>Ensure cached view snapshots expire smoothly under the bounded workspace LRU budget.</li>
                <li>Validate deterministic behavior across repeated sorting, filtering, pagination, and edit transactions.</li>
            </${listTag}>
            ${codeBlock}
            ${quote}
        `;
        })
        .join("");

    return {
        key: issueKey,
        projectId: project.id,
        title: `${issueKey} — ${project.name} Architecture & Delivery Spec`,
        updatedBy: project.lead,
        html: `<h1>${issueKey}: ${project.name} Engineering Spec</h1><p>Owner: <strong>${project.lead}</strong> · Status: <code>In Review</code> · Component: <code>${pick(rng, COMPONENTS)}</code></p>${bodyHtml}`,
        comments: buildCommentTree(rng, issueKey, 0, 2, 16),
    };
}

export function buildProjectAnalytics(projectId) {
    const project = getProject(projectId);
    const rng = mulberry32(project.seed * 3571);
    const weekly = [];
    const scatter = [];
    for (let w = 1; w <= 24; w++) {
        for (const component of COMPONENTS) {
            const status = STATUSES[(w + COMPONENTS.indexOf(component)) % STATUSES.length];
            const priority = PRIORITIES[(w + Math.floor(rng() * 4)) % PRIORITIES.length];
            const completed = 4 + Math.floor(rng() * 14);
            const opened = 3 + Math.floor(rng() * 12);
            weekly.push({ week: w, weekLabel: `W${String(w).padStart(2, "0")}`, component, status, priority, completed, opened });
            for (let k = 0; k < 4; k++) {
                const points = [1, 2, 3, 5, 8][Math.floor(rng() * 5)];
                const cycleDays = Number((0.6 + points * (0.45 + rng() * 0.55) + rng() * 1.8).toFixed(2));
                scatter.push({
                    id: `${project.key}-w${w}-${component}-${k}`,
                    week: w,
                    component,
                    status: pick(rng, STATUSES),
                    priority: pick(rng, PRIORITIES),
                    points,
                    cycleDays,
                });
            }
        }
    }
    return { projectId: project.id, weekly, scatter };
}

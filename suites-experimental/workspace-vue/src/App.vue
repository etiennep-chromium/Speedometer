<script setup>
import { computed, ref } from "vue";
import { PROJECTS, getProject } from "./data.js";
import { cachedQueryCount, MAX_CACHED_QUERIES, resetCacheToProject } from "./queryCache.js";
import IssueTableView from "./components/IssueTableView.vue";
import DocDetailView from "./components/DocDetailView.vue";
import AnalyticsView from "./components/AnalyticsView.vue";

function defaultDocKey(projectId) {
    return `${getProject(projectId).key}-101`;
}

const initialRoute = { projectId: PROJECTS[0].id, view: "issues", docKey: defaultDocKey(PROJECTS[0].id) };
const history = ref([initialRoute]);
const historyIdx = ref(0);
const ready = ref(false);

const current = computed(() => history.value[historyIdx.value]);
const activeProject = computed(() => getProject(current.value.projectId));

function pushRoute(next) {
    const cur = current.value;
    if (cur.projectId === next.projectId && cur.view === next.view && cur.docKey === next.docKey) return;
    history.value = [...history.value.slice(0, historyIdx.value + 1), next];
    historyIdx.value = history.value.length - 1;
}

function selectProject(projectId) {
    pushRoute({ projectId, view: "issues", docKey: defaultDocKey(projectId) });
}

function selectView(view) {
    pushRoute({ projectId: current.value.projectId, view, docKey: current.value.docKey });
}

function openDoc(docKey) {
    pushRoute({ projectId: current.value.projectId, view: "doc", docKey });
}

function goBack() {
    if (historyIdx.value > 0) historyIdx.value--;
}

function goForward() {
    if (historyIdx.value < history.value.length - 1) historyIdx.value++;
}

function resetWorkspace() {
    const home = { projectId: PROJECTS[0].id, view: "issues", docKey: defaultDocKey(PROJECTS[0].id) };
    history.value = [home];
    historyIdx.value = 0;
    resetCacheToProject(PROJECTS[0].id);
}
</script>

<template>
    <div :id="ready ? 'workspace-ready' : undefined" class="workspace-shell">
        <aside class="sidebar">
            <div class="brand">Workspace</div>
            <div class="sidebar-label">Projects</div>
            <button v-for="p in PROJECTS" :key="p.id" class="project-btn" :class="{ active: current.projectId === p.id }" :data-project="p.id" @click="selectProject(p.id)">
                <span class="project-dot" :style="{ background: p.color }" />
                <span>{{ p.name }}</span>
                <span class="project-key">{{ p.key }}</span>
            </button>
        </aside>

        <section class="main-area">
            <header class="topbar">
                <div class="nav-group">
                    <button id="btn-back" class="btn" :disabled="historyIdx === 0" @click="goBack">← Back</button>
                    <button id="btn-forward" class="btn" :disabled="historyIdx >= history.length - 1" @click="goForward">Forward →</button>
                    <strong>{{ activeProject.name }}</strong>
                    <span class="cache-pill">Lead: {{ activeProject.lead }}</span>
                </div>

                <div class="tabs-group">
                    <button id="tab-issues" class="btn" :class="{ active: current.view === 'issues' }" @click="selectView('issues')">Issues</button>
                    <button id="tab-doc" class="btn" :class="{ active: current.view === 'doc' }" @click="selectView('doc')">Spec Doc</button>
                    <button id="tab-analytics" class="btn" :class="{ active: current.view === 'analytics' }" @click="selectView('analytics')">Analytics</button>
                    <span class="cache-pill">Cache {{ cachedQueryCount }}/{{ MAX_CACHED_QUERIES }}</span>
                    <button id="btn-reset" class="btn" @click="resetWorkspace">Reset</button>
                </div>
            </header>

            <main class="view-body">
                <IssueTableView v-if="current.view === 'issues'" :project-id="current.projectId" @open-doc="openDoc" @ready="ready = true" />
                <DocDetailView v-else-if="current.view === 'doc'" :project-id="current.projectId" :doc-key="current.docKey" />
                <AnalyticsView v-else :project-id="current.projectId" />
            </main>
        </section>
    </div>
</template>

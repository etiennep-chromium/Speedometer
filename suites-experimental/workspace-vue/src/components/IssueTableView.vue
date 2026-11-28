<script setup>
import { ref, watch } from "vue";
import { useVueTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getExpandedRowModel, getPaginationRowModel } from "@tanstack/vue-table";
import { buildProjectIssues, STATUSES, PRIORITIES } from "../data.js";
import { useCachedQuery } from "../queryCache.js";

const props = defineProps({
    projectId: { type: String, required: true },
});
const emit = defineEmits(["open-doc", "ready"]);

const { data } = useCachedQuery(
    () => ["issues", props.projectId],
    () => buildProjectIssues(props.projectId)
);

const PAGE_SIZE = 50;

const rows = ref([]);
const sorting = ref([]);
const columnFilters = ref([]);
const globalFilter = ref("");
const expanded = ref({});
const pagination = ref({ pageIndex: 0, pageSize: PAGE_SIZE });

const bindUpdater = (r) => (u) => {
    r.value = typeof u === "function" ? u(r.value) : u;
};

function resetPage() {
    pagination.value = { pageIndex: 0, pageSize: PAGE_SIZE };
}

watch(globalFilter, resetPage);

watch(
    data,
    (val) => {
        if (!val) return;
        rows.value = val.map((item) => ({ ...item, labels: [...item.labels], subtasks: item.subtasks.map((s) => ({ ...s })) }));
        sorting.value = [];
        columnFilters.value = [];
        globalFilter.value = "";
        expanded.value = {};
        resetPage();
        emit("ready");
    },
    { immediate: true }
);

function getFacet(col) {
    return table.getColumn(col)?.getFilterValue() ?? "";
}

function setFacet(col, val) {
    const column = table.getColumn(col);
    column.setFilterValue(column.getFilterValue() === val ? undefined : val);
    resetPage();
}

function clearFilters() {
    globalFilter.value = "";
    table.resetColumnFilters();
    resetPage();
}

function toggleSort(id) {
    const cur = sorting.value[0];
    sorting.value = [{ id, desc: cur?.id === id ? !cur.desc : false }];
}

function cycleStatus(item) {
    item.status = STATUSES[(STATUSES.indexOf(item.status) + 1) % STATUSES.length];
}

function toggleStar(item) {
    item.starred = !item.starred;
}

const columns = [
    { accessorKey: "key", header: "Key" },
    { accessorKey: "title", header: "Title" },
    { accessorKey: "status", header: "Status", filterFn: "equalsString" },
    { accessorKey: "priorityRank", id: "priority", header: "Priority", filterFn: (row, _, val) => row.original.priority === val },
    { accessorKey: "assignee", header: "Assignee" },
    { accessorKey: "estimate", header: "Pts" },
    { accessorKey: "updatedDaysAgo", id: "updated", header: "Updated" },
];

const table = useVueTable({
    get data() {
        return rows.value;
    },
    columns,
    getRowId: (row) => row.id,
    state: {
        get sorting() {
            return sorting.value;
        },
        get columnFilters() {
            return columnFilters.value;
        },
        get globalFilter() {
            return globalFilter.value;
        },
        get expanded() {
            return expanded.value;
        },
        get pagination() {
            return pagination.value;
        },
    },
    onSortingChange: bindUpdater(sorting),
    onColumnFiltersChange: bindUpdater(columnFilters),
    onGlobalFilterChange: bindUpdater(globalFilter),
    onExpandedChange: bindUpdater(expanded),
    onPaginationChange: bindUpdater(pagination),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
});
</script>

<template>
    <div id="issue-table-view">
        <div class="filter-bar">
            <input id="issue-search" v-model="globalFilter" class="search-input" placeholder="Filter issues..." />
            <button v-for="p in PRIORITIES" :key="p" class="btn filter-priority" :class="{ active: getFacet('priority') === p }" :data-val="p" @click="setFacet('priority', p)">
                {{ p }}
            </button>
            <button v-for="s in STATUSES" :key="s" class="btn filter-status" :class="{ active: getFacet('status') === s }" :data-val="s" @click="setFacet('status', s)">
                {{ s }}
            </button>
            <button id="filter-clear" class="btn" @click="clearFilters">Clear</button>
            <span class="cache-pill">{{ table.getFilteredRowModel().rows.length }} / {{ rows.length }} issues</span>
            <button id="page-prev" class="btn" :disabled="!table.getCanPreviousPage()" @click="table.previousPage()">Prev</button>
            <span class="cache-pill">Page {{ pagination.pageIndex + 1 }} of {{ Math.max(1, table.getPageCount()) }}</span>
            <button id="page-next" class="btn" :disabled="!table.getCanNextPage()" @click="table.nextPage()">Next</button>
        </div>

        <table class="issue-table">
            <thead>
                <tr>
                    <th>Actions</th>
                    <th><button class="sort-col" data-col="key" @click="toggleSort('key')">Key</button></th>
                    <th><button class="sort-col" data-col="title" @click="toggleSort('title')">Title &amp; Labels</button></th>
                    <th><button class="sort-col" data-col="status" @click="toggleSort('status')">Status</button></th>
                    <th><button class="sort-col" data-col="priority" @click="toggleSort('priority')">Priority</button></th>
                    <th>Assignee</th>
                    <th><button class="sort-col" data-col="estimate" @click="toggleSort('estimate')">Pts</button></th>
                    <th><button class="sort-col" data-col="updated" @click="toggleSort('updated')">Updated</button></th>
                </tr>
            </thead>
            <tbody>
                <template v-for="row in table.getRowModel().rows" :key="row.id">
                    <tr class="issue-row" :data-key="row.original.key">
                        <td>
                            <button class="icon-btn row-expand" @click="row.toggleExpanded()">{{ row.getIsExpanded() ? "▾" : "▸" }}</button>
                            <button class="icon-btn row-star" @click="toggleStar(row.original)">{{ row.original.starred ? "★" : "☆" }}</button>
                            <button class="icon-btn row-open-doc" @click="emit('open-doc', row.original.key)">Spec</button>
                        </td>
                        <td>
                            <svg width="10" height="10" viewBox="0 0 10 10" style="vertical-align: middle; margin-right: 4px">
                                <circle cx="5" cy="5" r="4" :fill="row.original.status === 'done' ? '#10b981' : row.original.status === 'in_progress' ? '#2563eb' : '#94a3b8'" />
                            </svg>
                            <strong>{{ row.original.key }}</strong>
                        </td>
                        <td>
                            <span>{{ row.original.title }}</span>
                            <span v-for="lbl in row.original.labels" :key="lbl" class="badge">{{ lbl }}</span>
                        </td>
                        <td>
                            <button class="icon-btn row-status" @click="cycleStatus(row.original)">{{ row.original.status }}</button>
                        </td>
                        <td>
                            <span class="badge" :class="`badge-${row.original.priority}`">{{ row.original.priority }}</span>
                        </td>
                        <td>{{ row.original.assignee }}</td>
                        <td>{{ row.original.estimate }}</td>
                        <td>{{ row.original.updatedDaysAgo }}d</td>
                    </tr>
                    <tr v-if="row.getIsExpanded()" class="expanded-row">
                        <td colspan="8" class="expanded-cell">
                            <div>{{ row.original.summary }}</div>
                            <ul class="subtask-list">
                                <li v-for="sub in row.original.subtasks" :key="sub.id">{{ sub.done ? "[x]" : "[ ]" }} {{ sub.title }}</li>
                            </ul>
                        </td>
                    </tr>
                </template>
            </tbody>
        </table>
    </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import * as Plot from "@observablehq/plot";
import { buildProjectAnalytics } from "../data.js";
import { useCachedQuery } from "../queryCache.js";

const props = defineProps({
    projectId: { type: String, required: true },
});

const breakdown = ref("status");
const range = ref("all");
const barHost = ref(null);
const scatterHost = ref(null);

const { data } = useCachedQuery(
    () => ["analytics", props.projectId],
    () => buildProjectAnalytics(props.projectId)
);

const filteredWeekly = computed(() => {
    const list = data.value?.weekly ?? [];
    return range.value === "recent" ? list.filter((d) => d.week >= 13) : list;
});

const filteredScatter = computed(() => {
    const list = data.value?.scatter ?? [];
    return range.value === "recent" ? list.filter((d) => d.week >= 13) : list;
});

const componentSummary = computed(() => {
    const byComp = new Map();
    for (const d of filteredWeekly.value) {
        let entry = byComp.get(d.component);
        if (!entry) {
            entry = { component: d.component, completed: 0, opened: 0, cycleSum: 0, count: 0, points: 0 };
            byComp.set(d.component, entry);
        }
        entry.completed += d.completed;
        entry.opened += d.opened;
    }
    for (const d of filteredScatter.value) {
        const entry = byComp.get(d.component);
        if (entry) {
            entry.cycleSum += d.cycleDays;
            entry.count++;
            entry.points += d.points;
        }
    }
    return Array.from(byComp.values()).map((e) => ({
        ...e,
        avgCycle: e.count ? (e.cycleSum / e.count).toFixed(1) : "0.0",
    }));
});

const kpis = computed(() => {
    let completed = 0;
    let opened = 0;
    let cycleSum = 0;
    let count = 0;
    let totalPts = 0;
    for (const c of componentSummary.value) {
        completed += c.completed;
        opened += c.opened;
        cycleSum += c.cycleSum;
        count += c.count;
        totalPts += c.points;
    }
    return { completed, opened, avgCycle: count ? (cycleSum / count).toFixed(1) : "0.0", totalPts };
});

function renderCharts() {
    if (!barHost.value || !scatterHost.value || !filteredWeekly.value.length) return;

    const barSvg = Plot.plot({
        width: 580,
        height: 220,
        marginLeft: 42,
        color: { legend: true },
        x: { label: "Sprint Week" },
        y: { label: "Issues Completed", grid: true },
        marks: [Plot.barY(filteredWeekly.value, Plot.groupX({ y: "sum" }, { x: "weekLabel", y: "completed", fill: breakdown.value })), Plot.ruleY([0])],
    });
    barHost.value.replaceChildren(barSvg);

    const scatterSvg = Plot.plot({
        width: 580,
        height: 220,
        marginLeft: 42,
        color: { legend: true },
        x: { label: "Story Points", grid: true },
        y: { label: "Cycle Time (days)", grid: true },
        marks: [
            Plot.dot(filteredScatter.value, { x: "points", y: "cycleDays", fill: breakdown.value, r: 3.5, fillOpacity: 0.72 }),
            Plot.lineY(filteredScatter.value, Plot.groupX({ y: "mean" }, { x: "points", y: "cycleDays", stroke: "#0f172a", strokeWidth: 2 })),
        ],
    });
    scatterHost.value.replaceChildren(scatterSvg);
}

watch([filteredWeekly, filteredScatter, breakdown, barHost, scatterHost], renderCharts, { flush: "post", immediate: true });
</script>

<template>
    <div id="analytics-view">
        <div class="filter-bar">
            <span>Breakdown:</span>
            <button v-for="m in ['status', 'priority', 'component']" :key="m" class="btn chart-breakdown" :class="{ active: breakdown === m }" :data-mode="m" @click="breakdown = m">
                {{ m }}
            </button>
            <span>Window:</span>
            <button v-for="r in ['all', 'recent']" :key="r" class="btn chart-range" :class="{ active: range === r }" :data-range="r" @click="range = r">
                {{ r === "all" ? "24 Weeks" : "Last 12 Weeks" }}
            </button>
        </div>

        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Completed</div>
                <div class="kpi-value">{{ kpis.completed }}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Opened</div>
                <div class="kpi-value">{{ kpis.opened }}</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Avg Cycle Time</div>
                <div class="kpi-value">{{ kpis.avgCycle }}d</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Delivered Points</div>
                <div class="kpi-value">{{ kpis.totalPts }}</div>
            </div>
        </div>

        <div class="charts-grid">
            <div class="chart-card">
                <strong>Weekly Throughput by {{ breakdown }}</strong>
                <div ref="barHost" class="chart-host" />
            </div>
            <div class="chart-card">
                <strong>Cycle Time vs. Estimate ({{ breakdown }})</strong>
                <div ref="scatterHost" class="chart-host" />
            </div>
            <div class="chart-card">
                <strong>Component Breakdown</strong>
                <table class="issue-table" style="margin-top: 6px">
                    <thead>
                        <tr>
                            <th>Component</th>
                            <th>Completed</th>
                            <th>Opened</th>
                            <th>Avg Cycle</th>
                            <th>Points</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="c in componentSummary" :key="c.component">
                            <td>
                                <strong>{{ c.component }}</strong>
                            </td>
                            <td>{{ c.completed }}</td>
                            <td>{{ c.opened }}</td>
                            <td>{{ c.avgCycle }}d</td>
                            <td>{{ c.points }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

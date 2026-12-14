import { computed, ref, watch } from "vue";
import { QueryClient, notifyManager, useQuery } from "@tanstack/vue-query";

// Flush query subscriber notifications in the current microtask turn rather
// than setTimeout(0), avoiding 4 ms timer clamping and macrotask races.
notifyManager.setScheduler(queueMicrotask);

export const MAX_CACHED_QUERIES = 9;

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: Infinity,
            gcTime: Infinity,
            retry: false,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
        },
    },
});

const lruOrder = [];
export const cachedQueryCount = ref(0);

function serializeKey(queryKey) {
    return JSON.stringify(queryKey);
}

export function touchQueryKey(queryKey) {
    const id = serializeKey(queryKey);
    const existing = lruOrder.findIndex((entry) => entry.id === id);
    if (existing !== -1)
        lruOrder.splice(existing, 1);
    lruOrder.push({ id, queryKey: [...queryKey] });

    while (lruOrder.length > MAX_CACHED_QUERIES) {
        const evicted = lruOrder.shift();
        queryClient.removeQueries({ queryKey: evicted.queryKey, exact: true });
    }
    cachedQueryCount.value = lruOrder.length;
}

export function resetCacheToProject(projectId) {
    for (let i = lruOrder.length - 1; i >= 0; i--) {
        if (lruOrder[i].queryKey[1] !== projectId) {
            const [evicted] = lruOrder.splice(i, 1);
            queryClient.removeQueries({ queryKey: evicted.queryKey, exact: true });
        }
    }
    cachedQueryCount.value = lruOrder.length;
}

export function useCachedQuery(keyFn, queryFn) {
    const queryKey = computed(keyFn);
    watch(queryKey, touchQueryKey, { immediate: true });
    return useQuery({ queryKey, queryFn });
}

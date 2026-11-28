<script setup>
import { onBeforeUnmount, ref, watch } from "vue";
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import { buildIssueDoc } from "../data.js";
import { useCachedQuery } from "../queryCache.js";
import CommentItem from "./CommentItem.vue";

const props = defineProps({
    projectId: { type: String, required: true },
    docKey: { type: String, required: true },
});

const { data } = useCachedQuery(
    () => ["doc", props.projectId, props.docKey],
    () => buildIssueDoc(props.projectId, props.docKey)
);

function cloneComments(list) {
    return list.map((c) => ({ ...c, replies: cloneComments(c.replies) }));
}

const comments = ref([]);
const revisionCount = ref(0);
let replyCounter = 0;
let formatStep = 0;

const editor = useEditor({
    extensions: [StarterKit],
    content: "",
});

watch(
    [editor, data],
    ([ed, doc]) => {
        if (!ed || !doc) return;
        ed.commands.setContent(doc.html, false);
        comments.value = cloneComments(doc.comments);
        revisionCount.value = 0;
        formatStep = 0;
    },
    { immediate: true }
);

onBeforeUnmount(() => {
    editor.value?.destroy();
});

function insertSection() {
    const ed = editor.value;
    if (!ed) return;
    revisionCount.value++;
    ed.chain()
        .focus("end")
        .insertContent(
            `<h3>Revision ${revisionCount.value}: Benchmark Verification Notes</h3>` +
                `<p>Updated <strong>${props.docKey}</strong> checklist to confirm incremental rendering and bounded query eviction across project views.</p>` +
                `<ul><li>Verified paginated reactive table teardown.</li><li>Confirmed clean ProseMirror transaction history.</li></ul>`
        )
        .run();
}

function toggleBoldSelection() {
    const ed = editor.value;
    if (!ed) return;
    const size = ed.state.doc.content.size;
    const from = Math.min(2 + (formatStep % 5) * 180, Math.max(2, size - 60));
    const to = Math.min(from + 64, size - 1);
    formatStep++;
    if (to > from) ed.chain().focus().setTextSelection({ from, to }).toggleBold().toggleItalic().run();
}

function toggleCodeSection() {
    const ed = editor.value;
    if (!ed) return;
    ed.chain().focus("end").insertContent(`<pre><code>assertCacheWithinBudget("${props.projectId}", 9);</code></pre>`).run();
}

function undoEdit() {
    editor.value?.chain().focus().undo().run();
}

function redoEdit() {
    editor.value?.chain().focus().redo().run();
}

function onUpvote(comment) {
    comment.upvoted = !comment.upvoted;
    comment.votes += comment.upvoted ? 1 : -1;
}

function onToggle(comment) {
    comment.collapsed = !comment.collapsed;
}

function onReply(comment) {
    replyCounter++;
    comment.collapsed = false;
    comment.replies.push({
        id: `${comment.id}-r${replyCounter}`,
        author: "M. Chen",
        role: "Staff Eng",
        timeAgo: "just now",
        body: `Follow-up #${replyCounter} on ${props.docKey}: verified edge case and linked trace snapshot.`,
        votes: 1,
        upvoted: true,
        collapsed: false,
        replies: [],
    });
}
</script>

<template>
    <div id="doc-detail-view" class="doc-layout">
        <div class="doc-card">
            <div class="toolbar">
                <button id="doc-insert-section" class="btn" @click="insertSection">+ Insert Section</button>
                <button id="doc-toggle-bold" class="btn" @click="toggleBoldSelection">Bold / Italic</button>
                <button id="doc-toggle-code" class="btn" @click="toggleCodeSection">+ Code Snippet</button>
                <button id="doc-undo" class="btn" @click="undoEdit">Undo</button>
                <button id="doc-redo" class="btn" @click="redoEdit">Redo</button>
                <span class="cache-pill">{{ data?.key }} · Rev {{ revisionCount }}</span>
            </div>
            <div class="tiptap-surface">
                <EditorContent :editor="editor" />
            </div>
        </div>

        <div class="comments-card">
            <strong>Discussion Threads ({{ comments.length }} threads)</strong>
            <CommentItem v-for="c in comments" :key="c.id" :comment="c" @upvote="onUpvote" @toggle="onToggle" @reply="onReply" />
        </div>
    </div>
</template>

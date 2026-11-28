<script setup>
defineOptions({ name: "CommentItem" });

const props = defineProps({
    comment: { type: Object, required: true },
    depth: { type: Number, default: 0 },
});

const emit = defineEmits(["upvote", "toggle", "reply"]);
</script>

<template>
    <div class="comment-node" :data-comment-id="comment.id" :data-depth="depth">
        <div class="comment-header">
            <strong>{{ comment.author }}</strong>
            <span>{{ comment.role }}</span>
            <span>· {{ comment.timeAgo }}</span>
            <button class="icon-btn comment-upvote" @click="emit('upvote', comment)">{{ comment.upvoted ? "▲" : "△" }} {{ comment.votes }}</button>
            <button v-if="comment.replies.length" class="icon-btn comment-toggle" @click="emit('toggle', comment)">{{ comment.collapsed ? `Expand (${comment.replies.length})` : "Collapse" }}</button>
            <button class="icon-btn comment-reply" @click="emit('reply', comment)">Reply</button>
        </div>
        <p class="comment-body">{{ comment.body }}</p>
        <div v-if="!comment.collapsed && comment.replies.length">
            <CommentItem v-for="child in comment.replies" :key="child.id" :comment="child" :depth="depth + 1" @upvote="emit('upvote', $event)" @toggle="emit('toggle', $event)" @reply="emit('reply', $event)" />
        </div>
    </div>
</template>

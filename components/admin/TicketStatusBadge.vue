<script setup lang="ts">
/**
 * TicketStatusBadge — cor + rótulo por status do chamado (SPEC-tickets-mvp).
 */
const props = defineProps<{ status: string }>();

const LABELS: Record<string, string> = {
	open: "Aberto",
	in_progress: "Em atendimento",
	resolved: "Resolvido",
	closed: "Encerrado",
};
const label = () => LABELS[props.status] ?? props.status;
</script>

<template>
  <span
    class="badge"
    :data-status="status"
  >{{ label() }}</span>
</template>

<style scoped>
.badge {
	display: inline-block;
	padding: 2px 10px;
	border-radius: 999px;
	font-size: 12px;
	font-weight: 600;
	line-height: 1.6;
	border: 1px solid var(--border);
	white-space: nowrap;
}
.badge[data-status="open"] {
	background: #fef3c7;
	color: #92400e;
	border-color: #fcd34d;
}
.badge[data-status="in_progress"] {
	background: #dbeafe;
	color: #1e40af;
	border-color: #93c5fd;
}
.badge[data-status="resolved"] {
	background: #d1fae5;
	color: #065f46;
	border-color: #6ee7b7;
}
.badge[data-status="closed"] {
	background: #e5e7eb;
	color: #374151;
	border-color: #9ca3af;
}
</style>

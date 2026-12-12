<script setup lang="ts">
/**
 * KpiCard — card de KPI do dashboard (SPEC-metrics-dashboard RF-04).
 * label + valor + hint; badge âmbar quando warn=true (inadimplência/churn).
 */
defineProps<{
	label: string;
	value: string;
	hint?: string;
	warn?: boolean;
}>();
</script>

<template>
  <div
    class="kpi"
    :class="{ warn }"
  >
    <span class="label">{{ label }}</span>
    <span class="value">{{ value }}</span>
    <span
      v-if="hint"
      class="hint"
    >{{ hint }}</span>
  </div>
</template>

<style scoped>
.kpi {
	display: flex;
	flex-direction: column;
	gap: .3rem;
	padding: .9rem 1rem;
	border: 1px solid #e3eaf2;
	border-left: 3px solid #136fd0;
	border-radius: 10px;
	background: #fff;
	min-width: 150px;
}
.kpi.warn {
	border-left-color: #d97706;
	background: #fffbeb;
}
.label {
	font-size: .78rem;
	color: #5b6b7c;
	text-transform: uppercase;
	letter-spacing: .04em;
}
.value {
	font-size: 1.45rem;
	font-weight: 650;
	color: #0b2239;
	font-variant-numeric: tabular-nums;
}
.hint {
	font-size: .76rem;
	color: #7a8a9a;
}
</style>

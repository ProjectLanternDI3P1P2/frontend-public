<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import UiBadge from "~/shared/ui/UiBadge.vue";
import { formatProgressAge, parseConsolidationDate } from "../statisticsRules";

const props = defineProps<{ value?: string | null }>();
const now = ref(new Date());
let timer: number | undefined;
const date = computed(() => parseConsolidationDate(props.value));
const label = computed(() => date.value && formatProgressAge(date.value, now.value));

onMounted(() => {
  timer = window.setInterval(() => { now.value = new Date(); }, 30_000);
});
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
  <UiBadge v-if="label">
    <time :datetime="value ?? undefined">{{ label }}</time>
  </UiBadge>
</template>

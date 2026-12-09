<script lang="ts">
import { computed, onMounted, shallowRef } from "vue";
import { parseConsolidationDate } from "../statisticsRules";

const dateTimeOptions: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

const serverFormat = new Intl.DateTimeFormat("en-GB", {
  ...dateTimeOptions,
  timeZone: "UTC",
  timeZoneName: "short",
});
let browserFormat: Intl.DateTimeFormat | undefined;
</script>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{ value?: string | null; fallback?: string }>(),
  { value: null, fallback: "an unknown time" },
);
const date = computed(() => parseConsolidationDate(props.value));
const formatter = shallowRef(serverFormat);

onMounted(() => {
  browserFormat ??= new Intl.DateTimeFormat(
    navigator.languages,
    dateTimeOptions,
  );
  formatter.value = browserFormat;
});
</script>

<template>
  <time v-if="date" :datetime="value ?? undefined">{{
    formatter.format(date)
  }}</time>
  <span v-else>{{ fallback }}</span>
</template>

<script setup lang="ts">
/**
 * ADR-FE-003 — Entry point of the hybrid-rendered public site.
 */
const { siteUrl } = useRuntimeConfig().public;
const route = useRoute();
// Without the query: a filtered page is the same page to a search engine.
const canonical = computed(
  () => siteUrl + (route.path.replace(/\/+$/, "") || "/"),
);

useHead({
  titleTemplate: (title) =>
    title ? `${title} — Project Lantern` : "Project Lantern",
  link: () => [{ rel: "canonical", href: canonical.value }],
});
useSeoMeta({
  ogSiteName: "Project Lantern",
  ogType: "website",
  ogLocale: "en_US",
  ogUrl: canonical,
  ogImage: `${siteUrl}/media/social-card.jpg`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "A hero facing a boss in the dungeon of Project Lantern.",
  twitterCard: "summary_large_image",
});
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <UiConnectionNotice />
</template>

<script setup lang="ts">
import type { WpPost } from "#shared/types";

const route = useRoute();
const after = computed(() =>
  typeof route.query.after === "string" ? route.query.after : undefined,
);
const { data } = await useContentList<WpPost>("post", () => ({
  first: 10,
  after: after.value,
}));

// Each page of results is its own canonical URL, so crawlers can walk the whole archive.
useSeo(() => ({
  title: after.value ? "Blog (older posts)" : "Blog",
  description: "Study guides, exam tips and articles.",
  path: after.value
    ? `/blog?after=${encodeURIComponent(after.value)}`
    : "/blog",
}));
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-12">
    <h1 class="text-4xl font-extrabold tracking-tight">Blog</h1>
    <ul class="mt-8 divide-y divide-line">
      <li v-for="p in data?.nodes" :key="p.slug" class="py-5">
        <NuxtLink
          :to="`/blog/${p.slug}`"
          class="text-xl font-bold hover:underline"
          >{{ p.title }}</NuxtLink
        >
        <p v-if="p.postFields?.subtitle" class="text-moss">
          {{ p.postFields.subtitle }}
        </p>
        <SafeHtml :html="p.excerpt" class="mt-2" />
      </li>
    </ul>
    <nav v-if="data?.pageInfo.hasNextPage" class="mt-8" aria-label="Pagination">
      <NuxtLink
        :to="{ path: '/blog', query: { after: data.pageInfo.endCursor } }"
        class="btn-quiet"
        >Older posts</NuxtLink
      >
    </nav>
  </section>
</template>

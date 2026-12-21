<script setup lang="ts">
import type { WpPage } from "#shared/types";

const page = await useContent<WpPage>("page", "home");
const site = useSiteUrl();
const { siteName } = useRuntimeConfig().public;
const hero = computed(() => page.value.pageFields?.heroImage?.node);

useSeo(() => ({
  title: page.value.pageFields?.seo?.title || page.value.title,
  description:
    page.value.pageFields?.seo?.description || page.value.pageFields?.intro,
  path: "/",
  image: hero.value?.sourceUrl,
  jsonLd: websiteLd({ name: siteName, url: site }),
}));
</script>

<template>
  <section class="mx-auto max-w-6xl px-5 py-16">
    <h1 class="text-5xl font-extrabold tracking-tighter">
      {{ page.pageFields?.headline || page.title }}
    </h1>
    <p class="mt-4 max-w-2xl text-xl text-moss">{{ page.pageFields?.intro }}</p>
    <WpImage :image="page.pageFields?.heroImage" priority class="mt-8 w-full" />
  </section>
</template>

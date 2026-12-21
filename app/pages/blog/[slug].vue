<script setup lang="ts">
import type { WpPost } from "#shared/types";

const route = useRoute();
const post = await useContent<WpPost>("post", () => String(route.params.slug));
const site = useSiteUrl();
const { siteName } = useRuntimeConfig().public;
const url = computed(() => `${site}/blog/${post.value.slug}`);
const description = computed(() => htmlToText(post.value.excerpt));
const image = computed(() => post.value.featuredImage?.node?.sourceUrl);

useSeo(() => ({
  title: post.value.title,
  description: description.value,
  image: image.value,
  type: "article",
  publishedTime: post.value.dateGmt && `${post.value.dateGmt}Z`,
  modifiedTime: post.value.modifiedGmt && `${post.value.modifiedGmt}Z`,
  jsonLd: [
    articleLd({
      url: url.value,
      headline: post.value.title,
      description: description.value,
      image: image.value,
      published: post.value.dateGmt,
      modified: post.value.modifiedGmt,
      siteName,
      siteUrl: site,
    }),
    breadcrumbLd([
      { name: "Home", url: `${site}/` },
      { name: "Blog", url: `${site}/blog` },
      { name: post.value.title, url: url.value },
    ]),
  ],
}));
</script>

<template>
  <article class="mx-auto max-w-3xl px-5 py-12">
    <h1 class="text-4xl font-extrabold tracking-tight">{{ post.title }}</h1>
    <p v-if="post.postFields?.subtitle" class="mt-2 text-xl text-moss">
      {{ post.postFields.subtitle }}
    </p>
    <WpImage :image="post.featuredImage" priority class="mt-6 w-full" />
    <SafeHtml
      :html="post.content"
      class="mt-8 space-y-4 text-lg leading-relaxed"
    />
  </article>
</template>

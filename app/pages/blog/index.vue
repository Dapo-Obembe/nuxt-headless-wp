<script setup lang="ts">
import type { WpPost } from '#shared/types'

useSeoMeta({ title: 'Blog' })
const { data } = await useContentList<WpPost>('post', { first: 10 })
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-12">
    <h1 class="text-4xl font-extrabold tracking-tight">Blog</h1>
    <ul class="mt-8 divide-y divide-line">
      <li v-for="p in data?.nodes" :key="p.slug" class="py-5">
        <NuxtLink :to="`/blog/${p.slug}`" class="text-xl font-bold hover:underline">{{ p.title }}</NuxtLink>
        <p v-if="p.postFields?.subtitle" class="text-moss">{{ p.postFields.subtitle }}</p>
        <SafeHtml :html="p.excerpt" class="mt-2" />
      </li>
    </ul>
  </section>
</template>

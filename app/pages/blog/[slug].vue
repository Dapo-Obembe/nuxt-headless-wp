<script setup lang="ts">
import type { WpPost } from '#shared/types'

const route = useRoute()
const post = await useContent<WpPost>('post', () => String(route.params.slug))
useSeoMeta({ title: post.value.title })
</script>

<template>
  <article class="mx-auto max-w-3xl px-5 py-12">
    <h1 class="text-4xl font-extrabold tracking-tight">{{ post.title }}</h1>
    <p v-if="post.postFields?.subtitle" class="mt-2 text-xl text-moss">{{ post.postFields.subtitle }}</p>
    <SafeHtml :html="post.content" class="mt-8 space-y-4 text-lg leading-relaxed" />
  </article>
</template>

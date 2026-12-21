<script setup lang="ts">
import type { WpPage } from '#shared/types'

const route = useRoute()
const uri = computed(() => [route.params.slug].flat().join('/'))
const page = await useContent<WpPage>('page', uri)

useSeoMeta({ title: page.value.pageFields?.seo?.title || page.value.title, description: page.value.pageFields?.seo?.description })
const hero = computed(() => page.value.pageFields?.heroImage?.node)
</script>

<template>
  <article>
    <header class="mx-auto max-w-6xl px-5 pt-14">
      <h1 class="text-5xl font-extrabold tracking-tighter">{{ page.pageFields?.headline || page.title }}</h1>
      <p v-if="page.pageFields?.intro" class="mt-4 max-w-2xl text-xl text-moss">{{ page.pageFields.intro }}</p>
      <img v-if="hero" :src="hero.sourceUrl" :alt="hero.altText ?? ''" class="mt-8 w-full" />
    </header>
    <SectionRenderer :sections="page.pageFields?.sections" />
  </article>
</template>

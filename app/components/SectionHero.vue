<script setup lang="ts">
defineProps<{ heading?: string; subheading?: string; link?: { url: string; title: string } | null }>()
</script>

<template>
  <section class="mx-auto max-w-6xl px-5 py-16">
    <h2 class="text-5xl font-extrabold tracking-tighter">{{ heading }}</h2>
    <p class="mt-4 text-xl text-moss">{{ subheading }}</p>
    <a v-if="link" :href="safeHref(link.url)" class="btn-primary mt-8">{{ link.title }}</a>
  </section>
</template>

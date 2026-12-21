<script setup lang="ts">
defineProps<{ body?: string }>()
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-10">
    <SafeHtml :html="body" class="space-y-4 text-lg leading-relaxed" />
  </section>
</template>

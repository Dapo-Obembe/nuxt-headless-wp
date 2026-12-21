<script setup lang="ts">
defineProps<{ title: string; lead?: string }>()
</script>

<template>
  <section class="mx-auto max-w-6xl px-5 py-12 sm:py-16">
    <div class="max-w-md">
      <h1 class="text-4xl font-extrabold tracking-tight">{{ title }}</h1>
      <p v-if="lead" class="mt-3 text-lg text-moss">{{ lead }}</p>
      <div class="panel mt-8 p-6"><slot /></div>
      <p v-if="$slots.below" class="mt-5 text-sm text-moss"><slot name="below" /></p>
    </div>
  </section>
</template>

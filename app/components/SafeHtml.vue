<script setup lang="ts">
/**
 * The ONLY place in the app allowed to use v-html.
 * Feed it fields that the server listed under `html` in server/graphql/registry.ts
 * (those are sanitised before they leave the server). Never pass it anything else.
 */
withDefaults(defineProps<{ html?: string | null; tag?: string }>(), { tag: 'div' })
</script>

<template>
  <component :is="tag" v-html="html ?? ''" />
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import SectionHero from './SectionHero.vue'
import SectionText from './SectionText.vue'

defineProps<{ sections?: ({ __typename: string } & Record<string, unknown>)[] | null }>()

// Flexible-content layouts → components. Keys are the __typename values GraphiQL shows.
// Unknown layouts are skipped; names are never resolved from data.
const registry: Record<string, Component> = {
  PageFields_Sections_Hero: SectionHero,
  PageFields_Sections_TextBlock: SectionText,
}
</script>

<template>
  <template v-for="(s, i) in sections" :key="i">
    <component :is="registry[s.__typename]" v-if="registry[s.__typename]" v-bind="s" />
  </template>
</template>

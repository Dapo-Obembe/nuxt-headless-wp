<script setup lang="ts">
import type { WpImage } from "#shared/types";

// Width/height stop layout shift (a Core Web Vitals factor). `priority` is for the one big image
// above the fold (the LCP image): it loads first instead of lazily.
const props = defineProps<{ image?: WpImage | null; priority?: boolean }>();
const img = computed(() => props.image?.node);
</script>

<template>
  <img
    v-if="img"
    :src="img.sourceUrl"
    :alt="img.altText ?? ''"
    :width="img.mediaDetails?.width ?? undefined"
    :height="img.mediaDetails?.height ?? undefined"
    :loading="priority ? 'eager' : 'lazy'"
    :fetchpriority="priority ? 'high' : undefined"
    decoding="async"
    class="h-auto max-w-full"
  />
</template>

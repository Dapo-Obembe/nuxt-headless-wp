<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const known: Record<number, string> = {
  403: 'Your role does not include this page.',
  404: 'That page does not exist.',
}
const message = computed(() => known[props.error.statusCode ?? 500] ?? 'Something went wrong on our side. Try again in a moment.')
useHead({ title: String(props.error.statusCode) })
</script>

<template>
  <NuxtLayout>
    <section class="mx-auto max-w-6xl px-5 py-20">
      <p class="text-6xl font-extrabold tracking-tighter">{{ error.statusCode }}</p>
      <p class="mt-4 max-w-prose text-xl">{{ message }}</p>
      <button class="btn-primary mt-8" @click="clearError({ redirect: '/' })">Back to the start</button>
    </section>
  </NuxtLayout>
</template>

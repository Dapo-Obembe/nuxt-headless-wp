<script setup lang="ts">
const siteName = useRuntimeConfig().public.siteName
useHead({ titleTemplate: (t) => (t ? `${t} · ${siteName}` : siteName) })
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

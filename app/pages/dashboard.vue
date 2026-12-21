<script setup lang="ts">
definePageMeta({ middleware: 'auth', capabilities: ['hl_view_dashboard'] })
useSeoMeta({ title: 'Dashboard', robots: 'noindex' })

const { user, can } = useAuth()

// Each frontend action maps to ONE capability. Add rows as you add features.
const actions = [
  { label: 'View your dashboard', cap: 'hl_view_dashboard', to: undefined },
  { label: 'Write post drafts', cap: 'edit_posts', to: '/editor' },
  { label: 'Upload media', cap: 'upload_files', to: undefined },
  { label: 'Moderate content', cap: 'hl_moderate', to: undefined },
]
</script>

<template>
  <section class="mx-auto max-w-6xl px-5 py-12">
    <h1 class="text-4xl font-extrabold tracking-tight">Hello, {{ user?.displayName }}</h1>
    <p class="mt-3 flex flex-wrap items-center gap-2 text-lg text-moss">
      You hold
      <span v-for="r in user?.roles" :key="r" class="rounded-full bg-marigold px-3 py-0.5 text-base font-semibold text-pine">{{ r }}</span>
    </p>

    <div class="panel mt-10 max-w-3xl">
      <h2 class="border-b border-line px-5 py-4 text-lg font-bold">What this role unlocks</h2>
      <ul class="divide-y divide-line">
        <li v-for="a in actions" :key="a.cap" class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <p class="font-semibold">{{ a.label }}</p>
            <p v-if="!can(a.cap)" class="text-sm text-moss">Needs a role with <code class="font-mono">{{ a.cap }}</code></p>
          </div>
          <template v-if="can(a.cap)">
            <NuxtLink v-if="a.to" :to="a.to" class="btn-primary !py-1.5 !text-sm">Open</NuxtLink>
            <span v-else class="font-semibold text-ok">Allowed</span>
          </template>
          <span v-else class="font-semibold text-moss">Locked</span>
        </li>
      </ul>
    </div>
    <p class="mt-6 max-w-3xl text-moss">
      Change a member's role under Users in WordPress. The new access applies on their next request, with no re-login needed.
    </p>
  </section>
</template>

<script setup lang="ts">
const { loggedIn } = useAuth()
useSeoMeta({ title: 'Headless WordPress, front door locked', description: 'Nuxt frontend with WordPress accounts, roles and sessions.' })

const holders = [
  { who: 'Browser', has: 'One encrypted cookie. It cannot read it, copy the WordPress token out of it, or forge it.' },
  { who: 'Nuxt server', has: 'The WordPress key and the cookie secret. Validates every request and checks your role before acting.' },
  { who: 'WordPress', has: 'Users, passwords, roles and sessions. Anything you change in wp-admin applies on the next request.' },
]
</script>

<template>
  <section class="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-[1.15fr_1fr] md:py-24">
    <div>
      <h1 class="text-5xl font-extrabold leading-[1.02] tracking-tighter sm:text-6xl">
        Headless WordPress with the front door locked.
      </h1>
      <p class="mt-6 max-w-xl text-xl leading-relaxed text-moss">
        Sign up here and you appear in the WordPress Users screen. The role you hold there decides which actions you get on this site.
      </p>
      <div class="mt-9 flex flex-wrap gap-3">
        <NuxtLink v-if="loggedIn" to="/dashboard" class="btn-primary">Open your dashboard</NuxtLink>
        <template v-else>
          <NuxtLink to="/register" class="btn-primary">Create an account</NuxtLink>
          <NuxtLink to="/login" class="btn-quiet">Sign in</NuxtLink>
        </template>
      </div>
    </div>

    <div class="panel self-start">
      <h2 class="border-b border-line px-5 py-4 text-lg font-bold">Who holds what</h2>
      <dl class="divide-y divide-line">
        <div v-for="h in holders" :key="h.who" class="grid gap-1 px-5 py-4">
          <dt class="font-bold">{{ h.who }}</dt>
          <dd class="text-moss">{{ h.has }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

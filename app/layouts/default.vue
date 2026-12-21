<script setup lang="ts">
const { loggedIn, user, can, logout } = useAuth();
const siteName = useRuntimeConfig().public.siteName;
const leaving = ref(false);
async function signOut() {
  leaving.value = true;
  await logout();
  leaving.value = false;
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10 focus:bg-marigold focus:px-3 focus:py-2"
    >
      Skip to content
    </a>
    <header class="border-b border-line bg-surface">
      <nav
        class="mx-auto flex h-14 max-w-6xl items-center justify-between px-5"
        aria-label="Main"
      >
        <NuxtLink
          to="/"
          class="flex items-center gap-2 text-lg font-extrabold tracking-tight"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <rect x="2" y="8" width="16" height="10" fill="var(--color-pine)" />
            <path
              d="M6 8V6a4 4 0 0 1 8 0v2"
              fill="none"
              stroke="var(--color-pine)"
              stroke-width="2.5"
            />
            <rect
              x="9"
              y="11.5"
              width="2"
              height="3.5"
              fill="var(--color-marigold)"
            />
          </svg>
          {{ siteName }}
        </NuxtLink>

        <ul class="flex items-center gap-1 text-sm font-medium">
          <template v-if="loggedIn">
            <li>
              <NuxtLink
                to="/dashboard"
                class="rounded-sm px-3 py-2 hover:bg-pine/5"
                active-class="bg-pine/10"
                >Dashboard</NuxtLink
              >
            </li>
            <li v-if="can('edit_posts')">
              <NuxtLink
                to="/editor"
                class="rounded-sm px-3 py-2 hover:bg-pine/5"
                active-class="bg-pine/10"
                >Editor</NuxtLink
              >
            </li>
            <li class="hidden px-3 text-moss sm:block">
              {{ user?.displayName }}
            </li>
            <li>
              <button
                class="btn-quiet !px-3 !py-1.5 !text-sm"
                :disabled="leaving"
                @click="signOut"
              >
                Sign out
              </button>
            </li>
          </template>
          <template v-else>
            <li>
              <NuxtLink to="/login" class="rounded-sm px-3 py-2 hover:bg-pine/5"
                >Sign in</NuxtLink
              >
            </li>
            <li>
              <NuxtLink
                to="/register"
                class="btn-primary !px-3 !py-1.5 !text-sm"
                >Create account</NuxtLink
              >
            </li>
          </template>
        </ul>
      </nav>
    </header>

    <main id="main" class="flex-1"><slot /></main>

    <footer class="border-t border-line px-5 py-6 text-sm text-moss">
      <div class="mx-auto max-w-6xl">
        {{ siteName }} · Nuxt frontend, WordPress back end. Made by Dapo Obembe
      </div>
    </footer>
  </div>
</template>

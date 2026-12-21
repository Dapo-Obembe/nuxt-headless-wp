declare module '#app' {
  interface PageMeta {
    /** Capabilities (not role names) the signed-in user must hold to view the page. */
    capabilities?: string[]
  }
}

export default defineNuxtRouteMiddleware((to) => {
  const { user, can } = useAuth()
  if (!user.value) return navigateTo({ path: '/login', query: { next: to.fullPath } })

  const needed = to.meta.capabilities ?? []
  if (!needed.every(can)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden', fatal: true })
  }
})

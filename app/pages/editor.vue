<script setup lang="ts">
import { createPostSchema, fieldErrorsOf } from '#shared/schemas/auth'

definePageMeta({ middleware: 'auth', capabilities: ['edit_posts'] })
useSeoMeta({ title: 'Editor', robots: 'noindex' })

interface Row { databaseId: number; title: string; status: string }

const op = useOp()
const { data, refresh } = await useFetch<{ nodes: Row[] }>('/api/op/post.mine') // GET operation, runs as you
const { pending, error, fieldErrors, run } = useSubmit()
const form = reactive({ title: '', content: '' })
const saved = ref(false)

async function submit() {
  saved.value = false
  const parsed = createPostSchema.safeParse(form)
  if (!parsed.success) {
    fieldErrors.value = fieldErrorsOf(parsed.error)
    return
  }
  if (await run(() => op.mutate('post.create', parsed.data))) {
    form.title = ''
    form.content = ''
    saved.value = true
    await refresh()
  }
}

async function remove(id: number) {
  if (await run(() => op.mutate('post.delete', { id }))) await refresh()
}
</script>

<template>
  <section class="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-2">
    <div>
      <h1 class="text-4xl font-extrabold tracking-tight">Write a draft</h1>
      <p class="mt-3 text-lg text-moss">Drafts land in WordPress under your name. An editor publishes them.</p>
      <form class="panel mt-8 space-y-5 p-6" novalidate @submit.prevent="submit">
        <FormField v-model="form.title" label="Title" name="title" :error="fieldErrors.title?.[0]" />
        <div class="space-y-1.5">
          <label for="content" class="block text-sm font-semibold">Body</label>
          <textarea id="content" v-model="form.content" name="content" rows="8" class="input" />
          <p v-if="fieldErrors.content?.[0]" class="field-error" role="alert">{{ fieldErrors.content[0] }}</p>
        </div>
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <p v-if="saved" role="status" class="font-semibold text-ok">Draft saved.</p>
        <button class="btn-primary" :disabled="pending">{{ pending ? 'Saving…' : 'Save draft' }}</button>
      </form>
    </div>

    <div>
      <h2 class="text-2xl font-bold">Your recent posts</h2>
      <ul v-if="data?.nodes.length" class="panel mt-5 divide-y divide-line">
        <li v-for="p in data.nodes" :key="p.databaseId" class="flex items-center justify-between gap-3 px-5 py-3">
          <span class="font-medium">{{ p.title || '(no title)' }}</span>
          <span class="flex items-center gap-3">
            <span class="rounded-full border border-line px-2.5 py-0.5 text-sm text-moss">{{ p.status }}</span>
            <button class="link text-sm" :disabled="pending" @click="remove(p.databaseId)">Delete</button>
          </span>
        </li>
      </ul>
      <p v-else class="mt-5 text-moss">Nothing yet. Your first draft will show up here.</p>
    </div>
  </section>
</template>

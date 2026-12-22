<script setup lang="ts">
import type { WpProduct } from "#shared/types";

const site = useSiteUrl();
const { siteName } = useRuntimeConfig().public;

const description = "Explore our collection of quality products.";

const {
  data: products,
  status,
  error,
} = await useContentList<WpProduct>("product", {
  first: 12,
});

useSeo(() => ({
  title: `Shop | ${siteName}`,
  description,
  path: "/shop/",
  jsonLd: [
    shopLd({
      name: `Shop | ${siteName}`,
      url: `${site}/shop/`,
      description,
      products: (products.value?.nodes ?? []).map((p) => ({
        name: p.name,
        url: `${site}/product/${p.slug}/`,
        image: p.image?.sourceUrl,
      })),
    }),
    breadcrumbLd([
      { name: "Home", url: `${site}/` },
      { name: "Shop", url: `${site}/shop/` },
    ]),
  ],
}));
</script>

<template>
  <main class="mx-auto max-w-6xl px-5 py-16">
    <header class="mb-10">
      <h1 class="text-4xl font-bold tracking-tight">Shop</h1>
      <p class="mt-3 text-gray-600">{{ description }}</p>
    </header>

    <p v-if="status === 'pending'">Loading products...</p>
    <p v-else-if="error">Unable to load products.</p>

    <div
      v-else-if="products?.nodes.length"
      class="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4"
    >
      <article v-for="product in products.nodes" :key="product.databaseId">
        <NuxtLink :to="`/product/${product.slug}/`">
          <div class="aspect-square overflow-hidden rounded-xl bg-gray-100">
            <img
              v-if="product.image?.sourceUrl"
              :src="product.image.sourceUrl"
              :alt="product.image.altText || product.name"
              class="h-full w-full object-cover"
              loading="lazy"
            />
          </div>

          <h2 class="mt-3 font-semibold">{{ product.name }}</h2>
          <p class="mt-1">{{ product.price }}</p>
        </NuxtLink>
      </article>
    </div>

    <p v-else>No products available.</p>
  </main>
</template>

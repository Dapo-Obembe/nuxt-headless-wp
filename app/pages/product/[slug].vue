<script setup lang="ts">
import type { WpProduct } from "#shared/types";

const route = useRoute();
const site = useSiteUrl();
const { siteName, currencyCode } = useRuntimeConfig().public;

const slug = computed(() => String(route.params.slug));

const product = await useContent<WpProduct>("product", slug);

const price = computed(
  () =>
    product.value.salePrice ||
    product.value.price ||
    product.value.regularPrice,
);

const description = computed(
  () => product.value.shortDescription || product.value.description || "",
);

const url = computed(() => `${site}/product/${product.value.slug}/`);

useSeo(() => ({
  title: `${product.value.name} | ${siteName}`,
  description: description.value.replace(/<[^>]*>/g, "").slice(0, 160),
  path: `/product/${slug.value}/`,
  image: product.value.image?.sourceUrl,

  jsonLd: [
    productLd({
      name: product.value.name,
      url: url.value,
      description: description.value.replace(/<[^>]*>/g, ""),
      image: product.value.image?.sourceUrl,
      sku: product.value.sku,
      price: price.value,
      currency: "NGN",
      stockStatus: product.value.stockStatus,
    }),

    breadcrumbLd([
      { name: "Home", url: `${site}/` },
      { name: "Shop", url: `${site}/shop/` },
      { name: product.value.name, url: url.value },
    ]),
  ],
}));
</script>

<template>
  <main class="mx-auto max-w-6xl px-5 py-16">
    <nav class="mb-8 text-sm text-gray-500">
      <NuxtLink to="/">Home</NuxtLink> / <NuxtLink to="/shop/">Shop</NuxtLink> /
      {{ product.name }}
    </nav>

    <div class="grid gap-12 md:grid-cols-2">
      <div class="overflow-hidden rounded-xl bg-gray-100">
        <img
          v-if="product.image?.sourceUrl"
          :src="product.image.sourceUrl"
          :alt="product.image.altText || product.name"
          class="w-full object-cover"
        />
      </div>

      <section>
        <h1 class="text-4xl font-bold">{{ product.name }}</h1>

        <p class="mt-5 text-2xl font-semibold">
          {{ price }}
        </p>

        <p class="mt-3 text-sm text-gray-500">
          {{ product.stockStatus }}
        </p>

        <div class="prose mt-8 max-w-none">
          <SafeHtml :html="product.shortDescription || ''" />
        </div>

        <AddToCart
          :product-id="product.databaseId"
          :disabled="product.stockStatus === 'OUT_OF_STOCK'"
          class="mt-8"
        />
      </section>
    </div>

    <section class="mt-16">
      <h2 class="mb-6 text-2xl font-bold">Product Description</h2>
      <SafeHtml :html="product.description || ''" />
    </section>
  </main>
</template>

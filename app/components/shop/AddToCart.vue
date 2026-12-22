<script setup lang="ts">
const props = defineProps<{
  productId: number;
  disabled?: boolean;
}>();

const { mutate } = useOp();

const quantity = ref(1);
const loading = ref(false);
const error = ref("");
const success = ref(false);

async function addToCart() {
  loading.value = true;
  error.value = "";
  success.value = false;

  try {
    await mutate("cart.add", {
      productId: props.productId,
      quantity: quantity.value,
    });

    success.value = true;
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : "Unable to add product to cart.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-center gap-3">
      <label for="quantity" class="text-sm font-medium"> Quantity </label>

      <input
        id="quantity"
        v-model.number="quantity"
        type="number"
        min="1"
        max="20"
        class="w-20 rounded-lg border px-3 py-2"
      />
    </div>

    <button
      type="button"
      :disabled="loading || disabled || quantity < 1 || quantity > 20"
      class="w-full rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
      @click="addToCart"
    >
      {{ loading ? "Adding..." : "Add to cart" }}
    </button>

    <p v-if="success" class="text-sm text-green-600">Product added to cart!</p>

    <p v-if="error" class="text-sm text-red-600">
      {{ error }}
    </p>
  </div>
</template>

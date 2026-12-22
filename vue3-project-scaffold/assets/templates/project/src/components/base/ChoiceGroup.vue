<script setup lang="ts" generic="T extends string">
defineProps<{
  label: string
  name: string
  options: ReadonlyArray<{ value: T; label: string }>
}>()

const selected = defineModel<T>({ required: true })
</script>

<template>
  <fieldset class="choices">
    <legend>{{ label }}</legend>
    <label v-for="item in options" :key="item.value">
      <input v-model="selected" type="radio" :name="name" :value="item.value" />
      <slot :option="item">{{ item.label }}</slot>
    </label>
  </fieldset>
</template>

<style scoped lang="scss" src="@/assets/style/components/base/choice-group.scss"></style>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'
import ChoiceGroup from '@/components/base/ChoiceGroup.vue'

const { t } = useI18n()
const columns = ref(3)
const options = [2, 3, 4].map((value) => ({ value: String(value), label: String(value) }))
</script>

<template>
  <main class="home">
    <section>
      <h1>{{ t('home') }}</h1>
      <ChoiceGroup
        :model-value="String(columns)"
        name="columns"
        :label="t('columns')"
        :options="options"
        @update:model-value="columns = Number($event)"
      />
    </section>
    <div class="grid" :data-columns="columns" aria-hidden="true">
      <span v-for="i in 12" :key="i"></span>
    </div>
  </main>
</template>

<style scoped lang="scss" src="@/assets/style/views/home/home.scss"></style>

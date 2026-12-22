<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { settings } from '../settings'
import { roles, resets } from '../routes'

const { t, locale } = useI18n({ useScope: 'global' })
const emit = defineEmits<{ refresh: [] }>()
const router = useRouter()
const pages = computed(() => router.getRoutes().filter((r) => !r.redirect && !r.path.includes(':')))
const open = ref(false)
const dark = ref(false)
const draft = ref({ ...settings })
function apply() {
  Object.assign(settings, draft.value)
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  emit('refresh')
}
function reset() {
  resets.forEach((reset) => reset())
  draft.value = { role: roles[0] ?? '', scenario: 'success', delay: 0 }
  apply()
}
</script>

<template>
  <aside class="review" @keydown.esc="open = false">
    <button type="button" :aria-expanded="open" @click="open = !open">
      {{ t('review.title') }}
    </button>
    <form v-if="open" @submit.prevent="apply">
      <label v-if="roles.length"
        >{{ t('review.role') }}
        <select v-model="draft.role" @change="apply">
          <option v-for="role in roles" :key="role" :value="role">{{ role }}</option>
        </select>
      </label>
      <label
        >{{ t('review.state') }}
        <select v-model="draft.scenario" @change="apply">
          <option
            v-for="value in ['success', 'empty', 'error', 'slow']"
            :key="value"
            :value="value"
          >
            {{ t(`review.${value}`) }}
          </option>
        </select>
      </label>
      <label
        >{{ t('review.delay') }} {{ draft.delay }} ms
        <input
          v-model.number="draft.delay"
          type="range"
          min="0"
          max="2500"
          step="100"
          @change="apply"
        />
      </label>
      <label
        >{{ t('review.language') }}
        <select v-model="locale">
          <option value="zh-CN">简体中文</option>
          <option value="en">English</option>
        </select>
      </label>
      <label>{{ t('review.dark') }}<input v-model="dark" type="checkbox" @change="apply" /></label>
      <nav>
        <RouterLink v-for="page in pages" :key="page.path" :to="page.path" @click="open = false">{{
          page.path
        }}</RouterLink>
      </nav>
      <button type="button" @click="reset">{{ t('review.reset') }}</button>
    </form>
  </aside>
</template>

<style scoped lang="scss" src="@/assets/style/review/panel.scss"></style>

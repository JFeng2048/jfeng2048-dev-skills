<script setup lang="ts">
import { ref } from 'vue'
import App from '../../src/App.vue'
import ReviewPanel from './ReviewPanel.vue'
import './pages'

const revision = ref(0)
</script>

<template>
  <App :key="revision" />
  <ReviewPanel @refresh="revision++" />
</template>

<script setup lang="ts">
import Alert from "ant-design-vue/es/alert";
import Button from "ant-design-vue/es/button";
import Empty from "ant-design-vue/es/empty";
import Skeleton from "ant-design-vue/es/skeleton";
import Spin from "ant-design-vue/es/spin";

defineProps<{
  loading: boolean;
  hasData: boolean;
  errorText?: string;
  emptyText: string;
  retryText: string;
  loadingText: string;
}>();
const emit = defineEmits<{ retry: [] }>();
</script>

<template>
  <div :aria-busy="loading">
    <Skeleton
      v-if="loading && !hasData"
      active
      role="status"
      :aria-label="loadingText"
    />
    <template v-else>
      <Alert
        v-if="errorText && !loading"
        type="error"
        show-icon
        :message="errorText"
        role="alert"
      >
        <template #action>
          <Button size="small" @click="emit('retry')">{{ retryText }}</Button>
        </template>
      </Alert>
      <Spin v-if="hasData" :spinning="loading" :tip="loadingText">
        <slot />
      </Spin>
      <Empty v-else-if="!errorText" :description="emptyText" />
    </template>
  </div>
</template>

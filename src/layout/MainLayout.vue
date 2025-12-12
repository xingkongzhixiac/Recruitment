<template>
  <div class="app-container">
    <AppHeader />
    <main class="page-content">
      <router-view v-slot="{ Component }">
        <keep-alive :max="5">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'

// keep-alive 最大缓存数
const MAX_KEPT_ALIVE_VIEWS = 5
</script>

<style>
/* 引入全局亮色样式 */
@import '@/assets/styles/global.css';

.app-container {
  height: 100vh;
  overflow: hidden;          /* 禁止外层滚动 */
  display: flex;
  flex-direction: column;    /* 垂直排列 */
  background-color: #f0f2f5; /* 确保背景一致 */
}

.page-content {
  flex: 1;                   /* 占据剩余高度 */
  display: flex;
  padding: 16px;             /* 全局内边距 */
  gap: 16px;                 /* 子页面间距 */
  min-height: 0;             /* 防止 Flex 子项溢出 */
  position: relative;
}

.page-content > :first-child {
  flex: 1;
  width: 100%;
  height: 100%;
}
</style>
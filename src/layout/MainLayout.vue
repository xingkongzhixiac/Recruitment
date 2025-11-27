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
/* 全局大屏视觉规范 */
@import '@/assets/styles/global.css';

.app-container {
  height: 100vh;
  overflow: hidden;          /* 禁止滚动条 */
  display: flex;             /* 改为 flex */
  flex-direction: column;    /* 顶部 + 内容垂直排列 */
  background-color: #1A1A1A; /* 深灰背景 */
}

.page-content {
  flex: 1 1 0%;              /* 吞噬剩余高度 */
  display: flex;             /* 子页面可用 flex 布局 */
  padding: 16px;             /* 全局内边距 */
  gap: 16px;                 /* 子页面间距 */
  min-height: 0;
}

.page-content > :first-child {
  flex: 1;      /* 自动吸附剩余空间 */
  width: 100%;  /* 强制宽度撑开 */
  height: 100%; /* 强制高度撑开 */
}
</style>
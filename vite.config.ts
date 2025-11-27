import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    port: 3000, // 前端运行端口
    proxy: {
      '/api': {
        target: 'http://localhost:8080', // 修正1: Spring Boot 默认端口是 8080
        changeOrigin: true,
        // 修正2: 删除 rewrite 属性
        // 因为后端 Controller 明确定义了 @RequestMapping("/api/v1/...")
        // 所以我们需要把 /api 前缀完整地传给后端，不能去掉
      },
    }
  }
})
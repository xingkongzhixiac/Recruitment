<template>
  <div class="intelligence-container">
    <!-- 左侧：薪资分布 (箱线图) -->
    <aside class="panel left-panel">
      <div class="panel-header">行业薪资分布 (箱线图-点击筛选)</div>
      <div class="chart-info">Min / Q1 / Median / Q3 / Max</div>
      <div class="chart-container" ref="salaryEl"></div>
    </aside>

    <!-- 中间：AI 助手 -->
    <section class="panel chat-panel">
      <div class="panel-header">AI 招聘助手</div>
      <div class="chat-body" ref="chatBodyEl">
        <div v-for="msg in store.chatMessages" :key="msg.id" :class="['message-row', msg.role]">
          <div class="avatar">{{ msg.role === 'bot' ? 'AI' : 'Me' }}</div>
          <div class="bubble">
            <span v-if="msg.loading" class="typing-dot">...</span>
            <span v-else>{{ msg.content }}</span>
          </div>
        </div>
      </div>
      <div class="chat-input-area">
        <input v-model="inputText" @keyup.enter="handleSend" placeholder="输入问题..." :disabled="isSending"/>
        <button @click="handleSend" :disabled="isSending || !inputText.trim()">发送</button>
      </div>
    </section>

    <!-- 右侧：市场细分 (旭日图) -->
    <aside class="panel right-panel">
      <div class="panel-header">
        {{ store.filters.industry ? `${store.filters.industry} 技能生态` : '全行业技能生态' }}
      </div>
      <div class="chart-container" ref="sunburstEl"></div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import * as echarts from 'echarts'
import { useIntelligenceStore } from '@/stores/intelligence'
import { useFilterStore } from '@/stores/filterStore'
import type { SalaryDistributionItem, SunburstNode } from '@/types/intelligence'

const store = useIntelligenceStore()
const filterStore = useFilterStore()

// DOM Refs
const salaryEl = ref<HTMLElement>()
const sunburstEl = ref<HTMLElement>()
const chatBodyEl = ref<HTMLElement>()

// State
const inputText = ref('')
const isSending = ref(false)

// ECharts Instances
let salaryInst: echarts.ECharts | null = null
let sunburstInst: echarts.ECharts | null = null
let resizeObserver: ResizeObserver | null = null

/* ---------- 1. 图表配置函数 ---------- */

const getSalaryOption = (data: SalaryDistributionItem[]): echarts.EChartsOption => {
  return {
    tooltip: {
      trigger: 'item',
      axisPointer: { type: 'shadow' },
      formatter: (param: any) => {
        const d = param.data as number[]; 
        if (!d || d.length < 6) return '';
        return `${param.name}<br/>Max: ${d[5]}k<br/>Q3: ${d[4]}k<br/>Median: ${d[3]}k<br/>Q1: ${d[2]}k<br/>Min: ${d[1]}k`;
      }
    },
    grid: { top: '15%', bottom: '10%', left: '15%', right: '10%' },
    xAxis: {
      type: 'category',
      data: data.map(i => i.industry),
      axisLabel: { color: '#ccc' },
      axisLine: { lineStyle: { color: '#444' } },
      boundaryGap: true
    },
    yAxis: {
      type: 'value', name: '薪资 (k)',
      splitLine: { lineStyle: { type: 'dashed', color: '#333' } },
      axisLabel: { color: '#ccc' }
    },
    series: [{
      name: '薪资分布', type: 'boxplot',
      data: data.map(i => i.values),
      itemStyle: { color: '#188df0', borderColor: '#409EFF' },
      emphasis: { itemStyle: { borderColor: '#fff', shadowBlur: 10 } }
    }]
  }
}

const getSunburstOption = (data: SunburstNode[]): echarts.EChartsOption => {
  return {
    tooltip: { trigger: 'item', formatter: '{b}: {c} (岗位数)' },
    color: ['#37A2DA', '#32C5E9', '#67E0E3', '#9FE6B8', '#FFDB5C', '#FF9F7F', '#FB7293', '#E062AE'],
    series: {
      type: 'sunburst',
      data: data,
      radius: ['10%', '90%'],
      itemStyle: { borderRadius: 4, borderWidth: 1, borderColor: '#121212' },
      labelLayout: { hideOverlap: true },
      levels: [
        { r0: '0%', r: '10%', itemStyle: { opacity: 0 }, label: { show: false } },
        { r0: '10%', r: '50%', label: { rotate: 'tangential', fontWeight: 'bold', color: '#fff', fontSize: 12, minAngle: 15 }, itemStyle: { borderWidth: 2 } },
        { r0: '50%', r: '90%', label: { rotate: 'radial', align: 'left', padding: 3, color: '#ddd', fontSize: 10, minAngle: 10 } }
      ]
    }
  } as echarts.EChartsOption
}

/* ---------- 2. 初始化与交互 ---------- */

// 【修复】改为手动构建监听对象，解决 TS 报错
watch(
  () => ({
    city: filterStore.currentCity,
    industry: filterStore.selectedIndustries,
    salary: filterStore.salaryRange,
    exp: filterStore.workYear
  }),
  (newParams) => {
    const industry = newParams.industry[0]
    store.filters.industry = industry || null
    store.loadData() // 重新加载所有数据
    store.updateSunburstData()

    if (industry) {
      store.sendMessage(`已切换到 ${industry} 行业，请为我分析该领域的最新招聘趋势。`)
    }
  },
  { deep: true }
)

onMounted(async () => {
  await nextTick()
  store.loadData()

  salaryInst = echarts.init(salaryEl.value!, 'dark')
  sunburstInst = echarts.init(sunburstEl.value!, 'dark')

  updateCharts()

  salaryInst.on('click', (params: any) => {
    const industry = params.name 
    if (store.filters.industry === industry) {
      store.filters.industry = null
      salaryInst?.dispatchAction({ type: 'downplay' })
    } else {
      store.filters.industry = industry
      store.sendMessage(`帮我分析一下 ${industry} 行业的薪资结构。`)
    }
    store.updateSunburstData()
  })
  
  sunburstInst.on('click', (params: any) => {
    if (params.treePathInfo && params.treePathInfo.length > 1) {
      store.sendMessage(`我想了解 "${params.name}" 这个方向的情况，岗位量约 ${params.value}。`)
    }
  })

  resizeObserver = new ResizeObserver(() => { salaryInst?.resize(); sunburstInst?.resize() })
  const container = document.querySelector('.intelligence-container')
  if (container) resizeObserver.observe(container)
})

const updateCharts = () => {
  if (store.salaryDistribution && store.salaryDistribution.length) {
    salaryInst?.setOption(getSalaryOption(store.salaryDistribution))
  }
  if (store.marketHierarchy && store.marketHierarchy.length) {
    sunburstInst?.setOption(getSunburstOption(store.marketHierarchy))
  }
}

watch(() => store.marketHierarchy, (newVal) => { if (newVal) sunburstInst?.setOption(getSunburstOption(newVal)) })
watch(() => store.salaryDistribution, (newVal) => { if (newVal) salaryInst?.setOption(getSalaryOption(newVal)) })

onBeforeUnmount(() => {
  salaryInst?.dispose()
  sunburstInst?.dispose()
  resizeObserver?.disconnect()
})

const scrollToBottom = async () => {
  await nextTick()
  if (chatBodyEl.value) chatBodyEl.value.scrollTop = chatBodyEl.value.scrollHeight
}
watch(() => store.chatMessages.length, scrollToBottom)

const handleSend = async () => {
  if (!inputText.value.trim()) return
  isSending.value = true
  const tempText = inputText.value
  inputText.value = ''
  await store.sendMessage(tempText)
  isSending.value = false
}
</script>

<style scoped lang="scss">
.intelligence-container {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: 30% 1fr 30%;
  gap: 16px;
}

.panel {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
}

.panel-header {
  height: 44px;
  line-height: 44px;
  padding: 0 16px;
  background: #252526;
  border-bottom: 1px solid #333;
  font-weight: 600;
  color: #eee;
  font-size: 15px;
}

.chart-info {
  font-size: 10px;
  color: #666;
  text-align: center;
  padding: 4px 0;
  background: #1a1a1a;
}

.chart-container {
  flex: 1;
  width: 100%;
  min-height: 0;
}

.chat-panel {
  .chat-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    background: #121212;
    &::-webkit-scrollbar { width: 6px; }
    &::-webkit-scrollbar-thumb { background: #444; border-radius: 3px; }
  }

  .chat-input-area {
    height: 60px;
    background: #252526;
    border-top: 1px solid #333;
    display: flex;
    align-items: center;
    padding: 0 16px;
    gap: 10px;

    input {
      flex: 1;
      height: 36px;
      background: #1e1e1e;
      border: 1px solid #444;
      border-radius: 4px;
      color: #fff;
      padding: 0 12px;
      outline: none;
      transition: border-color 0.2s;
      &:focus { border-color: #409EFF; }
    }

    button {
      height: 36px;
      padding: 0 20px;
      background: #409EFF;
      color: white;
      border-radius: 4px;
      font-size: 14px;
      &:disabled { background: #555; cursor: not-allowed; }
    }
  }
}

.message-row {
  display: flex;
  margin-bottom: 16px;
  gap: 12px;

  .avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    flex-shrink: 0;
  }

  .bubble {
    padding: 10px 14px;
    border-radius: 8px;
    max-width: 80%;
    line-height: 1.5;
    font-size: 14px;
    word-wrap: break-word;
  }

  &.bot {
    .avatar { background: #409EFF; color: #fff; }
    .bubble { background: #2b2b2b; color: #e0e0e0; border-top-left-radius: 0; }
  }

  &.user {
    flex-direction: row-reverse;
    .avatar { background: #67C23A; color: #fff; }
    .bubble { background: #0b5030; color: #fff; border-top-right-radius: 0; }
  }
}

.typing-dot { animation: blink 1s infinite; }
@keyframes blink { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
</style>
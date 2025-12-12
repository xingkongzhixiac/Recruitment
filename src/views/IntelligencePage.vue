<template>
  <div class="intelligence-container">
    <!-- 左侧：薪资分布 (箱线图) -->
    <aside class="panel left-panel common-card">
      <div class="panel-header">行业薪资分布 (箱线图-点击筛选)</div>
      <div class="chart-info">Min / Q1 / Median / Q3 / Max</div>
      <div class="chart-container" ref="salaryEl"></div>
    </aside>

    <!-- 中间：AI 助手 -->
    <section class="panel chat-panel common-card">
      <div class="panel-header">AI 招聘助手 (DeepSeek)</div>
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
    <aside class="panel right-panel common-card">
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

const COLOR_PALETTE = ['#5B8FF9', '#5AD8A6', '#5D7092', '#F6BD16', '#E8684A']
const TEXT_MAIN = '#333'
const TEXT_SUB = '#666'
const LINE_COLOR = '#eee'

/* ---------- 1. 图表配置函数 (White Theme) ---------- */

const getSalaryOption = (data: SalaryDistributionItem[]): echarts.EChartsOption => {
  return {
    tooltip: {
      trigger: 'item',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      textStyle: { color: TEXT_MAIN },
      extraCssText: 'box-shadow: 0 2px 10px rgba(0,0,0,0.1);',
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
      axisLabel: { color: TEXT_SUB },
      axisLine: { lineStyle: { color: LINE_COLOR } },
      boundaryGap: true
    },
    yAxis: {
      type: 'value', name: '薪资 (k)',
      nameTextStyle: { color: TEXT_SUB },
      splitLine: { lineStyle: { type: 'dashed', color: LINE_COLOR } },
      axisLabel: { color: TEXT_SUB }
    },
    series: [{
      name: '薪资分布', type: 'boxplot',
      data: data.map(i => i.values),
      itemStyle: { 
        color: '#e6f7ff', // 浅蓝填充
        borderColor: '#1890ff' // 深蓝边框
      },
      emphasis: { itemStyle: { borderColor: '#1677ff', shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.2)' } }
    }]
  }
}

const getSunburstOption = (data: SunburstNode[]): echarts.EChartsOption => {
  return {
    tooltip: { 
      trigger: 'item', 
      formatter: '{b}: {c} (岗位数)',
      backgroundColor: 'rgba(255,255,255,0.95)', 
      textStyle: { color: TEXT_MAIN }
    },
    color: COLOR_PALETTE,
    series: {
      type: 'sunburst',
      data: data,
      radius: ['10%', '90%'],
      // 边框改为白色
      itemStyle: { borderRadius: 4, borderWidth: 1, borderColor: '#fff' },
      label: { color: TEXT_MAIN }, // 标签改为深色
      labelLayout: { hideOverlap: true },
      levels: [
        { r0: '0%', r: '10%', itemStyle: { opacity: 0 }, label: { show: false } },
        { r0: '10%', r: '50%', label: { rotate: 'tangential', fontWeight: 'bold', color: '#fff', fontSize: 12, minAngle: 15 }, itemStyle: { borderWidth: 2 } },
        { r0: '50%', r: '90%', label: { rotate: 'radial', align: 'left', padding: 3, color: TEXT_SUB, fontSize: 10, minAngle: 10 } }
      ]
    }
  } as echarts.EChartsOption
}

/* ---------- 2. 初始化与交互 ---------- */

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
    store.loadData() 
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

  // 确保不使用 'dark'
  salaryInst = echarts.init(salaryEl.value!)
  sunburstInst = echarts.init(sunburstEl.value!)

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
      store.sendMessage(`我想了解 "${params.name}" 这个方向的情况。`)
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

/* 强制白色背景，覆盖任何 dark 样式 */
.panel {
  background: #ffffff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  height: 44px;
  line-height: 44px;
  padding: 0 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  font-weight: 600;
  color: #303133;
  font-size: 15px;
  border-left: 4px solid #1677ff;
}

.chart-info {
  font-size: 10px;
  color: #666;
  text-align: center;
  padding: 4px 0;
  background: #fafafa;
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
    background: #f5f7fa; /* 聊天背景浅灰 */
    &::-webkit-scrollbar { width: 6px; }
    &::-webkit-scrollbar-thumb { background: #dcdfe6; border-radius: 3px; }
  }

  .chat-input-area {
    height: 60px;
    background: #fff;
    border-top: 1px solid #eee;
    display: flex;
    align-items: center;
    padding: 0 16px;
    gap: 10px;

    input {
      flex: 1;
      height: 36px;
      background: #f5f7fa;
      border: 1px solid #dcdfe6;
      border-radius: 4px;
      color: #333;
      padding: 0 12px;
      outline: none;
      transition: border-color 0.2s;
      &:focus { border-color: #1677ff; background: #fff; }
    }

    button {
      height: 36px;
      padding: 0 20px;
      background: #1677ff;
      color: white;
      border-radius: 4px;
      font-size: 14px;
      &:disabled { background: #a0cfff; cursor: not-allowed; }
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
    border-radius: 4px;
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
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }

  &.bot {
    .avatar { background: #1677ff; color: #fff; }
    .bubble { background: #ffffff; color: #333; border: 1px solid #e4e7ed; border-top-left-radius: 0; }
  }

  &.user {
    flex-direction: row-reverse;
    .avatar { background: #52c41a; color: #fff; }
    .bubble { background: #95de64; color: #303133; border-top-right-radius: 0; }
  }
}

.typing-dot { animation: blink 1s infinite; }
@keyframes blink { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
</style>
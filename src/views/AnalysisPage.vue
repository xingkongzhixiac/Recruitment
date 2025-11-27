<template>
  <div class="analysis-container">
    <!-- 模块1: 薪资热力图 -->
    <div class="chart-card">
      <div class="chart-header">
        <div class="chart-title">行业-工龄薪资热力图 (点击联动)</div>
      </div>
      <div class="chart-body" ref="matrixEl"></div>
    </div>

    <!-- 模块2: 规模薪资气泡图 -->
    <div class="chart-card">
      <div class="chart-header">
        <div class="chart-title">公司规模与平均薪资</div>
        <select v-model="scatterMetric" @change="updateScatter" class="control-select">
          <option value="count">大小映射: 职位量</option>
          <option value="salary">大小映射: 薪资</option>
        </select>
      </div>
      <div class="chart-body" ref="scatterEl"></div>
    </div>

    <!-- 模块3: 技能词云 -->
    <div class="chart-card">
      <div class="chart-header">
        <div class="chart-title">热门技能词云 (点击筛选)</div>
      </div>
      <div class="chart-body" ref="wordEl"></div>
    </div>

    <!-- 模块4: 技能关系图 -->
    <div class="chart-card">
      <div class="chart-header">
        <div class="chart-title">技术栈关联网络</div>
      </div>
      <div class="chart-body" ref="networkEl"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import 'echarts-wordcloud'
import { useAnalysisStore } from '@/stores/analysis'
import { useFilterStore } from '@/stores/filterStore'
import type { MatrixItem, ScatterItem, WordItem, NetworkData } from '@/types/analysis'

const store = useAnalysisStore()
const filterStore = useFilterStore()

// DOM Refs
const matrixEl = ref<HTMLElement>()
const scatterEl = ref<HTMLElement>()
const wordEl = ref<HTMLElement>()
const networkEl = ref<HTMLElement>()

// 交互状态
const scatterMetric = ref<'count' | 'salary'>('count')

// ECharts Instances
let charts: Map<string, echarts.ECharts> = new Map()
let resizeObserver: ResizeObserver | null = null

/* ---------- 排序字典 ---------- */
const WORK_YEAR_ORDER = ['在校/应届', '1年以下', '1-3年', '3-5年', '5-10年', '10年以上', '不限']
const COMPANY_SIZE_ORDER = ['少于15人', '15-50人', '50-150人', '150-500人', '500-2000人', '2000人以上']

const sort = (a: string, b: string, orderList: string[]) => {
  let indexA = orderList.indexOf(a)
  let indexB = orderList.indexOf(b)
  if (indexA === -1) indexA = 999
  if (indexB === -1) indexB = 999
  return indexA - indexB
}

/* ---------- 配置生成函数 ---------- */

// 1. 热力图配置
const getMatrixOption = (data: MatrixItem[]): echarts.EChartsOption => {
  let xData = [...new Set(data.map(i => i.workYear))].sort((a, b) => sort(a, b, WORK_YEAR_ORDER))
  const yData = [...new Set(data.map(i => i.industry))]

  return {
    tooltip: { 
      position: 'top',
      formatter: (params: any) => {
        return `<b>${params.data[1]}</b><br/>工龄: ${params.data[0]}<br/>平均薪资: ${params.data[2]}k`
      }
    },
    grid: { top: '10%', bottom: '15%', left: '10px', right: '5%', containLabel: true },
    xAxis: { type: 'category', data: xData, splitArea: { show: true }, axisLabel: { interval: 0, rotate: 0 } },
    yAxis: { 
      type: 'category', 
      data: yData, 
      splitArea: { show: true },
      axisLabel: {
        interval: 0,
        formatter: (val: string) => {
          const displayVal = val.length > 5 ? val.substring(0, 5) + '...' : val
          return val === store.filters.selectedIndustry ? `{active|${displayVal}}` : `{normal|${displayVal}}`
        },
        rich: { active: { color: '#409EFF', fontWeight: 'bold' }, normal: { color: '#ccc' } }
      }
    },
    visualMap: {
      min: 10, max: 50, calculable: true, orient: 'horizontal', left: 'center', bottom: '0%',
      itemWidth: 15, itemHeight: 120, textStyle: { color: '#fff' },
      inRange: { color: ['#F0F9FF', '#BAE6FD', '#0EA5E9', '#0369A1'] }
    },
    series: [{
      type: 'heatmap',
      data: data.map(item => [item.workYear, item.industry, item.avgSalary]),
      label: { show: true, color: '#333' },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } }
    }]
  }
}

// 2. 散点图配置
const getScatterOption = (data: ScatterItem[]): echarts.EChartsOption => {
  const sortedData = [...data].sort((a, b) => sort(a.companySize, b.companySize, COMPANY_SIZE_ORDER))
  
  return {
    tooltip: { 
      trigger: 'item',
      formatter: (params: any) => `${params.data[0]}<br/>薪资: ${params.data[1]}k<br/>职位数: ${params.data[2]}`
    },
    grid: { top: '15%', bottom: '10%', left: '5%', right: '10%', containLabel: true },
    xAxis: { 
      type: 'category', 
      data: COMPANY_SIZE_ORDER, 
      name: '规模',
      axisLabel: { interval: 0 },
      axisTick: { alignWithLabel: true }
    },
    yAxis: { type: 'value', name: '薪资(k)', splitLine: { lineStyle: { type: 'dashed', color: '#333' } } },
    series: [{
      type: 'scatter',
      symbolSize: (val) => {
        if (scatterMetric.value === 'count') {
          return Math.min(Math.max(val[2] / 2, 10), 60)
        } else {
          return Math.min(Math.max(val[1], 10), 60)
        }
      },
      data: sortedData.map(i => [i.companySize, i.avgSalary, i.count]),
      itemStyle: {
        color: scatterMetric.value === 'count'
          ? new echarts.graphic.RadialGradient(0.4, 0.3, 1, [{ offset: 0, color: 'rgb(129, 227, 238)' }, { offset: 1, color: 'rgb(25, 183, 207)' }])
          : new echarts.graphic.RadialGradient(0.4, 0.3, 1, [{ offset: 0, color: '#ff9a9e' }, { offset: 1, color: '#fe8c00' }])
      }
    }]
  }
}

// 3. 词云配置
const getWordOption = (data: WordItem[]): echarts.EChartsOption => {
  return {
    tooltip: { show: true },
    series: [{
      type: 'wordCloud',
      shape: 'circle',
      left: 'center', top: 'center', width: '95%', height: '95%',
      sizeRange: [12, 50], rotationRange: [-45, 90], gridSize: 8,
      textStyle: {
        fontFamily: 'sans-serif', fontWeight: 'bold',
        color: () => `hsl(${Math.random() * 360}, 60%, 60%)`
      },
      emphasis: { textStyle: { shadowBlur: 10, shadowColor: '#333' } },
      data: data
    }]
  } as any
}

// 4. 关系图配置
const getNetworkOption = (data: NetworkData): echarts.EChartsOption => {
  return {
    tooltip: {},
    legend: [{ data: data.categories.map(a => a.name), textStyle: { color: '#ccc' }, top: 0 }],
    series: [{
      type: 'graph',
      layout: 'force',
      data: data.nodes,
      links: data.links,
      categories: data.categories,
      roam: true,
      label: { show: true, position: 'right', color: '#fff' },
      force: {
        repulsion: 200, 
        gravity: 0.1,
        edgeLength: [50, 150],
        preventOverlap: true, 
        layoutAnimation: true
      } as any, 
      lineStyle: { color: 'source', curveness: 0.3 }
    }]
  }
}

/* ---------- 渲染与交互 ---------- */

const initCharts = () => {
  charts.set('matrix', echarts.init(matrixEl.value!, 'dark'))
  charts.set('scatter', echarts.init(scatterEl.value!, 'dark'))
  charts.set('word', echarts.init(wordEl.value!, 'dark'))
  charts.set('network', echarts.init(networkEl.value!, 'dark'))

  charts.get('matrix')?.on('click', (params: any) => {
    store.setHighlight('industry', params.data[1])
  })

  charts.get('word')?.on('click', (params: any) => {
    filterStore.setSearchQuery(params.name)
  })

  updateCharts()
}

const updateCharts = () => {
  charts.get('matrix')?.setOption(getMatrixOption(store.matrixData))
  charts.get('scatter')?.setOption(getScatterOption(store.scatterData))
  charts.get('word')?.setOption(getWordOption(store.wordData))
  charts.get('network')?.setOption(getNetworkOption(store.networkData))
}

const updateScatter = () => {
  charts.get('scatter')?.setOption(getScatterOption(store.scatterData))
}

const handleResize = () => { charts.forEach(chart => chart.resize()) }

/* ---------- 监听器修复 ---------- */

// 【修复点】加入了 search: filterStore.searchQuery，确保词云点击生效
watch(
  () => ({
    city: filterStore.currentCity,
    industry: filterStore.selectedIndustries,
    salary: filterStore.salaryRange,
    exp: filterStore.workYear,
    search: filterStore.searchQuery // <--- 关键修复：监听搜索词
  }),
  () => {
    store.filters.selectedIndustry = filterStore.selectedIndustries[0] || null
    store.loadData()
  },
  { deep: true }
)

onMounted(async () => {
  await nextTick()
  store.loadData()
  initCharts()
  resizeObserver = new ResizeObserver(() => handleResize())
  const container = document.querySelector('.analysis-container')
  if (container) resizeObserver.observe(container)
})

onBeforeUnmount(() => {
  charts.forEach(chart => chart.dispose())
  resizeObserver?.disconnect()
})

watch(() => store.filters, updateCharts, { deep: true })
watch([() => store.matrixData, () => store.scatterData], updateCharts, { deep: true })
</script>

<style scoped lang="scss">
.analysis-container {
  width: 100%;
  height: 100%; 
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 16px;
}

.chart-card {
  background: #1e1e1e;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #333;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  width: 100%;
  height: 100%;
}

.chart-header {
  flex: 0 0 40px;
  background: #252526;
  border-bottom: 1px solid #2c2c2c;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-right: 12px;
}

.chart-title {
  line-height: 40px;
  padding-left: 16px;
  color: #eee;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.control-select {
  background: #1e1e1e;
  color: #ccc;
  border: 1px solid #444;
  border-radius: 4px;
  font-size: 12px;
  padding: 4px 8px;
  outline: none;
  cursor: pointer;
  transition: border-color 0.2s;
  
  &:hover { border-color: #409EFF; }
  &:focus { border-color: #409EFF; }
}

.chart-body {
  flex: 1;
  width: 100%;
  min-height: 0;
  min-width: 0;
  position: relative;
}
</style>
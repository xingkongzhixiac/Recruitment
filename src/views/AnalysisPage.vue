<template>
  <div class="analysis-container">
    <!-- 模块1: 薪资热力图 -->
    <div class="chart-card common-card">
      <div class="chart-header">
        <div class="chart-title">行业-工龄薪资热力图 (点击联动)</div>
      </div>
      <div class="chart-body" ref="matrixEl"></div>
    </div>

    <!-- 模块2: 规模薪资气泡图 -->
    <div class="chart-card common-card">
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
    <div class="chart-card common-card">
      <div class="chart-header">
        <div class="chart-title">热门技能词云 (点击筛选)</div>
      </div>
      <div class="chart-body" ref="wordEl"></div>
    </div>

    <!-- 模块4: 技能关系图 -->
    <div class="chart-card common-card">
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

// State
const scatterMetric = ref<'count' | 'salary'>('count')
let charts: Map<string, echarts.ECharts> = new Map()
let resizeObserver: ResizeObserver | null = null

// Constants
const WORK_YEAR_ORDER = ['在校/应届', '1年以下', '1-3年', '3-5年', '5-10年', '10年以上', '不限']
const COMPANY_SIZE_ORDER = ['少于15人', '15-50人', '50-150人', '150-500人', '500-2000人', '2000人以上']
// 亮色系色盘 (AntV 风格)
const COLOR_PALETTE = ['#5B8FF9', '#5AD8A6', '#5D7092', '#F6BD16', '#E8684A', '#6DC8EC']
const TEXT_MAIN = '#333'
const TEXT_SUB = '#666'
const LINE_COLOR = '#eee'

const sort = (a: string, b: string, orderList: string[]) => {
  let indexA = orderList.indexOf(a)
  let indexB = orderList.indexOf(b)
  if (indexA === -1) indexA = 999
  if (indexB === -1) indexB = 999
  return indexA - indexB
}

/* ---------- 配置生成函数 (White Theme) ---------- */

// 1. 热力图
const getMatrixOption = (data: MatrixItem[]): echarts.EChartsOption => {
  let xData = [...new Set(data.map(i => i.workYear))].sort((a, b) => sort(a, b, WORK_YEAR_ORDER))
  const yData = [...new Set(data.map(i => i.industry))]

  return {
    tooltip: { 
      position: 'top',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      textStyle: { color: TEXT_MAIN },
      extraCssText: 'box-shadow: 0 2px 10px rgba(0,0,0,0.1);',
      formatter: (params: any) => `<b>${params.data[1]}</b><br/>工龄: ${params.data[0]}<br/>平均薪资: ${params.data[2]}k`
    },
    grid: { top: '10%', bottom: '15%', left: '10px', right: '5%', containLabel: true },
    xAxis: { 
      type: 'category', data: xData, 
      splitArea: { show: true, areaStyle: { color: ['#fff', '#f9f9f9'] } }, 
      axisLabel: { color: TEXT_SUB }, 
      axisLine: { lineStyle: { color: LINE_COLOR } },
      axisTick: { show: false }
    },
    yAxis: { 
      type: 'category', data: yData, 
      splitArea: { show: true, areaStyle: { color: ['#fff', '#f9f9f9'] } },
      axisLabel: {
        color: TEXT_SUB,
        formatter: (val: string) => {
          const displayVal = val.length > 5 ? val.substring(0, 5) + '...' : val
          return val === store.filters.selectedIndustry ? `{active|${displayVal}}` : `{normal|${displayVal}}`
        },
        rich: { active: { color: '#1677ff', fontWeight: 'bold' }, normal: { color: TEXT_SUB } }
      },
      axisLine: { lineStyle: { color: LINE_COLOR } },
      axisTick: { show: false }
    },
    visualMap: {
      min: 10, max: 50, calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
      itemWidth: 15, itemHeight: 120, 
      textStyle: { color: TEXT_SUB },
      // 蓝色系渐变：浅蓝 -> 深蓝
      inRange: { color: ['#e6f7ff', '#bae7ff', '#69b1ff', '#1890ff'] } 
    },
    series: [{
      type: 'heatmap',
      data: data.map(item => [item.workYear, item.industry, item.avgSalary]),
      label: { show: true, color: TEXT_MAIN }, // 字体改深色
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.2)' } }
    }]
  }
}

// 2. 散点图
const getScatterOption = (data: ScatterItem[]): echarts.EChartsOption => {
  const sortedData = [...data].sort((a, b) => sort(a.companySize, b.companySize, COMPANY_SIZE_ORDER))
  
  return {
    tooltip: { 
      trigger: 'item',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      textStyle: { color: TEXT_MAIN },
      extraCssText: 'box-shadow: 0 2px 10px rgba(0,0,0,0.1);',
      formatter: (params: any) => `${params.data[0]}<br/>薪资: ${params.data[1]}k<br/>职位数: ${params.data[2]}`
    },
    grid: { top: '15%', bottom: '10%', left: '5%', right: '10%', containLabel: true },
    xAxis: { 
      type: 'category', data: COMPANY_SIZE_ORDER, name: '规模',
      axisLabel: { color: TEXT_SUB }, 
      axisLine: { lineStyle: { color: LINE_COLOR } },
      axisTick: { alignWithLabel: true }
    },
    yAxis: { 
      type: 'value', name: '薪资(k)', 
      nameTextStyle: { color: TEXT_SUB },
      splitLine: { lineStyle: { type: 'dashed', color: LINE_COLOR } }, // 虚线网格
      axisLabel: { color: TEXT_SUB }
    },
    series: [{
      type: 'scatter',
      symbolSize: (val) => {
        return scatterMetric.value === 'count' 
          ? Math.min(Math.max(val[2] / 2, 10), 60)
          : Math.min(Math.max(val[1], 10), 60)
      },
      data: sortedData.map(i => [i.companySize, i.avgSalary, i.count]),
      itemStyle: {
        // 使用半透明渐变，防止重叠
        color: scatterMetric.value === 'count'
          ? new echarts.graphic.RadialGradient(0.4, 0.3, 1, [{ offset: 0, color: '#69b1ff' }, { offset: 1, color: '#1677ff' }])
          : new echarts.graphic.RadialGradient(0.4, 0.3, 1, [{ offset: 0, color: '#ff9c6e' }, { offset: 1, color: '#ff4d4f' }]),
        opacity: 0.8,
        shadowBlur: 5,
        shadowColor: 'rgba(0,0,0,0.2)'
      }
    }]
  }
}

// 3. 词云
const getWordOption = (data: WordItem[]): echarts.EChartsOption => {
  return {
    tooltip: { show: true, backgroundColor: 'rgba(255, 255, 255, 0.95)', textStyle: { color: TEXT_MAIN } },
    series: [{
      type: 'wordCloud',
      shape: 'circle',
      left: 'center', top: 'center', width: '95%', height: '95%',
      sizeRange: [12, 50], rotationRange: [-45, 90], gridSize: 8,
      textStyle: {
        fontFamily: 'sans-serif', fontWeight: 'bold',
        // 随机颜色改为较深的色系，确保白底可见
        color: () => {
            const colors = ['#1890ff', '#13c2c2', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#eb2f96'];
            return colors[Math.floor(Math.random() * colors.length)];
        }
      },
      emphasis: { textStyle: { shadowBlur: 10, shadowColor: '#ccc' } },
      data: data
    }]
  } as any
}

// 4. 关系图
const getNetworkOption = (data: NetworkData): echarts.EChartsOption => {
  return {
    tooltip: { backgroundColor: 'rgba(255, 255, 255, 0.95)', textStyle: { color: TEXT_MAIN } },
    legend: { 
      data: data.categories.map(a => a.name), 
      textStyle: { color: TEXT_SUB }, 
      top: 0 
    },
    series: [{
      type: 'graph',
      layout: 'force',
      data: data.nodes.map(node => ({
        ...node,
        // 节点文字颜色
        label: { show: true, color: TEXT_MAIN }
      })),
      links: data.links,
      categories: data.categories,
      roam: true,
      label: { show: true, position: 'right', color: TEXT_MAIN },
      force: { 
        repulsion: 200, gravity: 0.1, edgeLength: [50, 150], preventOverlap: true 
      } as any,
      // 线条颜色改为灰色
      lineStyle: { color: '#bbb', curveness: 0.3, opacity: 0.7 }
    }]
  }
}

// 初始化时确保没有 'dark' 参数
const initCharts = () => {
  charts.set('matrix', echarts.init(matrixEl.value!))
  charts.set('scatter', echarts.init(scatterEl.value!))
  charts.set('word', echarts.init(wordEl.value!))
  charts.set('network', echarts.init(networkEl.value!))

  charts.get('matrix')?.on('click', (params: any) => { store.setHighlight('industry', params.data[1]) })
  charts.get('word')?.on('click', (params: any) => { filterStore.setSearchQuery(params.name) })
  updateCharts()
}

const updateCharts = () => {
  charts.get('matrix')?.setOption(getMatrixOption(store.matrixData))
  charts.get('scatter')?.setOption(getScatterOption(store.scatterData))
  charts.get('word')?.setOption(getWordOption(store.wordData))
  charts.get('network')?.setOption(getNetworkOption(store.networkData))
}

const updateScatter = () => { charts.get('scatter')?.setOption(getScatterOption(store.scatterData)) }
const handleResize = () => { charts.forEach(chart => chart.resize()) }

watch(() => ({ city: filterStore.currentCity, industry: filterStore.selectedIndustries, salary: filterStore.salaryRange, exp: filterStore.workYear, search: filterStore.searchQuery }),
  () => { store.filters.selectedIndustry = filterStore.selectedIndustries[0] || null; store.loadData() }, { deep: true })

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

/* 强制使用白色背景，清除之前的 #1e1e1e */
.chart-card {
  background: #ffffff; 
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 12px;
}

.chart-header {
  flex: 0 0 40px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding-left: 8px;
  border-left: 4px solid #1677ff;
}

.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.control-select {
  background: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 12px;
  padding: 4px 8px;
  outline: none;
  cursor: pointer;
  transition: border-color 0.2s;
  &:hover { border-color: #1677ff; }
}

.chart-body {
  flex: 1;
  width: 100%;
  min-height: 0;
  position: relative;
}
</style>
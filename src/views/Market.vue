<template>
  <div class="overview-page">
    <div class="side left">
      <!-- 模块1: 柱状图 (具备 Reconfigure 交互) -->
      <div class="card">
        <div class="card-action" @click="toggleSort" title="切换排序">
          <span class="icon">⇅</span> {{ isAscending ? '升序' : '降序' }}
        </div>
        <div class="chart-body" ref="barEl"></div>
      </div>
      
      <!-- 模块2: 饼图 -->
      <div class="card">
         <div class="chart-body" ref="pieEl"></div>
      </div>
    </div>

    <!-- 模块3: 地图 (具备 Explore 交互) -->
    <div class="center" ref="heatEl"></div>

    <div class="side right">
      <!-- 模块4: 折线图 -->
      <div class="card">
        <div class="chart-body" ref="lineEl"></div>
      </div>
      <!-- 模块5: 雷达图 (具备 Filter, Elaborate, Encode 交互) -->
      <div class="card">
        <div class="chart-body" ref="radarEl"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// 【修复点1】引入 onActivated, nextTick
import { ref, onMounted, onBeforeUnmount, watch, nextTick, onActivated } from 'vue'
import * as echarts from 'echarts'
import { useMarketStore } from '@/stores/market'
import { useFilterStore } from '@/stores/filterStore'
import type { HeatItem, BarItem, PieItem, LineItem, RadarItem } from '@/types/market'

const store = useMarketStore()
const filterStore = useFilterStore()

// --- DOM 引用 ---
const barEl = ref<HTMLDivElement>()
const pieEl = ref<HTMLDivElement>()
const heatEl = ref<HTMLDivElement>()
const lineEl = ref<HTMLDivElement>()
const radarEl = ref<HTMLDivElement>()

// --- 状态管理 ---
const isAscending = ref(false)
let mapFeatures: any[] = [] 

// --- ECharts 实例 ---
let barInst: echarts.ECharts | null = null
let pieInst: echarts.ECharts | null = null
let heatInst: echarts.ECharts | null = null
let lineInst: echarts.ECharts | null = null
let radarInst: echarts.ECharts | null = null

/* ================== 渲染函数 (保持原样) ================== */

function renderBar(list: BarItem[]) {
  if (!barInst) return
  const sortedList = [...list].sort((a, b) => isAscending.value ? a.value - b.value : b.value - a.value)

  barInst.setOption({
    title: { text: '热门技术栈 Top5', left: 5, top: 10, textStyle: { color: '#fff', fontSize: 16 } },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 60, bottom: 20, left: 10, right: 20, containLabel: true },
    xAxis: { type: 'value', splitLine: { show: false }, axisLabel: { color: '#999' } },
    yAxis: { 
      type: 'category', 
      data: sortedList.map(i => i.name), 
      axisLabel: { color: '#fff', fontSize: 13 }, 
      axisTick: { show: false }, 
      axisLine: { show: false }, 
      inverse: !isAscending.value 
    },
    series: [{
      type: 'bar', 
      data: sortedList.map(i => i.value), 
      barWidth: '50%', 
      realtimeSort: true,
      label: {
        show: true, position: 'right', color: '#fff',
        formatter: (params: any) => Math.round(params.value).toString()
      },
      itemStyle: { 
        borderRadius: [0, 4, 4, 0], 
        color: new echarts.graphic.LinearGradient(0,0,1,0, [{offset:0, color:'#3b82f6'}, {offset:1, color:'#8b5cf6'}]) 
      },
    }]
  })
}

function renderPie(list: PieItem[]) {
  if (!pieInst) return
  pieInst.setOption({
    title: { text: '企业融资阶段', left: 'center', top: 10, textStyle: { color: '#fff', fontSize: 16 } },
    tooltip: { trigger: 'item' },
    legend: { bottom: 10, left: 'center', textStyle: { color: '#999' }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie', radius: ['35%', '55%'], center: ['50%', '50%'], data: list,
      label: { show: true, color: '#ccc', formatter: '{b}' }, 
      labelLine: { show: true, length: 10, length2: 10 },
      itemStyle: { borderRadius: 5, borderColor: '#1e1e1e', borderWidth: 2 }
    }]
  })
}

function renderHeat(list: HeatItem[], centerName?: string) {
  if (!heatInst) return
  
  let centerCoord = [104.195, 35.861]; 
  let zoomLevel = 1.25;

  if (centerName && mapFeatures.length > 0) {
     const feature = mapFeatures.find((f: any) => f.properties.name === centerName);
     if (feature) {
        const c = feature.properties.centroid || feature.properties.center;
        if (c) { centerCoord = c; zoomLevel = 4; }
     }
  }

  const option: echarts.EChartsOption = {
    backgroundColor: '', 
    title: { text: '全国招聘热力分布', left: 'center', top: 20, textStyle: { color: '#fff', fontSize: 24, fontWeight: 'bold' } },
    tooltip: { trigger: 'item', formatter: (params: any) => params.seriesType === 'heatmap' ? `${params.name}<br/>热度: ${params.value[2]}` : '' },
    visualMap: {
      min: 0, max: 100, calculable: true,
      inRange: { color: ['#50a3ba', '#eac736', '#d94e5d'] },
      textStyle: { color: '#fff' },
      left: 30, bottom: 30, itemWidth: 15, itemHeight: 100
    },
    geo: [
      {
        id: 'main_map', map: 'china', roam: true, center: centerCoord, zoom: zoomLevel,
        label: { show: false }, itemStyle: { areaColor: '#323c48', borderColor: '#111' },
        emphasis: { itemStyle: { areaColor: '#2a333d' }, label: { show: false } }, zlevel: 0
      },
      {
        id: 'mini_map', map: 'china', roam: false, center: [104.195, 35.861], zoom: 1,
        right: 20, bottom: 20, height: '22%', width: '18%', label: { show: false },
        itemStyle: { areaColor: '#1e1e1e', borderColor: '#999', borderWidth: 0.5, shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' },
        emphasis: { itemStyle: { areaColor: '#409EFF' } }, zlevel: 10
      }
    ],
    series: [{ name: '热力数据', type: 'heatmap', coordinateSystem: 'geo', geoIndex: 0, data: list, pointSize: 8, blurSize: 12 }]
  }
  heatInst.setOption(option, { notMerge: false })
}

function renderLine(list: LineItem[]) {
  if (!lineInst) return
  lineInst.setOption({
    title: { text: '经验与薪资趋势', left: 10, top: 10, textStyle: { color: '#fff', fontSize: 16 } },
    tooltip: { trigger: 'axis' },
    grid: { top: 60, bottom: 30, left: 10, right: 20, containLabel: true },
    xAxis: { type: 'category', data: list.map(i => i.year), axisLabel: { color: '#999' } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#333' } }, axisLabel: { color: '#999' } },
    series: [{ type: 'line', data: list.map(i => i.value), smooth: true, itemStyle: { color: '#F7B731' } }]
  })
}

function renderRadar(list: RadarItem[]) {
  if (!radarInst) return
  const indicatorConfig = [
    { name: '算法', max: 100 }, { name: '工程', max: 100 }, { name: '沟通', max: 100 },
    { name: '管理', max: 100 }, { name: '学历', max: 100 }, { name: '年限', max: 100 }
  ]

  radarInst.setOption({
    title: { text: '能力模型对比', left: 10, top: 10, textStyle: { color: '#fff', fontSize: 16 } },
    tooltip: {
      trigger: 'item',
      formatter: (params: any) => {
        let html = `<div style="margin-bottom:4px;font-weight:bold;color:${params.color}">● ${params.name}</div>`
        params.value.forEach((val: number, index: number) => {
          const indicatorName = indicatorConfig[index]?.name || ''
          html += `<div style="font-size:12px;color:#ccc">${indicatorName}: <span style="color:#fff">${val}</span></div>`
        })
        return html
      }
    },
    legend: { data: list.map(i => i.name), bottom: 5, icon: 'roundRect', textStyle: { color: '#ccc', fontSize: 12 }, itemGap: 20 },
    radar: {
      indicator: indicatorConfig, center: ['50%', '50%'], radius: '60%', axisName: { color: '#999', fontSize: 12 },
      splitArea: { areaStyle: { color: ['rgba(30,30,30,0.5)', 'rgba(40,40,40,0.5)'], shadowColor: 'rgba(0,0,0,0.2)', shadowBlur: 10 } },
      splitLine: { lineStyle: { color: '#333' } }, axisLine: { lineStyle: { color: '#444' } }
    },
    series: [{
      type: 'radar',
      data: list.map(item => {
        const isHighEnd = item.name.includes('高薪')
        return {
          name: item.name, value: item.value, symbol: isHighEnd ? 'circle' : 'none', symbolSize: 6,
          lineStyle: { width: isHighEnd ? 3 : 2, type: isHighEnd ? 'solid' : 'dashed', color: isHighEnd ? '#F7B731' : '#409EFF' },
          areaStyle: { color: isHighEnd ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(247, 183, 49, 0.4)' }, { offset: 1, color: 'rgba(247, 183, 49, 0.1)' }]) : 'transparent' },
          itemStyle: { color: isHighEnd ? '#F7B731' : '#409EFF' }
        }
      })
    }]
  })
}

const toggleSort = () => { isAscending.value = !isAscending.value; renderBar(store.barData) }

/* ================== 生命周期 ================== */

// 【修复点2】 全局筛选监听：改为手动构建对象监听，确保 TS 类型兼容且覆盖所有条件
watch(
  () => ({
    city: filterStore.currentCity,
    industry: filterStore.selectedIndustries,
    salary: filterStore.salaryRange,
    exp: filterStore.workYear
  }),
  () => {
    store.filters.city = filterStore.currentCity
    store.loadData()
  },
  { deep: true }
)

// 【修复点3】 解决 Keep-alive 导致的白屏问题
const handleResize = () => {
  barInst?.resize(); pieInst?.resize(); heatInst?.resize(); lineInst?.resize(); radarInst?.resize();
}

onActivated(() => {
  nextTick(() => {
    handleResize()
  })
})

onMounted(async () => {
  try {
    const res = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    const chinaJson = await res.json()
    echarts.registerMap('china', chinaJson)
    mapFeatures = chinaJson.features
  } catch (e) {
    console.error('Map load failed', e)
  }

  barInst = echarts.init(barEl.value!)
  pieInst = echarts.init(pieEl.value!)
  heatInst = echarts.init(heatEl.value!)
  lineInst = echarts.init(lineEl.value!)
  radarInst = echarts.init(radarEl.value!)

  heatInst.on('click', (params: any) => {
    if (params.componentType === 'geo') {
       renderHeat(store.heatData, params.name)
    }
  })

  window.addEventListener('resize', handleResize)
  store.loadData()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  barInst?.dispose(); pieInst?.dispose(); heatInst?.dispose(); lineInst?.dispose(); radarInst?.dispose();
})

watch(() => store.barData, (newVal) => renderBar(newVal))
watch(() => store.pieData, (newVal) => renderPie(newVal))
watch(() => store.heatData, (newVal) => renderHeat(newVal))
watch(() => store.lineData, (newVal) => renderLine(newVal))
watch(() => store.radarData, (newVal) => renderRadar(newVal))

</script>

<style scoped lang="scss">
.overview-page {
  width: 100%;
  height: 100%;
  display: flex;
  gap: 16px;
  box-sizing: border-box;
}

.side {
  flex: 0 0 25%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.center {
  flex: 1;
  background: #1e1e1e;
  border-radius: 12px;
  min-width: 0;
  position: relative;
  border: 1px solid #333;
  overflow: hidden;
}

.card {
  flex: 1;
  background: #1e1e1e;
  border-radius: 12px;
  min-height: 0;
  overflow: hidden;
  border: 1px solid #333;
  display: flex;
  flex-direction: column;
  position: relative;
}

.chart-body {
  flex: 1; 
  width: 100%; 
  height: 100%;
  min-height: 0;
}

.card-action {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 100;
  color: #ccc;
  cursor: pointer;
  font-size: 12px;
  background: rgba(37, 37, 38, 0.9);
  border: 1px solid #444;
  padding: 4px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.2s;
  user-select: none;
  
  &:hover {
    color: #409EFF;
    border-color: #409EFF;
  }
}
</style>
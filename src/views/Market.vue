<template>
  <div class="overview-page">
    <div class="side left">
      <!-- 模块1: 柱状图 -->
      <div class="card common-card">
        <div class="card-header">
          <span class="card-title">{{ currentCity === '全国' ? '全国' : currentCity }} - 热门技术栈</span>
          <div class="card-action" @click="toggleSort" title="切换排序">
            <span class="icon">⇅</span> {{ isAscending ? '升序' : '降序' }}
          </div>
        </div>
        <div class="chart-body" ref="barEl"></div>
      </div>
      
      <!-- 模块2: 饼图 -->
      <div class="card common-card">
         <div class="card-header"><span class="card-title">融资阶段分布</span></div>
         <div class="chart-body" ref="pieEl"></div>
      </div>
    </div>

    <!-- 模块3: 地图 -->
    <div class="center common-card">
      <div class="chart-body" ref="heatEl"></div>
    </div>

    <div class="side right">
      <!-- 模块4: 折线图 -->
      <div class="card common-card">
        <div class="card-header"><span class="card-title">经验与薪资趋势</span></div>
        <div class="chart-body" ref="lineEl"></div>
      </div>
      <!-- 模块5: 雷达图 -->
      <div class="card common-card">
        <div class="card-header"><span class="card-title">人才能力模型</span></div>
        <div class="chart-body" ref="radarEl"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick, onActivated } from 'vue'
import * as echarts from 'echarts'
import { useMarketStore } from '@/stores/market'
import { useFilterStore } from '@/stores/filterStore'
import type { HeatItem, BarItem, PieItem, LineItem, RadarItem } from '@/types/market'

const store = useMarketStore()
const filterStore = useFilterStore()

const currentCity = computed(() => filterStore.currentCity)
const barEl = ref<HTMLDivElement>()
const pieEl = ref<HTMLDivElement>()
const heatEl = ref<HTMLDivElement>()
const lineEl = ref<HTMLDivElement>()
const radarEl = ref<HTMLDivElement>()

const isAscending = ref(false)
let mapFeatures: any[] = [] 

let barInst: echarts.ECharts | null = null
let pieInst: echarts.ECharts | null = null
let heatInst: echarts.ECharts | null = null
let lineInst: echarts.ECharts | null = null
let radarInst: echarts.ECharts | null = null

const COLOR_PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4']
const TEXT_COLOR = '#333'

// --- 工具函数：显示“暂无数据” ---
const showEmptyState = (inst: echarts.ECharts | null, text = '该地区暂无相关数据') => {
  if (!inst) return
  inst.clear() // 清除旧图表
  inst.setOption({
    title: {
      text: text,
      left: 'center',
      top: 'center',
      textStyle: { color: '#999', fontSize: 14, fontWeight: 'normal' }
    },
    // 保留空的坐标轴以维持布局（可选，视美观度而定，这里选择完全留白更干净）
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '40%',
        style: {
          text: '📊',
          fontSize: 40,
          fill: '#eee'
        }
      }
    ]
  })
}

// --- 核心：城市名称清洗函数 ---
// 将 "北京市" -> "北京", "新疆维吾尔自治区" -> "新疆"
const normalizeCityName = (name: string): string => {
  if (!name) return ''
  // 匹配常见的行政区划后缀
  return name.replace(/(?:自治区|省|市|特别行政区|壮族|回族|维吾尔|古自治区)+$/g, '')
}

/* ================== 渲染函数 (包含空状态处理) ================== */

function renderBar(list: BarItem[]) {
  if (!barInst) return
  // 1. 空数据检查
  if (!list || list.length === 0) {
    showEmptyState(barInst)
    return
  }

  const sortedList = [...list].sort((a, b) => isAscending.value ? a.value - b.value : b.value - a.value)

  barInst.setOption({
    color: COLOR_PALETTE,
    title: { show: false }, // 清除可能存在的“暂无数据”标题
    graphic: [], // 清除图形
    tooltip: { 
      trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(255,255,255,0.95)', textStyle: { color: TEXT_COLOR }
    },
    grid: { top: 20, bottom: 20, left: 10, right: 30, containLabel: true },
    xAxis: { type: 'value', splitLine: { show: true, lineStyle: { color: '#eee' } }, axisLabel: { color: '#666' } },
    yAxis: { 
      type: 'category', data: sortedList.map(i => i.name), 
      axisLabel: { color: TEXT_COLOR, fontSize: 13 }, 
      axisTick: { show: false }, axisLine: { lineStyle: { color: '#eee' } },
      inverse: !isAscending.value 
    },
    series: [{
      type: 'bar', data: sortedList.map(i => i.value), barWidth: '50%', realtimeSort: true,
      label: { show: true, position: 'right', color: '#666' },
      itemStyle: { borderRadius: [0, 4, 4, 0], color: new echarts.graphic.LinearGradient(0,0,1,0, [{offset:0, color:'#5470c6'}, {offset:1, color:'#91cc75'}]) },
    }]
  }, true) // true 表示不合并，强制重绘
}

function renderPie(list: PieItem[]) {
  if (!pieInst) return
  if (!list || list.length === 0) {
    showEmptyState(pieInst)
    return
  }
  pieInst.setOption({
    color: COLOR_PALETTE,
    title: { show: false }, graphic: [],
    tooltip: { trigger: 'item', backgroundColor: 'rgba(255,255,255,0.95)' },
    legend: { bottom: 0, left: 'center', textStyle: { color: '#666' }, itemWidth: 10, itemHeight: 10 },
    series: [{
      type: 'pie', radius: ['40%', '60%'], center: ['50%', '45%'], data: list,
      label: { show: true, color: '#666', formatter: '{b}' }, 
      labelLine: { show: true, length: 15, length2: 10 },
      itemStyle: { borderRadius: 5, borderColor: '#fff', borderWidth: 2 }
    }]
  }, true)
}

function renderHeat(list: HeatItem[], centerName?: string) {
  if (!heatInst) return
  
  let centerCoord = [104.195, 35.861]; 
  let zoomLevel = 1.25;
  let miniMapRegions: any[] = [];
  let subText = centerName ? `当前分析区域：${centerName}` : '点击地图省份，分析该省的岗位优势与薪资趋势';

  // 检查数据状态，更新提示文字
  const hasData = list && list.length > 0;
  if (centerName && !hasData) {
      subText = `⚠️ 暂无 [${centerName}] 地区的招聘数据，显示全国概览`;
  }

  // 下钻逻辑
  if (centerName && mapFeatures.length > 0) {
     const feature = mapFeatures.find((f: any) => f.properties.name === centerName); // 这里 centerName 已经是全名，用于找坐标
     if (feature) {
        const c = feature.properties.centroid || feature.properties.center;
        if (c) { 
          centerCoord = c; 
          zoomLevel = 4; 
          miniMapRegions = [{ name: centerName, itemStyle: { areaColor: '#1677ff', borderColor: '#fff' } }];
        }
     }
  }

  const option: echarts.EChartsOption = {
    title: { 
      text: '全国招聘热力分布 (联动控制台)', 
      subtext: subText,
      left: 20, top: 20, 
      textStyle: { color: TEXT_COLOR, fontSize: 18 },
      subtextStyle: { color: centerName && !hasData ? '#ff4d4f' : '#1677ff', fontWeight: 'bold' }
    },
    tooltip: { 
      trigger: 'item', 
      backgroundColor: 'rgba(255,255,255,0.95)',
      formatter: (params: any) => {
         if(params.seriesType === 'heatmap') {
             return `${params.name}<br/>招聘活跃度: <b>${params.value[2]}</b>`
         }
         return params.name;
      }
    },
    visualMap: {
      min: 0, max: 100, calculable: true,
      inRange: { color: ['#f0f9ff', '#a6d96a', '#fdae61', '#d7191c'] },
      textStyle: { color: '#666' },
      left: 20, bottom: 20, itemWidth: 15, itemHeight: 100
    },
    geo: [
      {
        id: 'main_map', map: 'china', roam: true, 
        center: centerCoord, zoom: zoomLevel,
        label: { show: false }, 
        itemStyle: { areaColor: '#f5f5f5', borderColor: '#ccc', borderWidth: 1 }, 
        emphasis: { itemStyle: { areaColor: '#e6f7ff' }, label: { show: false } }, 
        zlevel: 0
      },
      {
        id: 'mini_map', map: 'china', roam: false, 
        center: [104.195, 35.861], zoom: 0.8,
        right: 15, bottom: 15, height: '20%', width: '18%', 
        label: { show: false },
        itemStyle: { areaColor: '#ffffff', borderColor: '#999', borderWidth: 1, shadowColor: 'rgba(0,0,0,0.2)', shadowBlur: 10 },
        emphasis: { itemStyle: { areaColor: '#ffffff' }, label: { show: false } }, 
        regions: miniMapRegions,
        zlevel: 10,
        silent: false 
      }
    ],
    series: [
      { 
        name: '热力数据', type: 'heatmap', coordinateSystem: 'geo', geoIndex: 0, 
        data: list, pointSize: 8, blurSize: 15 
      }
    ]
  }
  heatInst.setOption(option, { notMerge: false })
}

function renderLine(list: LineItem[]) {
  if (!lineInst) return
  if (!list || list.length === 0) {
    showEmptyState(lineInst)
    return
  }
  lineInst.setOption({
    color: ['#fac858'],
    title: { show: false }, graphic: [],
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(255,255,255,0.95)' },
    grid: { top: 30, bottom: 20, left: 10, right: 20, containLabel: true },
    xAxis: { type: 'category', data: list.map(i => i.year), axisLabel: { color: '#666' }, axisLine: { lineStyle: { color: '#eee' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#eee' } }, axisLabel: { color: '#666' } },
    series: [{ type: 'line', data: list.map(i => i.value), smooth: true, areaStyle: { opacity: 0.2 }, itemStyle: { color: '#fac858' } }]
  }, true)
}

function renderRadar(list: RadarItem[]) {
  if (!radarInst) return
  if (!list || list.length === 0) {
    showEmptyState(radarInst)
    return
  }
  const indicatorConfig = [
    { name: '算法', max: 100 }, { name: '工程', max: 100 }, { name: '沟通', max: 100 },
    { name: '管理', max: 100 }, { name: '学历', max: 100 }, { name: '年限', max: 100 }
  ]
  radarInst.setOption({
    color: COLOR_PALETTE,
    title: { show: false }, graphic: [],
    tooltip: { trigger: 'item', backgroundColor: 'rgba(255,255,255,0.95)' },
    legend: { data: list.map(i => i.name), bottom: 0, icon: 'roundRect', textStyle: { color: '#666' } },
    radar: {
      indicator: indicatorConfig, center: ['50%', '50%'], radius: '60%', 
      axisName: { color: '#666' },
      splitArea: { areaStyle: { color: ['#fff', '#f5f7fa'] } },
      splitLine: { lineStyle: { color: '#e4e7ed' } }, 
      axisLine: { lineStyle: { color: '#e4e7ed' } }
    },
    series: [{
      type: 'radar',
      data: list.map(item => {
        const isHighEnd = item.name.includes('高薪')
        return {
          name: item.name, value: item.value, symbol: isHighEnd ? 'circle' : 'none',
          areaStyle: { opacity: 0.3 }
        }
      })
    }]
  }, true)
}

const toggleSort = () => { isAscending.value = !isAscending.value; renderBar(store.barData) }

const handleResize = () => {
  barInst?.resize(); pieInst?.resize(); heatInst?.resize(); lineInst?.resize(); radarInst?.resize();
}

watch(
  () => ({
    city: filterStore.currentCity,
    industry: filterStore.selectedIndustries,
    salary: filterStore.salaryRange,
    exp: filterStore.workYear
  }),
  (newVal, oldVal) => {
    store.filters.city = filterStore.currentCity
    store.loadData()
    
    // 视觉反馈：如果城市变了，地图视角也要变
    if (newVal.city !== oldVal?.city) {
        // 这里 newVal.city 已经是清洗后的简称（如“北京”），或者是“全国”
        // 但为了让地图聚焦，我们需要传回全称（如“北京市”），或者通过 mapFeatures 查找
        
        if (newVal.city === '全国') {
            renderHeat(store.heatData)
        } else {
            // 尝试在 GeoJSON 中反向查找全称，以便正确聚焦
            const targetFeature = mapFeatures.find((f: any) => f.properties.name.startsWith(newVal.city));
            const fullName = targetFeature ? targetFeature.properties.name : newVal.city;
            
            renderHeat(store.heatData, fullName)
        }
    }
  },
  { deep: true }
)

onActivated(() => { nextTick(() => { handleResize() }) })

onMounted(async () => {
  try {
    const res = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json')
    const chinaJson = await res.json()
    echarts.registerMap('china', chinaJson)
    mapFeatures = chinaJson.features
  } catch (e) { console.error('Map load failed', e) }

  barInst = echarts.init(barEl.value!)
  pieInst = echarts.init(pieEl.value!)
  heatInst = echarts.init(heatEl.value!)
  lineInst = echarts.init(lineEl.value!)
  radarInst = echarts.init(radarEl.value!)

  // 【修复】：点击地图，获取全称 -> 清洗为简称 -> 存入 Store
  heatInst.on('click', (params: any) => {
    if (params.componentType === 'geo' && params.name) {
       // 1. 获取点击的名称 (例如 "北京市")
       const rawName = params.name;
       // 2. 清洗为简称 (例如 "北京")，用于后端查询
       const shortName = normalizeCityName(rawName);
       
       console.log(`Map Click: ${rawName} -> ${shortName}`);

       // 3. 设置 Store (触发 Watch -> LoadData)
       filterStore.setCurrentCity(shortName);
       
       // 4. 立即渲染地图聚焦 (使用全称 rawName 才能匹配 GeoJSON 坐标)
       renderHeat(store.heatData, rawName);
    }
  })
  
  heatInst.getZr().on('click', (event: any) => {
    if (!event.target) {
       filterStore.setCurrentCity('全国');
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
// 注意：heatmap 监听需要特殊处理，以免覆盖下钻状态
watch(() => store.heatData, (newVal) => {
    // 查找当前全名以便保持聚焦
    let fullName = undefined;
    if (filterStore.currentCity !== '全国') {
        const f = mapFeatures.find((f: any) => f.properties.name.startsWith(filterStore.currentCity));
        fullName = f ? f.properties.name : filterStore.currentCity;
    }
    renderHeat(newVal, fullName);
})
watch(() => store.lineData, (newVal) => renderLine(newVal))
watch(() => store.radarData, (newVal) => renderRadar(newVal))
</script>

<style scoped lang="scss">
.overview-page {
  width: 100%;
  height: 100%;
  display: flex;
  gap: 16px;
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
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #fff;
}

.card {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  padding-left: 8px;
  border-left: 4px solid #1677ff;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.chart-body {
  flex: 1; 
  width: 100%; 
  min-height: 0;
}

.card-action {
  font-size: 12px;
  color: #606266;
  background: #f0f2f5;
  padding: 2px 8px;
  border-radius: 4px;
  cursor: pointer;
  &:hover { color: #1677ff; background: #e6f7ff; }
}
</style>
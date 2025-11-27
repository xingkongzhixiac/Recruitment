// src/stores/market.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Filters, HeatItem, BarItem, PieItem, LineItem, RadarItem } from '@/types/market'
import { marketApi } from '@/api/marketApi'
import { useFilterStore } from '@/stores/filterStore' // 引入全局 Filter

// [模拟后端数据库] - 降级备份
const MOCK_DB = {
    heat: [
        { name: '北京', value: [116.40, 39.90, 4500] },
        { name: '上海', value: [121.47, 31.23, 4200] },
        { name: '深圳', value: [114.05, 22.54, 3800] },
        { name: '广州', value: [113.26, 23.12, 3500] },
        { name: '成都', value: [104.06, 30.67, 2100] },
        { name: '杭州', value: [120.19, 30.26, 2300] }
    ] as HeatItem[],
    bar: [
        { name: 'Java', value: 1250 }, { name: 'Vue', value: 880 },
        { name: 'React', value: 790 }, { name: 'Python', value: 650 }, { name: 'Go', value: 550 }
    ] as BarItem[],
    pie: [
        { name: '不需要融资', value: 320 }, { name: 'A轮', value: 260 },
        { name: 'B轮', value: 150 }, { name: 'C轮及以上', value: 200 }, { name: '上市公司', value: 400 }
    ] as PieItem[],
    line: [
        { year: '2024-01', value: 12 }, { year: '2024-02', value: 18 },
        { year: '2024-03', value: 25 }, { year: '2024-04', value: 35 }, { year: '2024-05', value: 50 }
    ] as LineItem[],
    radar: [
        { name: 'Java架构师', value: [90, 85, 95, 80, 70, 88] },
        { name: 'AI算法工程师', value: [95, 90, 80, 95, 60, 92] }
    ] as RadarItem[]
}

export const useMarketStore = defineStore('market', () => {
    // 局部 filters 实际上作为 UI 回显使用，真正请求使用 filterStore
    const filters = ref<Filters>({
        city: '',
        industry: '',
        financeStage: '',
        workYear: '',
        salaryRange: [0, 100]
    })

    const heatData = ref<HeatItem[]>([])
    const barData = ref<BarItem[]>([])
    const pieData = ref<PieItem[]>([])
    const lineData = ref<LineItem[]>([])
    const radarData = ref<RadarItem[]>([])

    async function loadData() {
        // 获取全局筛选状态
        const filterStore = useFilterStore()

        // 构造后端参数
        const params = {
            city: filterStore.currentCity === '全国' ? '' : filterStore.currentCity,
            // 如果有选行业，取第一个
            industry: filterStore.selectedIndustries.length > 0 ? filterStore.selectedIndustries[0] : '',
            workYear: filterStore.workYear === '不限' ? '' : filterStore.workYear,
            // 传递数组，axios 会序列化为 salaryRange=10&salaryRange=100 或 salaryRange[]=10...
            salaryRange: filterStore.salaryRange
        } as any

        console.log('Market loading with:', params)

        try {
            const [heatRes, barRes, pieRes, lineRes, radarRes] = await Promise.all([
                marketApi.getHeatMap(params),
                marketApi.getTechStack(params),
                marketApi.getFinance(params),
                marketApi.getSalaryTrend(params),
                marketApi.getRadar(params)
            ])

            heatData.value = heatRes
            barData.value = barRes
            pieData.value = pieRes
            lineData.value = lineRes
            radarData.value = radarRes

        } catch (error) {
            console.error('Backend API failed, using MOCK data.', error)
            heatData.value = MOCK_DB.heat
            barData.value = MOCK_DB.bar
            pieData.value = MOCK_DB.pie
            lineData.value = MOCK_DB.line
            radarData.value = MOCK_DB.radar
        }
    }

    return {
        filters,
        heatData,
        barData,
        pieData,
        lineData,
        radarData,
        loadData
    }
})
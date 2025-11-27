// src/stores/analysis.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { MatrixItem, ScatterItem, WordItem, NetworkData, FilterState } from '@/types/analysis'
import { analysisApi } from '@/api/analysisApi'
import { useFilterStore } from '@/stores/filterStore'

// [模拟后端数据库]
const MOCK_DB = {
    matrix: [
        { industry: 'Java', workYear: '1-3年', avgSalary: 22 },
        { industry: 'Java', workYear: '3-5年', avgSalary: 28 },
        { industry: 'AI', workYear: '1-3年', avgSalary: 25 },
        { industry: 'AI', workYear: '3-5年', avgSalary: 32 }
    ] as MatrixItem[],
    words: [
        { name: 'Java', value: 100 }, { name: 'Python', value: 90 }, { name: 'Vue', value: 80 }
    ] as WordItem[],
    network: {
        categories: [{ name: '后端' }, { name: '前端' }, { name: 'AI' }],
        nodes: [
            { id: 'Java', name: 'Java', value: 100, category: 0, symbolSize: 60 },
            { id: 'Spring', name: 'Spring', value: 80, category: 0, symbolSize: 40 }
        ],
        links: [{ source: 'Java', target: 'Spring', value: 10 }]
    } as NetworkData
}

export const useAnalysisStore = defineStore('analysis', () => {
    const filters = ref<FilterState>({
        selectedIndustry: null,
        selectedWorkYear: null
    })

    const matrixData = ref<MatrixItem[]>([])
    const scatterData = ref<ScatterItem[]>([])
    const wordData = ref<WordItem[]>([])
    const networkData = ref<NetworkData>({ nodes: [], links: [], categories: [] })

    

    async function loadData() {
        const filterStore = useFilterStore()

        // 优先使用 analysis 页面内部选中的行业，如果没有，则使用全局筛选的行业
        const activeIndustry = filters.value.selectedIndustry || (filterStore.selectedIndustries.length > 0 ? filterStore.selectedIndustries[0] : '')

        const params = {
            city: filterStore.currentCity === '全国' ? '' : filterStore.currentCity,
            industry: activeIndustry,
            workYear: filterStore.workYear === '不限' ? '' : filterStore.workYear,
            salaryRange: filterStore.salaryRange
        } as any

        try {
            const [matrixRes, scatterRes, wordRes, networkRes] = await Promise.all([
                analysisApi.getMatrix(params),
                analysisApi.getScatter(params),
                analysisApi.getWordCloud(params),
                analysisApi.getNetwork(params)
            ])

            matrixData.value = matrixRes
            scatterData.value = scatterRes
            wordData.value = wordRes
            networkData.value = networkRes
        } catch (error) {
            console.error('Analysis API failed, using MOCK data.', error)
            matrixData.value = MOCK_DB.matrix
            const isAI = params.industry === 'AI'
            scatterData.value = [
                { companySize: '<50人', avgSalary: isAI ? 25 : 20, count: 120, industry: 'Mock' },
                { companySize: '50-200人', avgSalary: isAI ? 30 : 25, count: 200, industry: 'Mock' },
                { companySize: '>1000人', avgSalary: isAI ? 40 : 35, count: 150, industry: 'Mock' }
            ]
            wordData.value = MOCK_DB.words
            networkData.value = MOCK_DB.network
        }
    }

    function setHighlight(type: 'industry' | 'workYear', value: string) {
        if (type === 'industry') {
            filters.value.selectedIndustry = filters.value.selectedIndustry === value ? null : value
        } else if (type === 'workYear') {
            filters.value.selectedWorkYear = filters.value.selectedWorkYear === value ? null : value
        }
        loadData()
    }

    return {
        filters,
        matrixData,
        scatterData,
        wordData,
        networkData,
        loadData,
        setHighlight
    }
})
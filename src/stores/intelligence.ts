// src/stores/intelligence.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Filters, SalaryDistributionItem, SunburstNode, ChatMessage } from '@/types/intelligence'
import { intelligenceApi } from '@/api/intelligenceApi'
import { useFilterStore } from '@/stores/filterStore'

const MOCK_DB = {
    salaryData: [
        { industry: 'Java', values: [15, 20, 28, 40, 65] },
        { industry: 'AI', values: [20, 28, 35, 55, 90] }
    ] as SalaryDistributionItem[],
    sunburstData: [
        {
            name: '后端',
            children: [{ name: 'Java', value: 40, children: [{ name: 'Spring', value: 20 }] }]
        }
    ] as SunburstNode[]
}

export const useIntelligenceStore = defineStore('intelligence', () => {
    const filters = ref<Filters>({
        city: '',
        industry: null,
        financeStage: '',
        workYear: '',
        salaryRange: [0, 100]
    })

    const salaryDistribution = ref<SalaryDistributionItem[]>([])
    const marketHierarchy = ref<SunburstNode[]>([])

    const chatMessages = ref<ChatMessage[]>([
        {
            id: 'init',
            role: 'bot',
            content: '你好！我是你的AI招聘助手。后端数据分析服务已就绪。',
            timestamp: Date.now()
        }
    ])

    async function loadData() {
        const filterStore = useFilterStore()

        // 页面内部 filters.industry 优先级高于全局
        const activeIndustry = filters.value.industry || (filterStore.selectedIndustries.length > 0 ? filterStore.selectedIndustries[0] : '')

        const params = {
            city: filterStore.currentCity === '全国' ? '' : filterStore.currentCity,
            industry: activeIndustry,
            workYear: filterStore.workYear === '不限' ? '' : filterStore.workYear,
            salaryRange: filterStore.salaryRange
        } as any

        try {
            const [salaryRes, sunburstRes] = await Promise.all([
                intelligenceApi.getSalaryDistribution(params),
                intelligenceApi.getMarketHierarchy(params)
            ])

            salaryDistribution.value = salaryRes
            marketHierarchy.value = sunburstRes
        } catch (error) {
            console.error('Intelligence API failed, using MOCK data.', error)
            salaryDistribution.value = MOCK_DB.salaryData
            marketHierarchy.value = MOCK_DB.sunburstData
        }
    }

    async function updateSunburstData() {
        const filterStore = useFilterStore()
        const activeIndustry = filters.value.industry || (filterStore.selectedIndustries.length > 0 ? filterStore.selectedIndustries[0] : '')

        const params = {
            city: filterStore.currentCity === '全国' ? '' : filterStore.currentCity,
            industry: activeIndustry,
            salaryRange: filterStore.salaryRange
        } as any

        try {
            const res = await intelligenceApi.getMarketHierarchy(params)
            marketHierarchy.value = res
        } catch (error) {
            console.error('Update Sunburst failed.', error)
            marketHierarchy.value = MOCK_DB.sunburstData
        }
    }

    async function sendMessage(text: string) {
        chatMessages.value.push({
            id: Date.now().toString(),
            role: 'user',
            content: text,
            timestamp: Date.now()
        })

        const botMsgId = (Date.now() + 1).toString()
        chatMessages.value.push({
            id: botMsgId,
            role: 'bot',
            content: '...',
            timestamp: Date.now(),
            loading: true
        })

        try {
            const responseText = await intelligenceApi.chat(text)
            const target = chatMessages.value.find(m => m.id === botMsgId)
            if (target) {
                target.loading = false
                target.content = responseText
            }
        } catch (error) {
            const target = chatMessages.value.find(m => m.id === botMsgId)
            if (target) {
                target.loading = false
                target.content = '（离线模式）抱歉，AI 服务连接超时。'
            }
        }
    }

    return {
        filters,
        salaryDistribution,
        marketHierarchy,
        chatMessages,
        loadData,
        updateSunburstData,
        sendMessage
    }
})
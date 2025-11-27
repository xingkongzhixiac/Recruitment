// src/types/intelligence.d.ts

export interface Filters {
    city: string
    industry: string | null
    financeStage: string
    workYear: string
    salaryRange: [number, number]
}

// 修改：用于箱线图的数据结构
// 数组含义：[min, Q1, median, Q3, max]
export interface SalaryDistributionItem {
    industry: string
    values: [number, number, number, number, number]
}

// 修改：用于旭日图的数据结构 (递归结构)
export interface SunburstNode {
    name: string
    value?: number
    children?: SunburstNode[]
    itemStyle?: { color?: string }
}

export interface ChatMessage {
    id: string
    role: 'user' | 'bot'
    content: string
    timestamp: number
    loading?: boolean
}
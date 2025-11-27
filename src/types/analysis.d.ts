// src/types/analysis.d.ts

export interface MatrixItem {
    industry: string
    workYear: string
    avgSalary: number
}

export interface ScatterItem {
    companySize: string
    avgSalary: number
    count: number
    industry?: string // 用于联动筛选
}

export interface WordItem {
    name: string
    value: number
}

export interface NetworkNode {
    id: string
    name: string
    value: number
    category: number
    symbolSize: number
    // ECharts graph 需要 x, y 坐标建议由布局算法生成，但在类型中可预留
    x?: number
    y?: number
}

export interface NetworkLink {
    source: string
    target: string
    value: number
}

export interface NetworkData {
    nodes: NetworkNode[]
    links: NetworkLink[]
    categories: { name: string }[]
}

// 全局筛选状态接口
export interface FilterState {
    selectedIndustry: string | null // 当前选中的行业
    selectedWorkYear: string | null // 当前选中的工作年限
}
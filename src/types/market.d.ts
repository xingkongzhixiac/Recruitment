// src/types/market.ts
export interface Filters {
    city: string
    industry: string
    financeStage: string
    workYear: string
    salaryRange: [number, number]
}

export interface HeatItem {
    name: string
    value: [number, number, number] // 经度, 纬度, 数值
}

export interface BarItem {
    name: string
    value: number
}

export interface PieItem {
    name: string
    value: number
}

export interface LineItem {
    year: string
    value: number
}

export interface RadarItem {
    name: string
    value: number[]
}
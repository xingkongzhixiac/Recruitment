// src/api/marketApi.ts
import service from '@/api/index';
import type { HeatItem, BarItem, PieItem, LineItem, RadarItem } from '@/types/market';

// 定义通用的查询参数接口 (与后端 JobSearchRequest 对应)
export interface SearchParams {
    city?: string;
    industry?: string;
    financeStage?: string;
    workYear?: string;
    salaryRange?: string; // 注意：axios 会自动把数组 salaryRange=[10,20] 序列化
}

export const marketApi = {
    // 1. 地图热力数据
    getHeatMap: (params?: SearchParams) =>
        service.get<any, HeatItem[]>('/market/heat', { params }),

    // 2. 热门技术栈
    getTechStack: (params?: SearchParams) =>
        service.get<any, BarItem[]>('/market/tech', { params }),

    // 3. 融资阶段
    getFinance: (params?: SearchParams) =>
        service.get<any, PieItem[]>('/market/finance', { params }),

    // 4. 薪资趋势
    getSalaryTrend: (params?: SearchParams) =>
        service.get<any, LineItem[]>('/market/salary-trend', { params }),

    // 5. 能力雷达
    getRadar: (params?: SearchParams) =>
        service.get<any, RadarItem[]>('/market/radar', { params })
};
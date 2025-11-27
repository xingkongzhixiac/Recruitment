// src/api/intelligenceApi.ts
import service from '@/api/index';
import type { SalaryDistributionItem, SunburstNode } from '@/types/intelligence';

export interface SearchParams {
    city?: string;
    industry?: string;
    financeStage?: string;
    workYear?: string;
    salaryRange?: string;
}

export const intelligenceApi = {
    // 1. 薪资分布 (箱线图)
    getSalaryDistribution: (params?: SearchParams) =>
        service.get<any, SalaryDistributionItem[]>('/intelligence/salary-dist', { params }),

    // 2. 市场层级 (旭日图)
    getMarketHierarchy: (params?: SearchParams) =>
        service.get<any, SunburstNode[]>('/intelligence/market-hierarchy', { params }),

    // 3. AI 对话 (POST 不受全局筛选影响，保持原样)
    chat: (message: string) =>
        service.post<any, string>('/intelligence/chat', { message })
};
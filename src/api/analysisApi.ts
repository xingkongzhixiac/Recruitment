// src/api/analysisApi.ts
import service from '@/api/index';
import type { MatrixItem, ScatterItem, WordItem, NetworkData } from '@/types/analysis';

export interface SearchParams {
    city?: string;
    industry?: string;
    financeStage?: string;
    workYear?: string;
    salaryRange?: string;
}

export const analysisApi = {
    // 1. 矩阵热力图
    getMatrix: (params?: SearchParams) =>
        service.get<any, MatrixItem[]>('/analysis/matrix', { params }),

    // 2. 散点图
    getScatter: (params?: SearchParams) =>
        service.get<any, ScatterItem[]>('/analysis/scatter', { params }),

    // 3. 词云
    getWordCloud: (params?: SearchParams) =>
        service.get<any, WordItem[]>('/analysis/wordcloud', { params }),

    // 4. 关系图
    getNetwork: (params?: SearchParams) =>
        service.get<any, NetworkData>('/analysis/network', { params })
};
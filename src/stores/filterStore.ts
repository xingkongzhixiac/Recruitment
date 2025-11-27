// src/stores/filterStore.ts

import { defineStore } from 'pinia';
import { ref } from 'vue'; // 引入 Vue 的响应式引用
import type { Ref } from 'vue'; // 仅类型导入 Ref (遵循 verbatminModuleSyntax)

// 定义筛选条件的状态类型 (用于类型提示)
interface FilterState {
    currentCity: string;
    selectedIndustries: string[];
    salaryRange: [number, number]; // 薪资范围 (单位：K)
    workYear: string;
    education: string;
    skillKeyword: string;
    currentPage: 'market' | 'analysis' | 'intelligence';
    searchQuery: string;
}

// 使用 defineStore 和 setup 函数风格定义 store
export const useFilterStore = defineStore('filter', () => {
    // 1. STATE (使用 ref 定义状态，使其具有响应式)
    const currentCity = ref<string>('全国') as Ref<FilterState['currentCity']>;
    const selectedIndustries = ref<string[]>([]) as Ref<FilterState['selectedIndustries']>;
    const salaryRange = ref<[number, number]>([10, 100]) as Ref<FilterState['salaryRange']>;
    const workYear = ref<string>('不限') as Ref<FilterState['workYear']>;
    const education = ref<string>('不限') as Ref<FilterState['education']>;
    const skillKeyword = ref<string>('') as Ref<FilterState['skillKeyword']>;
    const currentPage = ref<'market' | 'analysis' | 'intelligence'>('market') as Ref<FilterState['currentPage']>;
    const searchQuery = ref<string>('') as Ref<FilterState['searchQuery']>;

    // 2. ACTIONS 
    const setCurrentCity = (city: string) => {
        currentCity.value = city;
    };

    const setSkillKeyword = (keyword: string) => {
        skillKeyword.value = keyword;
    };

    const setSalaryRange = (range: [number, number]) => {
        salaryRange.value = range;
    };

    const setPage = (page: 'market' | 'analysis' | 'intelligence') => {
        currentPage.value = page;
    };

    const setSearchQuery = (query: string) => {
        searchQuery.value = query;
    };

    const resetFilters = () => {
        workYear.value = '不限';
        education.value = '不限';
        skillKeyword.value = '';
        searchQuery.value = '';
    };

    // 3. 返回所有状态和方法
    return {
        // State
        currentCity,
        selectedIndustries,
        salaryRange,
        workYear,
        education,
        skillKeyword,
        currentPage,
        searchQuery,

        // Actions
        setCurrentCity,
        setSkillKeyword,
        setSalaryRange,
        setPage,
        setSearchQuery,
        resetFilters,
    };
}, {
    // 4. 持久化配置 (已移除 enabled: true)
    persist: [
        {
            storage: localStorage,
        },
        {
            storage: sessionStorage,
        }
    ]
});
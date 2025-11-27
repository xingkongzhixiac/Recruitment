// src/api/index.ts
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import type { ApiResponse } from '@/types/api';

// 基础配置
const service: AxiosInstance = axios.create({
    baseURL: '/api/v1', // 后端 API 前缀
    timeout: 15000,     // 稍微延长超时时间，特别是为了 AI 接口
    headers: {
        'Content-Type': 'application/json;charset=utf-8',
    },
});

// 请求拦截器
service.interceptors.request.use(
    (config) => {
        // TODO: 从 LocalStorage 或 Pinia 获取 Token
        // const token = localStorage.getItem('token');
        // if (token) {
        //     config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 响应拦截器
service.interceptors.response.use(
    (response: AxiosResponse<ApiResponse>) => {
        const res = response.data;

        // 约定 code === 200 为成功
        // 注意：这里的 200 是业务状态码，不是 HTTP 状态码
        if (res.code === 200) {
            return res.data; // ★ 核心：自动剥离外层，只返回 data
        } else {
            // 业务错误处理 (如 Token 失效、权限不足)
            console.error('业务错误:', res.msg);
            // TODO: 调用 ElementPlus 的 ElMessage.error(res.msg)
            return Promise.reject(new Error(res.msg || 'Error'));
        }
    },
    (error) => {
        // HTTP 错误处理 (404, 500 等)
        console.error('HTTP Error:', error.message);
        return Promise.reject(error);
    }
);

export default service;
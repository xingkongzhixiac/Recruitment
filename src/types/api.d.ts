// src/types/api.d.ts

// 假设 Spring Boot 的统一响应结构如下：
// R<T> { code: number; msg: string; data: T }
export interface ApiResponse<T = any> {
    code: number;
    msg: string;
    data: T;
}
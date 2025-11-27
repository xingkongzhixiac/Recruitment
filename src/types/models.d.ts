/** ===== 大模型岗位信息.csv ===== */
export interface BigModelJob {
    positionName: string
    workPlace: string
    salary: string
    experience: string
    education: string
    tags: string // 英文逗号拼接
    companyName: string
    industry: string
    companySize: string
    financeStage: string
}

/** ===== 拉勾招聘.csv ===== */
export interface LagouJob {
    id: string
    category: string
    bigcategory: string
    positionId: string
    positionName: string
    companyId: string
    companyFullName: string
    companySize: string
    industryField: string
    financeStage: string
    positionType: string
    createTime: string
    city: string
    district: string
    salary: string
    workYear: string
    jobNature: string
    education: string
    positionDetail: string
    positionAdvantage: string
    createAt: string
}

/** 通用查询参数（前后端共用） */
export interface Filters {
    city: string
    industry: string
    financeStage: string
    workYear: string
    salaryRange: [number, number]
}
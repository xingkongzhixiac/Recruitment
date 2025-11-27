import type { RouteRecordRaw } from "vue-router";


const routes: RouteRecordRaw[] = [
    {
        path: '/',
        component: () => import('@/layout/MainLayout.vue'),
        meta: { title: '主页' },
        children: [
            { path: '/', redirect: '/market' },
            { path: '/market', name: 'Market', component: () => import('@/views/Market.vue') },
            { path: '/analysis', name: 'Analysis', component: () => import('@/views/AnalysisPage.vue')},
            { path: '/intelligence', name: 'Intelligence', component: () => import('@/views/IntelligencePage.vue') }
        ]
    }
]

export default routes;
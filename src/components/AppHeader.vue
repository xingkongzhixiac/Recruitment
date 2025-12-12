<template>
  <header class="app-header">
    <!-- 左侧：系统标题 -->
    <div class="left-section">
      <div class="logo-box">📊</div>
      <div class="title">招聘数据智能可视分析系统</div>
    </div>

    <!-- 中间：全局筛选栏 -->
    <div class="filter-bar">
      <!-- 1. 城市筛选 -->
      <div class="filter-item">
        <label>城市</label>
        <select v-model="filterStore.currentCity">
          <option value="全国">全国</option>
          <option v-for="city in cityOptions" :key="city" :value="city">{{ city }}</option>
        </select>
      </div>

      <!-- 2. 行业筛选 -->
      <div class="filter-item">
        <label>行业</label>
        <select v-model="currentIndustry">
          <option value="">全行业</option>
          <option v-for="ind in industryOptions" :key="ind" :value="ind">{{ ind }}</option>
        </select>
      </div>

      <!-- 3. 经验筛选 -->
      <div class="filter-item">
        <label>经验</label>
        <select v-model="filterStore.workYear">
          <option value="不限">不限</option>
          <option value="在校/应届">在校/应届</option>
          <option value="1年以下">1年以下</option>
          <option value="1-3年">1-3年</option>
          <option value="3-5年">3-5年</option>
          <option value="5-10年">5-10年</option>
          <option value="10年以上">10年以上</option>
        </select>
      </div>

      <!-- 4. 薪资筛选 (Min - Max) -->
      <div class="filter-item salary-item">
        <label>薪资(k)</label>
        <div class="salary-inputs">
          <input type="number" v-model.number.lazy="minSalary" placeholder="0" min="0" />
          <span class="separator">~</span>
          <input type="number" v-model.number.lazy="maxSalary" placeholder="Max" min="0" />
        </div>
      </div>

      <!-- 5. 重置按钮 -->
      <button class="reset-btn" @click="handleReset" title="重置筛选条件">
        ⟳
      </button>
    </div>

    <!-- 右侧：页面导航 -->
    <nav class="nav">
      <router-link
        v-for="item in navList"
        :key="item.path"
        :to="item.path"
        class="nav-item"
        active-class="active"
      >
        {{ item.label }}
      </router-link>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useFilterStore } from '@/stores/filterStore'

const filterStore = useFilterStore()

const navList = ref([
  { path: '/market', label: '市场概览' },
  { path: '/analysis', label: '深度分析' },
  { path: '/intelligence', label: '智能推荐' }
])

// 扩充后的热门城市列表
const cityOptions = [
  '北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安', '南京',
  '苏州', '重庆', '天津', '长沙', '郑州', '东莞', '佛山', '合肥', '青岛', 
  '济南', '福州', '厦门', '沈阳', '无锡', '大连', '哈尔滨', '石家庄', '昆明'
]

const industryOptions = ['移动互联网', '人工智能', '数据服务', '电子商务', '企业服务', '游戏', '教育', '金融']

// --- Computed for v-model binding ---
const currentIndustry = computed({
  get: () => filterStore.selectedIndustries[0] || '',
  set: (val) => {
    filterStore.selectedIndustries = val ? [val] : []
  }
})

const minSalary = computed({
  get: () => filterStore.salaryRange[0],
  set: (val) => {
    const max = filterStore.salaryRange[1]
    filterStore.setSalaryRange([val, max])
  }
})

const maxSalary = computed({
  get: () => filterStore.salaryRange[1],
  set: (val) => {
    const min = filterStore.salaryRange[0]
    filterStore.setSalaryRange([min, val])
  }
})

const handleReset = () => {
  filterStore.resetFilters()
  filterStore.selectedIndustries = []
  filterStore.salaryRange = [0, 100]
  filterStore.workYear = '不限'
  filterStore.currentCity = '全国'
}
</script>

<style scoped lang="scss">
.app-header {
  height: 60px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  color: #333;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
  z-index: 10;
}

.left-section {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 240px;
}

.logo-box {
  font-size: 20px;
  width: 32px;
  height: 32px;
  background: #e6f7ff;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #1677ff;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  letter-spacing: 0.5px;
}

.filter-bar {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
  
  label {
    font-size: 13px;
    color: #606266;
    font-weight: 500;
  }

  select {
    background: #f5f7fa;
    border: 1px solid #dcdfe6;
    color: #303133;
    padding: 6px 10px;
    border-radius: 4px;
    font-size: 13px;
    outline: none;
    cursor: pointer;
    min-width: 90px;
    transition: all 0.2s;

    &:hover, &:focus {
      border-color: #1677ff;
      background: #fff;
    }
  }
}

.salary-item {
  .salary-inputs {
    display: flex;
    align-items: center;
    background: #f5f7fa;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    padding: 0 6px;
    
    input {
      width: 45px;
      background: transparent;
      border: none;
      color: #303133;
      text-align: center;
      font-size: 13px;
      padding: 6px 0;
      outline: none;
      &::-webkit-inner-spin-button { -webkit-appearance: none; }
    }

    .separator {
      color: #909399;
      margin: 0 4px;
    }
  }
}

.reset-btn {
  background: #f2f3f5;
  color: #606266;
  width: 30px;
  height: 30px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s;

  &:hover {
    background: #e6f7ff;
    color: #1677ff;
    transform: rotate(180deg);
  }
}

.nav {
  display: flex;
  gap: 4px;
  background: #f5f7fa;
  padding: 4px;
  border-radius: 6px;
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6px 16px;
  border-radius: 4px;
  font-size: 14px;
  color: #606266;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.2s;

  &:hover {
    color: #1677ff;
  }

  &.active {
    background: #ffffff;
    color: #1677ff;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }
}

@media (max-width: 1000px) {
  .title { display: none; }
  .filter-bar { overflow-x: auto; }
}
</style>
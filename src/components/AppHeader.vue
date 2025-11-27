<template>
  <header class="app-header">
    <!-- 左侧：系统标题 -->
    <div class="left-section">
      <div class="title">招聘数据可视分析</div>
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

      <!-- 3. 经验筛选 (修复：Value 与数据库保持一致) -->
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
          <!-- 使用 .lazy 减少频繁请求 -->
          <input type="number" v-model.number.lazy="minSalary" placeholder="0" min="0" />
          <span class="separator">-</span>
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

const cityOptions = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安', '南京']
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
  // 强制重置 UI 绑定
  filterStore.selectedIndustries = []
  filterStore.salaryRange = [0, 100]
  filterStore.workYear = '不限'
  filterStore.currentCity = '全国'
}
</script>

<style scoped lang="scss">
.app-header {
  height: 64px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #1a1a1a;
  color: #fff;
  user-select: none;
  border-bottom: 1px solid #333;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.left-section {
  display: flex;
  align-items: center;
  min-width: 200px;
}

.title {
  font-size: 20px;
  font-weight: 600;
  background: linear-gradient(to right, #409eff, #00f2fe);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  letter-spacing: 1px;
}

.filter-bar {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 0 20px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
  
  label {
    font-size: 13px;
    color: #999;
    white-space: nowrap;
  }

  select {
    background: #2c2c2c;
    border: 1px solid #444;
    color: #eee;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 13px;
    outline: none;
    cursor: pointer;
    min-width: 80px;
    transition: border-color 0.2s;

    &:hover, &:focus {
      border-color: #409eff;
    }
  }
}

.salary-item {
  .salary-inputs {
    display: flex;
    align-items: center;
    background: #2c2c2c;
    border: 1px solid #444;
    border-radius: 4px;
    padding: 0 4px;
    
    input {
      width: 40px;
      background: transparent;
      border: none;
      color: #fff;
      text-align: center;
      font-size: 13px;
      padding: 4px 0;
      outline: none;
      &::-webkit-inner-spin-button { -webkit-appearance: none; }
    }

    .separator {
      color: #666;
      margin: 0 4px;
    }
  }
}

.reset-btn {
  background: transparent;
  border: 1px solid #555;
  color: #999;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    border-color: #f56c6c;
    color: #f56c6c;
    transform: rotate(180deg);
  }
}

.nav {
  display: flex;
  gap: 8px;
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  height: 36px;
  border-radius: 4px;
  font-size: 14px;
  color: #ccc;
  text-decoration: none;
  transition: all 0.2s;
  background: transparent;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  &.active {
    background: #409eff;
    color: #fff;
    font-weight: 500;
  }
}

@media (max-width: 1000px) {
  .title { display: none; }
  .filter-bar { justify-content: flex-start; overflow-x: auto; }
}
</style>
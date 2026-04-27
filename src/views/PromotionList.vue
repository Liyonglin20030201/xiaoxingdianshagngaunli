<template>
  <div class="promotion-list">
    <div class="page-header">
      <h2>促销活动管理</h2>
      <div class="header-actions">
        <el-button type="info" @click="handleOpenDashboard">
          <el-icon><DataAnalysis /></el-icon>
          数据看板
        </el-button>
        <el-button type="primary" @click="handleCreate">
          <el-icon><Plus /></el-icon>
          创建新活动
        </el-button>
      </div>
    </div>

    <el-card class="table-card">
      <el-table
        :data="promotions"
        style="width: 100%"
        v-loading="loading"
        :row-class-name="getRowClassName"
      >
        <el-table-column prop="priority" label="优先级" width="80" align="center">
          <template #default="scope">
            <el-tag :type="getPriorityTagType(scope.row.priority)" size="small">
              {{ scope.row.priority }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="活动名称" min-width="180">
          <template #default="scope">
            <div class="activity-name">
              <span>{{ scope.row.name }}</span>
              <el-tag
                v-if="scope.row.isHistorical"
                type="info"
                size="small"
                effect="plain"
              >
                历史活动
              </el-tag>
              <el-tag
                v-else-if="scope.row.isTakenDown"
                type="danger"
                size="small"
                effect="plain"
              >
                已下架
              </el-tag>
              <el-tag
                v-else-if="scope.row.isActive"
                type="success"
                size="small"
                effect="plain"
              >
                进行中
              </el-tag>
              <el-tag
                v-else-if="scope.row.isUpcoming"
                type="warning"
                size="small"
                effect="plain"
              >
                待开始
              </el-tag>
              <el-tag
                v-else-if="scope.row.isDraft"
                type="info"
                size="small"
                effect="plain"
              >
                草稿
              </el-tag>
              <el-tag
                v-else
                type="info"
                size="small"
                effect="plain"
              >
                未发布
              </el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="discountType" label="折扣类型" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.discountType === 'discount' ? 'primary' : 'danger'" size="small">
              {{ scope.row.discountType === 'discount' ? '打折' : '满减' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="discountValue" label="折扣信息" min-width="160">
          <template #default="scope">
            <template v-if="scope.row.discountType === 'discount'">
              <span class="discount-info">
                {{ (scope.row.discountValue * 10).toFixed(1) }}折
              </span>
            </template>
            <template v-else>
              <span class="discount-info">
                满{{ scope.row.fullAmount }}减{{ scope.row.reduceAmount }}
              </span>
            </template>
          </template>
        </el-table-column>

        <el-table-column prop="stackingType" label="叠加规则" width="100">
          <template #default="scope">
            <el-tag type="info" size="small" effect="plain">
              {{ scope.row.stackingType === 'none' ? '不叠加' : '取最优' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="applicableProductIds" label="适用商品" min-width="150">
          <template #default="scope">
            <div class="product-list">
              <template v-if="getProductNames(scope.row.applicableProductIds).length > 0">
                <el-tag
                  v-for="(name, index) in getProductNames(scope.row.applicableProductIds).slice(0, 2)"
                  :key="index"
                  size="small"
                  type="info"
                  effect="plain"
                  class="product-tag"
                >
                  {{ name }}
                </el-tag>
                <el-tag
                  v-if="scope.row.applicableProductIds.length > 2"
                  size="small"
                  type="info"
                  effect="plain"
                >
                  +{{ scope.row.applicableProductIds.length - 2 }}
                </el-tag>
              </template>
              <span v-else class="no-product">未选择商品</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="startTime" label="活动时间" min-width="200">
          <template #default="scope">
            <div class="time-range">
              <div class="time-item">
                <span class="time-label">开始:</span>
                <span class="time-value">{{ formatTime(scope.row.startTime) }}</span>
              </div>
              <div class="time-item">
                <span class="time-label">结束:</span>
                <span class="time-value">{{ formatTime(scope.row.endTime) }}</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="280" fixed="right">
          <template #default="scope">
            <div class="action-buttons">
              <el-button
                type="primary"
                size="small"
                text
                @click="handleEdit(scope.row)"
                :disabled="scope.row.isHistorical || scope.row.isTakenDown"
              >
                编辑
              </el-button>
              <el-button
                type="info"
                size="small"
                text
                @click="handleCopy(scope.row)"
              >
                复制
              </el-button>
              <el-button
                v-if="scope.row.isActive && !scope.row.isHistorical"
                type="warning"
                size="small"
                text
                @click="handleTakeDown(scope.row)"
              >
                下架
              </el-button>
              <el-button
                v-if="!scope.row.isActive && !scope.row.isHistorical && !scope.row.isTakenDown && scope.row.status !== 'published'"
                type="success"
                size="small"
                text
                @click="handlePublish(scope.row)"
              >
                发布
              </el-button>
              <el-button
                type="danger"
                size="small"
                text
                @click="handleDelete(scope.row)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="dashboardVisible"
      title="活动数据看板"
      width="900px"
      :close-on-click-modal="false"
    >
      <div class="dashboard-content">
        <div class="dashboard-summary" v-if="eventStats">
          <div class="stat-card">
            <div class="stat-value">{{ totalImpressions }}</div>
            <div class="stat-label">总曝光次数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ totalClicks }}</div>
            <div class="stat-label">总点击次数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ clickRate > 0 ? (clickRate * 100).toFixed(1) : 0 }}%</div>
            <div class="stat-label">点击率</div>
          </div>
        </div>

        <el-table
          :data="promotionStats"
          style="width: 100%; margin-top: 20px;"
          v-if="eventStats"
        >
          <el-table-column prop="promotionName" label="活动名称" min-width="200">
            <template #default="scope">
              <span>{{ getPromotionName(scope.row.promotionId) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="impressions" label="曝光次数" width="120" align="center">
            <template #default="scope">
              <el-tag type="primary" size="small">{{ scope.row.impressions }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="clicks" label="点击次数" width="120" align="center">
            <template #default="scope">
              <el-tag type="success" size="small">{{ scope.row.clicks }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="点击率" width="120" align="center">
            <template #default="scope">
              <span class="click-rate">
                {{ scope.row.impressions > 0 ? ((scope.row.clicks / scope.row.impressions) * 100).toFixed(1) : 0 }}%
              </span>
            </template>
          </el-table-column>
          <el-table-column label="商品详情" min-width="200">
            <template #default="scope">
              <div class="product-stats">
                <template v-for="(stat, prodId) in scope.row.productStats" :key="prodId">
                  <div class="product-stat-item">
                    <span class="product-stat-name">{{ getProductName(parseInt(prodId)) }}</span>
                    <span class="product-stat-data">
                      曝光: {{ stat.impressions }} | 点击: {{ stat.clicks }}
                    </span>
                  </div>
                </template>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <el-empty v-if="!eventStats || promotionStats.length === 0" description="暂无数据" />
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, DataAnalysis } from '@element-plus/icons-vue'

export default {
  name: 'PromotionList',
  components: { Plus, DataAnalysis },
  setup() {
    const store = useStore()
    const router = useRouter()

    const dashboardVisible = ref(false)

    const promotions = computed(() => store.getters['promotions/allPromotions'])
    const products = computed(() => store.getters['products/allProducts'])
    const loading = computed(() => store.getters['promotions/promotionsLoading'])
    const eventStats = computed(() => store.getters['eventLogs/eventStatsByPromotion'])

    const promotionStats = computed(() => {
      const stats = []
      for (const promoId in eventStats.value) {
        stats.push({
          ...eventStats.value[promoId],
          promotionId: parseInt(promoId)
        })
      }
      return stats
    })

    const totalImpressions = computed(() => {
      return promotionStats.value.reduce((sum, item) => sum + item.impressions, 0)
    })

    const totalClicks = computed(() => {
      return promotionStats.value.reduce((sum, item) => sum + item.clicks, 0)
    })

    const clickRate = computed(() => {
      return totalImpressions.value > 0 ? totalClicks.value / totalImpressions.value : 0
    })

    const getPriorityTagType = (priority) => {
      if (priority <= 10) return 'danger'
      if (priority <= 50) return 'warning'
      return 'info'
    }

    const getRowClassName = ({ row }) => {
      if (row.isHistorical || row.isTakenDown) {
        return 'historical-row'
      }
      return ''
    }

    const getProductNames = (productIds) => {
      return productIds
        .map(id => products.value.find(p => p.id === id))
        .filter(Boolean)
        .map(p => p.name)
    }

    const getProductName = (productId) => {
      const product = products.value.find(p => p.id === productId)
      return product ? product.name : `商品ID:${productId}`
    }

    const getPromotionName = (promotionId) => {
      const promotion = promotions.value.find(p => p.id === promotionId)
      return promotion ? promotion.name : `活动ID:${promotionId}`
    }

    const formatTime = (time) => {
      const date = new Date(time)
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    }

    const handleCreate = () => {
      router.push('/admin/create')
    }

    const handleEdit = (row) => {
      router.push(`/admin/edit/${row.id}`)
    }

    const handleCopy = async (row) => {
      try {
        await ElMessageBox.confirm(
          `确定要复制活动"${row.name}"吗？`,
          '确认复制',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'info'
          }
        )
        const newPromotion = await store.dispatch('promotions/copyPromotion', row.id)
        ElMessage.success('复制成功')
        router.push(`/admin/edit/${newPromotion.id}`)
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('复制失败')
        }
      }
    }

    const handleDelete = async (row) => {
      try {
        await ElMessageBox.confirm(
          `确定要删除活动"${row.name}"吗？此操作不可恢复。`,
          '确认删除',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
        await store.dispatch('promotions/deletePromotion', row.id)
        ElMessage.success('删除成功')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    }

    const handlePublish = async (row) => {
      try {
        await ElMessageBox.confirm(
          `确定要发布活动"${row.name}"吗？发布后将立即生效。`,
          '确认发布',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'info'
          }
        )
        await store.dispatch('promotions/publishPromotion', row.id)
        ElMessage.success('发布成功')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('发布失败')
        }
      }
    }

    const handleTakeDown = async (row) => {
      try {
        await ElMessageBox.confirm(
          `确定要下架活动"${row.name}"吗？下架后活动将不再生效。`,
          '确认下架',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
        await store.dispatch('promotions/takeDownPromotion', row.id)
        ElMessage.success('下架成功')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('下架失败')
        }
      }
    }

    const handleOpenDashboard = () => {
      store.dispatch('eventLogs/fetchEventLogs')
      dashboardVisible.value = true
    }

    onMounted(() => {
      store.dispatch('promotions/fetchPromotions')
      store.dispatch('products/fetchProducts')
    })

    return {
      dashboardVisible,
      promotions,
      products,
      loading,
      eventStats,
      promotionStats,
      totalImpressions,
      totalClicks,
      clickRate,
      getPriorityTagType,
      getRowClassName,
      getProductNames,
      getProductName,
      getPromotionName,
      formatTime,
      handleCreate,
      handleEdit,
      handleCopy,
      handleDelete,
      handlePublish,
      handleTakeDown,
      handleOpenDashboard
    }
  }
}
</script>

<style scoped>
.promotion-list {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.table-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

:deep(.historical-row) {
  background-color: #f5f7fa !important;
  color: #909399;
}

:deep(.historical-row .el-tag) {
  opacity: 0.6;
}

.activity-name {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.discount-info {
  font-weight: 500;
  color: #409eff;
}

.product-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.product-tag {
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no-product {
  color: #909399;
  font-size: 12px;
}

.time-range {
  font-size: 12px;
}

.time-item {
  display: flex;
  gap: 4px;
  margin-bottom: 2px;
}

.time-item:last-child {
  margin-bottom: 0;
}

.time-label {
  color: #909399;
}

.time-value {
  color: #606266;
}

.action-buttons {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.dashboard-content {
  min-height: 300px;
}

.dashboard-summary {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  flex: 1;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  text-align: center;
  color: #fff;
}

.stat-card:nth-child(2) {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-card:nth-child(3) {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
}

.product-stats {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.product-stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
}

.product-stat-name {
  color: #303133;
  font-weight: 500;
}

.product-stat-data {
  color: #909399;
}

.click-rate {
  font-weight: 600;
  color: #67c23a;
}
</style>

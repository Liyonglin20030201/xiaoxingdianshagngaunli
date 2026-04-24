<template>
  <div class="promotion-list">
    <div class="page-header">
      <h2>促销活动管理</h2>
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        创建新活动
      </el-button>
    </div>

    <el-card class="table-card">
      <el-table
        :data="promotions"
        style="width: 100%"
        v-loading="loading"
        :row-class-name="getRowClassName"
      >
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
                v-else-if="scope.row.isPublished && scope.row.isActive"
                type="success"
                size="small"
                effect="plain"
              >
                进行中
              </el-tag>
              <el-tag
                v-else-if="scope.row.isPublished && scope.row.isUpcoming"
                type="warning"
                size="small"
                effect="plain"
              >
                待开始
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

        <el-table-column prop="applicableProductIds" label="适用商品" min-width="200">
          <template #default="scope">
            <div class="product-list">
              <template v-if="getProductNames(scope.row.applicableProductIds).length > 0">
                <el-tag
                  v-for="(name, index) in getProductNames(scope.row.applicableProductIds).slice(0, 3)"
                  :key="index"
                  size="small"
                  type="info"
                  effect="plain"
                  class="product-tag"
                >
                  {{ name }}
                </el-tag>
                <el-tag
                  v-if="scope.row.applicableProductIds.length > 3"
                  size="small"
                  type="info"
                  effect="plain"
                >
                  +{{ scope.row.applicableProductIds.length - 3 }}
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

        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <div class="action-buttons">
              <el-button
                type="primary"
                size="small"
                text
                @click="handleEdit(scope.row)"
                :disabled="scope.row.isHistorical"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                size="small"
                text
                @click="handleDelete(scope.row)"
              >
                删除
              </el-button>
              <el-button
                v-if="!scope.row.isPublished && !scope.row.isHistorical"
                type="success"
                size="small"
                text
                @click="handlePublish(scope.row)"
              >
                立即发布
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script>
import { computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'

export default {
  name: 'PromotionList',
  components: { Plus },
  setup() {
    const store = useStore()
    const router = useRouter()

    const promotions = computed(() => store.getters['promotions/allPromotions'])
    const products = computed(() => store.getters['products/allProducts'])
    const loading = computed(() => store.getters['promotions/promotionsLoading'])

    const getRowClassName = ({ row }) => {
      if (row.isHistorical) {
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

    onMounted(() => {
      store.dispatch('promotions/fetchPromotions')
      store.dispatch('products/fetchProducts')
    })

    return {
      promotions,
      products,
      loading,
      getRowClassName,
      getProductNames,
      formatTime,
      handleCreate,
      handleEdit,
      handleDelete,
      handlePublish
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
  max-width: 100px;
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
  gap: 8px;
}
</style>

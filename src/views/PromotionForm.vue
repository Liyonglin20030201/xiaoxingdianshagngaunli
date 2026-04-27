<template>
  <div class="promotion-form">
    <div class="page-header">
      <el-button type="text" @click="handleBack">
        <el-icon><ArrowLeft /></el-icon>
        返回列表
      </el-button>
      <h2>{{ isEdit ? '编辑活动' : '创建活动' }}</h2>
      <div></div>
    </div>

    <el-card class="form-card">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="120px"
        v-loading="loading"
      >
        <el-form-item label="活动名称" prop="name">
          <el-input
            v-model="form.name"
            placeholder="请输入活动名称"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="优先级" prop="priority">
          <el-input-number
            v-model="form.priority"
            :min="1"
            :max="999"
            size="large"
          />
          <span class="form-tip">数字越小优先级越高，优先计算高优先级活动</span>
        </el-form-item>

        <el-form-item label="叠加规则" prop="stackingType">
          <el-radio-group v-model="form.stackingType">
            <el-radio value="none">
              <span class="radio-label">不允许叠加</span>
              <span class="radio-desc">商品只应用优先级最高的一个活动</span>
            </el-radio>
            <el-radio value="bestOnly">
              <span class="radio-label">取最优</span>
              <span class="radio-desc">从多个活动中选择优惠最大的一个应用</span>
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="折扣类型" prop="discountType">
          <el-radio-group v-model="form.discountType">
            <el-radio value="discount">
              <span class="radio-label">打折</span>
              <span class="radio-desc">按折扣比例计算价格</span>
            </el-radio>
            <el-radio value="fullReduction">
              <span class="radio-label">满减</span>
              <span class="radio-desc">满额度减固定金额</span>
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-divider content-position="left">
          <span class="divider-text">折扣设置</span>
        </el-divider>

        <el-form-item
          v-if="form.discountType === 'discount'"
          label="折扣比例"
          prop="discountValue"
        >
          <div class="discount-input-group">
            <el-slider
              v-model="form.discountValue"
              :min="0.1"
              :max="0.99"
              :step="0.01"
              :format-tooltip="formatDiscount"
              style="flex: 1"
            />
            <el-input-number
              v-model="form.discountValue"
              :min="0.1"
              :max="0.99"
              :step="0.01"
              :precision="2"
              size="large"
              class="discount-number"
            />
            <span class="discount-unit">折</span>
          </div>
          <div class="discount-preview">
            <span>示例：原价 ¥1000 → 促销价 ¥{{ (1000 * form.discountValue).toFixed(2) }}</span>
          </div>
        </el-form-item>

        <template v-if="form.discountType === 'fullReduction'">
          <el-form-item label="满减阈值" prop="fullAmount">
            <div class="full-reduction-group">
              <span class="label-text">满</span>
              <el-input-number
                v-model="form.fullAmount"
                :min="1"
                :precision="2"
                size="large"
              />
              <span class="label-text">元</span>
            </div>
          </el-form-item>

          <el-form-item label="减免金额" prop="reduceAmount">
            <div class="full-reduction-group">
              <span class="label-text">减</span>
              <el-input-number
                v-model="form.reduceAmount"
                :min="1"
                :precision="2"
                size="large"
              />
              <span class="label-text">元</span>
            </div>
            <div class="discount-preview">
              <span>示例：原价 ¥{{ (form.fullAmount || 500).toFixed(2) }} → 促销价 ¥{{ ((form.fullAmount || 500) - (form.reduceAmount || 50)).toFixed(2) }}</span>
            </div>
          </el-form-item>
        </template>

        <el-divider content-position="left">
          <span class="divider-text">适用商品</span>
        </el-divider>

        <el-form-item label="商品范围" prop="applicableProductIds">
          <el-checkbox-group v-model="form.applicableProductIds">
            <div class="product-checkboxes">
              <div
                v-for="product in products"
                :key="product.id"
                class="product-item"
              >
                <el-checkbox :label="product.id">
                  <div class="product-info">
                    <div class="product-name-section">
                      <span class="product-name">{{ product.name }}</span>
                      <span class="product-desc" v-if="product.description">{{ product.description }}</span>
                    </div>
                    <div class="product-price-section">
                      <span class="product-price-label">原价</span>
                      <span class="product-price">¥{{ product.price.toFixed(2) }}</span>
                    </div>
                  </div>
                </el-checkbox>
              </div>
            </div>
          </el-checkbox-group>
          <div class="product-actions">
            <el-button type="text" size="small" @click="selectAllProducts">
              全选
            </el-button>
            <el-button type="text" size="small" @click="clearProducts">
              清空
            </el-button>
            <span class="selected-count">
              已选择 {{ form.applicableProductIds.length }} 件商品
            </span>
          </div>
        </el-form-item>

        <el-divider content-position="left">
          <span class="divider-text">活动时间</span>
        </el-divider>

        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="form.startTime"
            type="datetime"
            placeholder="选择开始时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DDTHH:mm:ss.SSSZ"
            :disabled-date="disabledStartDate"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            placeholder="选择结束时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DDTHH:mm:ss.SSSZ"
            :disabled-date="disabledEndDate"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item>
          <div class="form-actions">
            <el-button @click="handleBack">取消</el-button>
            <el-button type="primary" :loading="submitting" @click="handleSubmit">
              {{ isEdit ? '保存修改' : '创建活动' }}
            </el-button>
          </div>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useStore } from 'vuex'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'

export default {
  name: 'PromotionForm',
  components: { ArrowLeft },
  setup() {
    const store = useStore()
    const router = useRouter()
    const route = useRoute()
    const formRef = ref(null)

    const loading = ref(false)
    const submitting = ref(false)
    const isEdit = computed(() => !!route.params.id)

    const products = computed(() => store.getters['products/allProducts'])

    const form = reactive({
      name: '',
      discountType: 'discount',
      discountValue: 0.9,
      fullAmount: null,
      reduceAmount: null,
      applicableProductIds: [],
      startTime: null,
      endTime: null,
      status: 'draft',
      priority: 999,
      stackingType: 'none'
    })

    const rules = {
      name: [
        { required: true, message: '请输入活动名称', trigger: 'blur' },
        { min: 2, max: 50, message: '活动名称长度在 2 到 50 个字符', trigger: 'blur' }
      ],
      priority: [
        { required: true, message: '请设置优先级', trigger: 'change' },
        { type: 'number', min: 1, max: 999, message: '优先级范围为 1-999', trigger: 'change' }
      ],
      stackingType: [
        { required: true, message: '请选择叠加规则', trigger: 'change' }
      ],
      discountType: [
        { required: true, message: '请选择折扣类型', trigger: 'change' }
      ],
      discountValue: [
        { 
          validator: (rule, value, callback) => {
            if (form.discountType === 'discount' && !value) {
              callback(new Error('请设置折扣比例'))
            } else {
              callback()
            }
          },
          trigger: 'change'
        }
      ],
      fullAmount: [
        { 
          validator: (rule, value, callback) => {
            if (form.discountType === 'fullReduction' && !value) {
              callback(new Error('请设置满减阈值'))
            } else {
              callback()
            }
          },
          trigger: 'change'
        }
      ],
      reduceAmount: [
        { 
          validator: (rule, value, callback) => {
            if (form.discountType === 'fullReduction' && !value) {
              callback(new Error('请设置减免金额'))
            } else if (form.discountType === 'fullReduction' && value >= form.fullAmount) {
              callback(new Error('减免金额不能大于满减阈值'))
            } else {
              callback()
            }
          },
          trigger: 'change'
        }
      ],
      applicableProductIds: [
        { 
          validator: (rule, value, callback) => {
            if (!value || value.length === 0) {
              callback(new Error('请至少选择一个商品'))
            } else {
              callback()
            }
          },
          trigger: 'change'
        }
      ],
      startTime: [
        { required: true, message: '请选择开始时间', trigger: 'change' }
      ],
      endTime: [
        { 
          required: true, 
          message: '请选择结束时间', 
          trigger: 'change'
        },
        {
          validator: (rule, value, callback) => {
            if (form.startTime && value) {
              const start = new Date(form.startTime)
              const end = new Date(value)
              if (end <= start) {
                callback(new Error('结束时间必须晚于开始时间'))
              } else {
                callback()
              }
            } else {
              callback()
            }
          },
          trigger: 'change'
        }
      ]
    }

    const formatDiscount = (value) => {
      return `${(value * 10).toFixed(1)}折`
    }

    const disabledStartDate = (time) => {
      return time.getTime() < Date.now() - 8.64e7
    }

    const disabledEndDate = (time) => {
      if (form.startTime) {
        return time.getTime() < new Date(form.startTime).getTime()
      }
      return time.getTime() < Date.now() - 8.64e7
    }

    const selectAllProducts = () => {
      form.applicableProductIds = products.value.map(p => p.id)
    }

    const clearProducts = () => {
      form.applicableProductIds = []
    }

    const handleBack = () => {
      router.push('/admin')
    }

    const handleSubmit = async () => {
      if (!formRef.value) return

      await formRef.value.validate(async (valid) => {
        if (valid) {
          submitting.value = true
          try {
            const promotionData = {
              name: form.name,
              discountType: form.discountType,
              discountValue: form.discountType === 'discount' ? form.discountValue : null,
              fullAmount: form.discountType === 'fullReduction' ? form.fullAmount : null,
              reduceAmount: form.discountType === 'fullReduction' ? form.reduceAmount : null,
              applicableProductIds: form.applicableProductIds,
              startTime: form.startTime,
              endTime: form.endTime,
              status: form.status,
              priority: form.priority,
              stackingType: form.stackingType
            }

            if (isEdit.value) {
              promotionData.id = parseInt(route.params.id)
              await store.dispatch('promotions/updatePromotion', promotionData)
              ElMessage.success('活动更新成功')
            } else {
              await store.dispatch('promotions/createPromotion', promotionData)
              ElMessage.success('活动创建成功')
            }

            router.push('/admin')
          } catch (error) {
            console.error('保存失败:', error)
            ElMessage.error(isEdit.value ? '更新失败' : '创建失败')
          } finally {
            submitting.value = false
          }
        }
      })
    }

    const loadPromotion = async () => {
      if (isEdit.value) {
        loading.value = true
        try {
          const promotions = store.getters['promotions/allPromotions']
          const promotion = promotions.find(p => p.id === parseInt(route.params.id))
          
          if (promotion) {
            form.name = promotion.name
            form.discountType = promotion.discountType
            form.discountValue = promotion.discountValue || 0.9
            form.fullAmount = promotion.fullAmount
            form.reduceAmount = promotion.reduceAmount
            form.applicableProductIds = promotion.applicableProductIds
            form.startTime = promotion.startTime
            form.endTime = promotion.endTime
            form.status = promotion.status || 'draft'
            form.priority = promotion.priority || 999
            form.stackingType = promotion.stackingType || 'none'
          }
        } catch (error) {
          console.error('加载活动数据失败:', error)
        } finally {
          loading.value = false
        }
      }
    }

    onMounted(() => {
      store.dispatch('products/fetchProducts')
      if (isEdit.value) {
        store.dispatch('promotions/fetchPromotions').then(() => {
          loadPromotion()
        })
      }
    })

    return {
      formRef,
      loading,
      submitting,
      isEdit,
      products,
      form,
      rules,
      formatDiscount,
      disabledStartDate,
      disabledEndDate,
      selectAllProducts,
      clearProducts,
      handleBack,
      handleSubmit
    }
  }
}
</script>

<style scoped>
.promotion-form {
  max-width: 900px;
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

.form-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  padding: 20px 40px;
}

.radio-label {
  font-weight: 500;
  color: #303133;
}

.radio-desc {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

.divider-text {
  font-weight: 600;
  color: #303133;
}

.discount-input-group {
  display: flex;
  align-items: center;
  gap: 20px;
}

.discount-number {
  width: 120px;
}

.discount-unit {
  font-size: 16px;
  color: #606266;
}

.discount-preview {
  margin-top: 12px;
  padding: 10px 16px;
  background-color: #fdf6ec;
  border-radius: 6px;
  font-size: 14px;
  color: #e6a23c;
}

.full-reduction-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.label-text {
  font-size: 16px;
  color: #606266;
}

.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: #909399;
}

.product-checkboxes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  max-height: 300px;
  overflow-y: auto;
  padding: 12px;
  background-color: #fafafa;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.product-item {
  padding: 12px;
  background-color: #fff;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  transition: all 0.2s;
}

.product-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.product-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  width: 100%;
  gap: 12px;
}

.product-name-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

.product-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-desc {
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-price-section {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
}

.product-price-label {
  font-size: 11px;
  color: #909399;
}

.product-price {
  color: #f56c6c;
  font-weight: 700;
  font-size: 16px;
}

.product-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.selected-count {
  margin-left: auto;
  font-size: 14px;
  color: #909399;
}

.form-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.form-actions .el-button {
  min-width: 120px;
}
</style>

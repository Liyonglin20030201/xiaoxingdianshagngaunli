<template>
  <div class="product-display">
    <div class="page-header">
      <h2>商品展示</h2>
      <div class="promotion-banner" v-if="activePromotions.length > 0">
        <el-icon class="promotion-icon"><Promotion /></el-icon>
        <span class="promotion-text">当前有 {{ activePromotions.length }} 个活动正在进行中</span>
      </div>
    </div>

    <div class="active-promotions" v-if="activePromotions.length > 0">
      <h3>
        <el-icon><Promotion /></el-icon>
        限时优惠
      </h3>
      <div class="promotion-cards">
        <el-card
          v-for="promotion in activePromotions"
          :key="promotion.id"
          class="promotion-card"
          :class="'type-' + promotion.discountType"
        >
          <div class="promotion-badge">
            {{ promotion.discountType === 'discount' ? '打折' : '满减' }}
          </div>
          <div class="promotion-content">
            <h4>{{ promotion.name }}</h4>
            <div class="promotion-discount">
              <template v-if="promotion.discountType === 'discount'">
                <span class="big-number">{{ (promotion.discountValue * 10).toFixed(1) }}</span>
                <span class="small-text">折</span>
              </template>
              <template v-else>
                <span class="small-text">满</span>
                <span class="big-number">{{ promotion.fullAmount }}</span>
                <span class="small-text">减</span>
                <span class="big-number">{{ promotion.reduceAmount }}</span>
              </template>
            </div>
            <div class="promotion-time">
              <el-icon><Timer /></el-icon>
              截止时间: {{ formatTime(promotion.endTime) }}
            </div>
            <div class="promotion-meta">
              <el-tag size="small" type="info">优先级: {{ promotion.priority }}</el-tag>
              <el-tag size="small" type="warning">{{ promotion.stackingType === 'none' ? '不允许叠加' : '取最优' }}</el-tag>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <el-skeleton :loading="loading" animated>
      <template #default>
        <div class="products-grid">
          <div
            v-for="product in products"
            :key="product.id"
            class="product-item-wrapper"
          >
            <el-card class="product-card" :class="{ 'has-promotion': getProductPromotion(product) }">
              <template #header v-if="getProductPromotion(product)">
                <div class="promotion-tag">
                  <el-tag :type="getProductPromotion(product).discountType === 'discount' ? 'primary' : 'danger'" effect="dark">
                    <span v-if="getProductPromotion(product).discountType === 'discount'">
                      {{ (getProductPromotion(product).discountValue * 10).toFixed(1) }}折
                    </span>
                    <span v-else>
                      满{{ getProductPromotion(product).fullAmount }}减{{ getProductPromotion(product).reduceAmount }}
                    </span>
                  </el-tag>
                  <el-tag v-if="getProductPromotions(product).length > 1" size="small" type="warning" effect="plain" class="multi-promo-tag">
                    共{{ getProductPromotions(product).length }}个活动
                  </el-tag>
                </div>
              </template>

              <div class="product-image">
                <img :src="product.image" :alt="product.name" />
              </div>

              <div class="product-info">
                <h3 class="product-name">{{ product.name }}</h3>
                <p class="product-desc">{{ product.description }}</p>
                
                <div class="price-section">
                  <div class="original-price" v-if="getProductPromotion(product)">
                    原价: <span class="line-through">¥{{ product.price.toFixed(2) }}</span>
                  </div>
                  <div class="promotion-price">
                    <template v-if="getProductPromotion(product)">
                      <span class="price-label">促销价:</span>
                      <span class="price-value">¥{{ calculatePromotionPrice(product).toFixed(2) }}</span>
                      <span class="price-save">
                        省 ¥{{ (product.price - calculatePromotionPrice(product)).toFixed(2) }}
                      </span>
                    </template>
                    <template v-else>
                      <span class="price-value">¥{{ product.price.toFixed(2) }}</span>
                    </template>
                  </div>
                </div>

                <div class="promotion-detail" v-if="getProductPromotion(product)">
                  <el-icon><InfoFilled /></el-icon>
                  <span>参加活动: {{ getProductPromotion(product).name }}</span>
                </div>
              </div>

              <div class="product-actions">
                <el-button 
                  type="primary" 
                  :disabled="!getProductPromotion(product)"
                  @click="handleProductClick(product)"
                >
                  <el-icon v-if="getProductPromotion(product)"><ShoppingCart /></el-icon>
                  {{ getProductPromotion(product) ? '立即购买' : '暂未开售' }}
                </el-button>
              </div>
            </el-card>
          </div>
        </div>

        <el-empty
          v-if="!loading && products.length === 0"
          description="暂无商品"
        />
      </template>
    </el-skeleton>
  </div>
</template>

<script>
import { computed, onMounted, ref, watch, nextTick } from 'vue'
import { useStore } from 'vuex'
import { 
  Promotion, 
  Timer, 
  InfoFilled, 
  ShoppingCart 
} from '@element-plus/icons-vue'

export default {
  name: 'ProductDisplay',
  components: { Promotion, Timer, InfoFilled, ShoppingCart },
  setup() {
    const store = useStore()
    const sessionId = ref(`session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
    const impressionLogged = ref(new Set())

    const products = computed(() => store.getters['products/allProducts'])
    const activePromotions = computed(() => store.getters['promotions/activePromotions'])
    const loading = computed(() => 
      store.getters['products/productsLoading'] || 
      store.getters['promotions/promotionsLoading']
    )

    const getProductPromotions = (product) => {
      return activePromotions.value.filter(promo => 
        promo.applicableProductIds.includes(product.id)
      )
    }

    const calculateSinglePromotionPrice = (product, promotion) => {
      if (promotion.discountType === 'discount') {
        const price = product.price * promotion.discountValue
        return Math.max(0, price)
      } else {
        if (product.price >= promotion.fullAmount) {
          const price = product.price - promotion.reduceAmount
          return Math.max(0, price)
        }
        return product.price
      }
    }

    const getProductPromotion = (product) => {
      const applicablePromotions = getProductPromotions(product)
      
      if (applicablePromotions.length === 0) return null
      
      if (applicablePromotions.length === 1) {
        return applicablePromotions[0]
      }
      
      const hasBestOnlyPromotions = applicablePromotions.some(p => p.stackingType === 'bestOnly')
      
      if (hasBestOnlyPromotions) {
        const bestOnlyPromotions = applicablePromotions.filter(p => p.stackingType === 'bestOnly')
        bestOnlyPromotions.sort((a, b) => {
          const priceA = calculateSinglePromotionPrice(product, a)
          const priceB = calculateSinglePromotionPrice(product, b)
          return priceA - priceB
        })
        return bestOnlyPromotions[0]
      }
      
      applicablePromotions.sort((a, b) => {
        return a.priority - b.priority
      })
      
      return applicablePromotions[0]
    }

    const calculatePromotionPrice = (product) => {
      const promotion = getProductPromotion(product)
      if (!promotion) return product.price

      if (promotion.discountType === 'discount') {
        const price = product.price * promotion.discountValue
        return Math.max(0, price)
      } else {
        if (product.price >= promotion.fullAmount) {
          const price = product.price - promotion.reduceAmount
          return Math.max(0, price)
        }
        return product.price
      }
    }

    const logImpressionsForProducts = () => {
      products.value.forEach(product => {
        const promotion = getProductPromotion(product)
        if (promotion && !impressionLogged.value.has(`${product.id}_impression`)) {
          impressionLogged.value.add(`${product.id}_impression`)
          store.dispatch('eventLogs/logImpression', {
            promotionId: promotion.id,
            productId: product.id,
            sessionId: sessionId.value
          })
        }
      })
    }

    const handleProductClick = (product) => {
      const promotion = getProductPromotion(product)
      if (promotion) {
        store.dispatch('eventLogs/logClick', {
          promotionId: promotion.id,
          productId: product.id,
          sessionId: sessionId.value
        })
      }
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

    watch(loading, (newVal, oldVal) => {
      if (oldVal === true && newVal === false) {
        nextTick(() => {
          logImpressionsForProducts()
        })
      }
    })

    onMounted(() => {
      store.dispatch('products/fetchProducts')
      store.dispatch('promotions/fetchPromotions')
    })

    return {
      products,
      activePromotions,
      loading,
      getProductPromotions,
      getProductPromotion,
      calculatePromotionPrice,
      handleProductClick,
      formatTime
    }
  }
}
</script>

<style scoped>
.product-display {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.promotion-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ff8e53 100%);
  border-radius: 20px;
  color: #fff;
  font-size: 14px;
}

.promotion-icon {
  font-size: 18px;
}

.active-promotions {
  margin-bottom: 32px;
}

.active-promotions h3 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.active-promotions h3 .el-icon {
  color: #f56c6c;
}

.promotion-cards {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding-bottom: 8px;
}

.promotion-card {
  min-width: 280px;
  border: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.promotion-card.type-discount {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.promotion-card.type-fullReduction {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.promotion-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.promotion-content {
  padding: 20px;
  color: #fff;
}

.promotion-content h4 {
  font-size: 16px;
  font-weight: 500;
  margin: 0 0 12px 0;
  opacity: 0.95;
}

.promotion-discount {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-bottom: 8px;
}

.big-number {
  font-size: 36px;
  font-weight: 700;
  line-height: 1;
}

.small-text {
  font-size: 16px;
  font-weight: 500;
}

.promotion-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  opacity: 0.8;
  margin-bottom: 12px;
}

.promotion-meta {
  display: flex;
  gap: 8px;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}

.product-card {
  border-radius: 12px;
  border: 1px solid #ebeef5;
  transition: all 0.3s ease;
  overflow: hidden;
}

.product-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  transform: translateY(-4px);
}

.product-card.has-promotion {
  border-color: #f56c6c;
}

.promotion-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  gap: 6px;
  align-items: center;
}

.multi-promo-tag {
  margin-left: 4px;
}

.product-image {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  overflow: hidden;
}

.product-image img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.3s ease;
}

.product-card:hover .product-image img {
  transform: scale(1.05);
}

.product-info {
  padding: 16px;
}

.product-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 8px 0;
  line-height: 1.4;
  height: 2.8em;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-desc {
  font-size: 12px;
  color: #909399;
  margin: 0 0 12px 0;
  line-height: 1.5;
  height: 1.5em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.price-section {
  margin-bottom: 12px;
}

.original-price {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.line-through {
  text-decoration: line-through;
}

.promotion-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.price-label {
  font-size: 12px;
  color: #606266;
}

.price-value {
  font-size: 24px;
  font-weight: 700;
  color: #f56c6c;
}

.price-save {
  font-size: 12px;
  color: #67c23a;
  background: #f0f9eb;
  padding: 2px 8px;
  border-radius: 4px;
}

.promotion-detail {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #e6a23c;
  padding: 8px 12px;
  background: #fdf6ec;
  border-radius: 6px;
  margin-top: 8px;
}

.product-actions {
  padding: 0 16px 16px;
}

.product-actions .el-button {
  width: 100%;
  border-radius: 8px;
  height: 40px;
}
</style>

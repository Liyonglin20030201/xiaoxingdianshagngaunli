import { createRouter, createWebHistory } from 'vue-router'
import PromotionList from '../views/PromotionList.vue'
import PromotionForm from '../views/PromotionForm.vue'
import ProductDisplay from '../views/ProductDisplay.vue'

const routes = [
  {
    path: '/',
    name: 'ProductDisplay',
    component: ProductDisplay,
    meta: { title: '商品展示' }
  },
  {
    path: '/admin',
    name: 'PromotionList',
    component: PromotionList,
    meta: { title: '活动管理' }
  },
  {
    path: '/admin/create',
    name: 'CreatePromotion',
    component: PromotionForm,
    meta: { title: '创建活动' }
  },
  {
    path: '/admin/edit/:id',
    name: 'EditPromotion',
    component: PromotionForm,
    meta: { title: '编辑活动' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title || '促销活动配置平台'
  next()
})

export default router

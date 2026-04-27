import axios from 'axios'

const PROMOTION_STATUSES = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  TAKEN_DOWN: 'takenDown',
  HISTORICAL: 'historical'
}

const STACKING_TYPES = {
  NONE: 'none',
  BEST_ONLY: 'bestOnly'
}

const state = {
  promotions: [],
  loading: false
}

const getNowTimestamp = () => {
  return Date.now()
}

const isTimeInRange = (promotion) => {
  const now = getNowTimestamp()
  const startTime = new Date(promotion.startTime).getTime()
  const endTime = new Date(promotion.endTime).getTime()
  return startTime <= now && endTime >= now
}

const isTimeUpcoming = (promotion) => {
  const now = getNowTimestamp()
  const startTime = new Date(promotion.startTime).getTime()
  return startTime > now
}

const isTimeHistorical = (promotion) => {
  const now = getNowTimestamp()
  const endTime = new Date(promotion.endTime).getTime()
  return endTime < now
}

const getPromotionStatusInfo = (promotion) => {
  const status = promotion.status || PROMOTION_STATUSES.DRAFT
  
  let computedStatus = status
  let isActive = false
  let isUpcoming = false
  let isHistorical = false
  
  if (status === PROMOTION_STATUSES.PUBLISHED) {
    if (isTimeInRange(promotion)) {
      isActive = true
    } else if (isTimeUpcoming(promotion)) {
      isUpcoming = true
    } else if (isTimeHistorical(promotion)) {
      computedStatus = PROMOTION_STATUSES.HISTORICAL
      isHistorical = true
    }
  } else if (status === PROMOTION_STATUSES.HISTORICAL) {
    isHistorical = true
  } else if (status === PROMOTION_STATUSES.DRAFT) {
    if (isTimeHistorical(promotion)) {
      computedStatus = PROMOTION_STATUSES.HISTORICAL
      isHistorical = true
    }
  }
  
  return {
    status: computedStatus,
    isActive,
    isUpcoming,
    isHistorical,
    isTakenDown: status === PROMOTION_STATUSES.TAKEN_DOWN,
    isDraft: status === PROMOTION_STATUSES.DRAFT && computedStatus === PROMOTION_STATUSES.DRAFT
  }
}

const getters = {
  allPromotions: (state) => {
    return state.promotions
      .sort((a, b) => (a.priority || 999) - (b.priority || 999))
      .map(promotion => ({
        ...promotion,
        ...getPromotionStatusInfo(promotion),
        priority: promotion.priority || 999,
        stackingType: promotion.stackingType || STACKING_TYPES.NONE
      }))
  },
  promotionsLoading: (state) => state.loading,
  
  activePromotions: (state) => {
    return state.promotions
      .filter(promo => {
        const statusInfo = getPromotionStatusInfo(promo)
        return promo.status === PROMOTION_STATUSES.PUBLISHED && statusInfo.isActive
      })
      .sort((a, b) => (a.priority || 999) - (b.priority || 999))
      .map(p => ({
        ...p,
        priority: p.priority || 999,
        stackingType: p.stackingType || STACKING_TYPES.NONE
      }))
  },
  
  historicalPromotions: (state) => {
    return state.promotions
      .filter(promo => {
        const statusInfo = getPromotionStatusInfo(promo)
        return statusInfo.isHistorical
      })
      .map(p => ({ ...p, ...getPromotionStatusInfo(p) }))
  },
  
  promotionStatuses: () => PROMOTION_STATUSES,
  stackingTypes: () => STACKING_TYPES
}

const mutations = {
  SET_PROMOTIONS(state, promotions) {
    state.promotions = promotions
  },
  ADD_PROMOTION(state, promotion) {
    state.promotions.push(promotion)
  },
  UPDATE_PROMOTION(state, updatedPromotion) {
    const index = state.promotions.findIndex(p => p.id === updatedPromotion.id)
    if (index !== -1) {
      state.promotions.splice(index, 1, updatedPromotion)
    }
  },
  DELETE_PROMOTION(state, id) {
    const index = state.promotions.findIndex(p => p.id === id)
    if (index !== -1) {
      state.promotions.splice(index, 1)
    }
  },
  SET_LOADING(state, loading) {
    state.loading = loading
  }
}

const actions = {
  async fetchPromotions({ commit }) {
    commit('SET_LOADING', true)
    try {
      const response = await axios.get('/api/promotions')
      commit('SET_PROMOTIONS', response.data)
    } catch (error) {
      console.error('获取促销活动列表失败:', error)
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async createPromotion({ commit }, promotion) {
    try {
      const newPromotion = {
        ...promotion,
        status: promotion.status || PROMOTION_STATUSES.DRAFT,
        priority: promotion.priority || 999,
        stackingType: promotion.stackingType || STACKING_TYPES.NONE,
        createdAt: new Date().toISOString()
      }
      const response = await axios.post('/api/promotions', newPromotion)
      commit('ADD_PROMOTION', response.data)
      return response.data
    } catch (error) {
      console.error('创建促销活动失败:', error)
      throw error
    }
  },
  
  async updatePromotion({ commit }, promotion) {
    try {
      const updatedPromotion = {
        ...promotion,
        priority: promotion.priority || 999,
        stackingType: promotion.stackingType || STACKING_TYPES.NONE
      }
      const response = await axios.put(`/api/promotions/${promotion.id}`, updatedPromotion)
      commit('UPDATE_PROMOTION', response.data)
      return response.data
    } catch (error) {
      console.error('更新促销活动失败:', error)
      throw error
    }
  },
  
  async deletePromotion({ commit }, id) {
    try {
      await axios.delete(`/api/promotions/${id}`)
      commit('DELETE_PROMOTION', id)
    } catch (error) {
      console.error('删除促销活动失败:', error)
      throw error
    }
  },
  
  async publishPromotion({ commit, state }, id) {
    try {
      const promotion = state.promotions.find(p => p.id === id)
      if (promotion) {
        const updatedPromotion = { ...promotion, status: PROMOTION_STATUSES.PUBLISHED }
        const response = await axios.put(`/api/promotions/${id}`, updatedPromotion)
        commit('UPDATE_PROMOTION', response.data)
        return response.data
      }
    } catch (error) {
      console.error('发布促销活动失败:', error)
      throw error
    }
  },
  
  async takeDownPromotion({ commit, state }, id) {
    try {
      const promotion = state.promotions.find(p => p.id === id)
      if (promotion) {
        const updatedPromotion = { ...promotion, status: PROMOTION_STATUSES.TAKEN_DOWN }
        const response = await axios.put(`/api/promotions/${id}`, updatedPromotion)
        commit('UPDATE_PROMOTION', response.data)
        return response.data
      }
    } catch (error) {
      console.error('下架促销活动失败:', error)
      throw error
    }
  },
  
  async copyPromotion({ dispatch, state }, id) {
    try {
      const promotion = state.promotions.find(p => p.id === id)
      if (promotion) {
        const newPromotion = {
          ...promotion,
          id: undefined,
          name: `${promotion.name} (副本)`,
          status: PROMOTION_STATUSES.DRAFT,
          createdAt: new Date().toISOString()
        }
        return await dispatch('createPromotion', newPromotion)
      }
    } catch (error) {
      console.error('复制促销活动失败:', error)
      throw error
    }
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}

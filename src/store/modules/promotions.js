import axios from 'axios'

const state = {
  promotions: [],
  loading: false
}

const getNowTimestamp = () => {
  return Date.now()
}

const isPromotionHistorical = (promotion) => {
  const now = getNowTimestamp()
  const endTime = new Date(promotion.endTime).getTime()
  return endTime < now
}

const isPromotionActive = (promotion) => {
  if (!promotion.isPublished) return false
  const now = getNowTimestamp()
  const startTime = new Date(promotion.startTime).getTime()
  const endTime = new Date(promotion.endTime).getTime()
  return startTime <= now && endTime >= now
}

const isPromotionUpcoming = (promotion) => {
  if (promotion.isPublished) {
    const now = getNowTimestamp()
    const startTime = new Date(promotion.startTime).getTime()
    return startTime > now
  }
  return false
}

const getPromotionStatus = (promotion) => {
  if (isPromotionHistorical(promotion)) {
    return 'historical'
  }
  if (isPromotionActive(promotion)) {
    return 'active'
  }
  if (isPromotionUpcoming(promotion)) {
    return 'upcoming'
  }
  return 'draft'
}

const getters = {
  allPromotions: (state) => {
    return state.promotions.map(promotion => ({
      ...promotion,
      isHistorical: isPromotionHistorical(promotion),
      isActive: isPromotionActive(promotion),
      isUpcoming: isPromotionUpcoming(promotion),
      status: getPromotionStatus(promotion)
    }))
  },
  promotionsLoading: (state) => state.loading,
  activePromotions: (state) => {
    return state.promotions
      .map(p => ({ ...p, isHistorical: isPromotionHistorical(p) }))
      .filter(promo => isPromotionActive(promo))
  },
  historicalPromotions: (state) => {
    return state.promotions
      .map(p => ({ ...p, isHistorical: isPromotionHistorical(p) }))
      .filter(promo => isPromotionHistorical(promo))
  },
  isPromotionHistorical: () => (promotion) => {
    return isPromotionHistorical(promotion)
  }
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
      const response = await axios.post('/api/promotions', promotion)
      commit('ADD_PROMOTION', response.data)
      return response.data
    } catch (error) {
      console.error('创建促销活动失败:', error)
      throw error
    }
  },
  async updatePromotion({ commit }, promotion) {
    try {
      const response = await axios.put(`/api/promotions/${promotion.id}`, promotion)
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
        const updatedPromotion = { ...promotion, isPublished: true }
        const response = await axios.put(`/api/promotions/${id}`, updatedPromotion)
        commit('UPDATE_PROMOTION', response.data)
        return response.data
      }
    } catch (error) {
      console.error('发布促销活动失败:', error)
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

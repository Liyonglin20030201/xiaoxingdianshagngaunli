import axios from 'axios'

const EVENT_TYPES = {
  IMPRESSION: 'impression',
  CLICK: 'click'
}

const state = {
  eventLogs: [],
  loading: false
}

const getters = {
  allEventLogs: (state) => state.eventLogs,
  eventLogsLoading: (state) => state.loading,
  
  eventStatsByPromotion: (state) => {
    const stats = {}
    
    state.eventLogs.forEach(event => {
      if (!stats[event.promotionId]) {
        stats[event.promotionId] = {
          promotionId: event.promotionId,
          impressions: 0,
          clicks: 0,
          productStats: {}
        }
      }
      
      if (!stats[event.promotionId].productStats[event.productId]) {
        stats[event.promotionId].productStats[event.productId] = {
          productId: event.productId,
          impressions: 0,
          clicks: 0
        }
      }
      
      if (event.eventType === EVENT_TYPES.IMPRESSION) {
        stats[event.promotionId].impressions++
        stats[event.promotionId].productStats[event.productId].impressions++
      } else if (event.eventType === EVENT_TYPES.CLICK) {
        stats[event.promotionId].clicks++
        stats[event.promotionId].productStats[event.productId].clicks++
      }
    })
    
    return stats
  },
  
  eventTypes: () => EVENT_TYPES
}

const mutations = {
  SET_EVENT_LOGS(state, eventLogs) {
    state.eventLogs = eventLogs
  },
  ADD_EVENT_LOG(state, eventLog) {
    state.eventLogs.push(eventLog)
  },
  SET_LOADING(state, loading) {
    state.loading = loading
  }
}

const actions = {
  async fetchEventLogs({ commit }) {
    commit('SET_LOADING', true)
    try {
      const response = await axios.get('/api/eventLogs')
      commit('SET_EVENT_LOGS', response.data)
    } catch (error) {
      console.error('获取事件日志失败:', error)
    } finally {
      commit('SET_LOADING', false)
    }
  },
  
  async logEvent({ commit, state }, eventData) {
    try {
      const newEvent = {
        ...eventData,
        timestamp: new Date().toISOString()
      }
      const response = await axios.post('/api/eventLogs', newEvent)
      commit('ADD_EVENT_LOG', response.data)
      return response.data
    } catch (error) {
      console.error('记录事件失败:', error)
      throw error
    }
  },
  
  async logImpression({ dispatch }, { promotionId, productId, sessionId }) {
    return await dispatch('logEvent', {
      promotionId,
      productId,
      eventType: EVENT_TYPES.IMPRESSION,
      sessionId: sessionId || `session_${Date.now()}`
    })
  },
  
  async logClick({ dispatch }, { promotionId, productId, sessionId }) {
    return await dispatch('logEvent', {
      promotionId,
      productId,
      eventType: EVENT_TYPES.CLICK,
      sessionId: sessionId || `session_${Date.now()}`
    })
  }
}

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
}

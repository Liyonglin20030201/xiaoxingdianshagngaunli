import axios from 'axios'

const state = {
  products: [],
  loading: false
}

const getters = {
  allProducts: (state) => state.products,
  productsLoading: (state) => state.loading
}

const mutations = {
  SET_PRODUCTS(state, products) {
    state.products = products
  },
  SET_LOADING(state, loading) {
    state.loading = loading
  }
}

const actions = {
  async fetchProducts({ commit }) {
    commit('SET_LOADING', true)
    try {
      const response = await axios.get('/api/products')
      commit('SET_PRODUCTS', response.data)
    } catch (error) {
      console.error('获取商品列表失败:', error)
    } finally {
      commit('SET_LOADING', false)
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

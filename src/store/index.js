import { createStore } from 'vuex'
import products from './modules/products'
import promotions from './modules/promotions'

export default createStore({
  modules: {
    products,
    promotions
  }
})

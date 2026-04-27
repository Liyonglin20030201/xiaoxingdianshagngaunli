import { createStore } from 'vuex'
import products from './modules/products'
import promotions from './modules/promotions'
import eventLogs from './modules/eventLogs'

export default createStore({
  modules: {
    products,
    promotions,
    eventLogs
  }
})

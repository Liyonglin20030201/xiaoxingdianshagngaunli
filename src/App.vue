<template>
  <div id="app">
    <el-container>
      <el-header class="header">
        <h1>电商促销活动配置平台</h1>
        <el-menu
          :default-active="activeMenu"
          class="menu"
          mode="horizontal"
          router
        >
          <el-menu-item index="/">
            <template #title>商品展示</template>
          </el-menu-item>
          <el-menu-item index="/admin">
            <template #title>活动管理</template>
          </el-menu-item>
        </el-menu>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </div>
</template>

<script>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

export default {
  name: 'App',
  setup() {
    const route = useRoute()
    
    const activeMenu = computed(() => {
      return route.path
    })
    
    return {
      activeMenu
    }
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#app {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
    'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  min-height: 100vh;
  background-color: #f5f7fa;
}

.el-container {
  min-height: 100vh;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.header h1 {
  color: #fff;
  font-size: 20px;
  font-weight: 500;
}

.menu {
  background-color: transparent;
  border-bottom: none;
}

.menu .el-menu-item {
  color: rgba(255, 255, 255, 0.9);
  border-bottom: none;
}

.menu .el-menu-item:hover,
.menu .el-menu-item.is-active {
  background-color: rgba(255, 255, 255, 0.15);
  color: #fff;
  border-bottom: none;
}

.main {
  padding: 20px;
}
</style>

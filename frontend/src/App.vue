<template>
  <div id="app">
    <!-- Toast消息提示 -->
    <transition name="fade">
      <div v-if="toast.show" :class="['toast', `toast-${toast.type}`]">
        {{ toast.message }}
      </div>
    </transition>
    
    <!-- 主路由视图 -->
    <router-view />
  </div>
</template>

<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToastStore } from './stores/toast'

const route = useRoute()
const toastStore = useToastStore()

// 监听路由变化，检查权限
watch(
  () => route.path,
  (newPath) => {
    // 需要登录的页面
    const protectedRoutes = ['/articles/create', '/articles/edit', '/profile']
    const isProtected = protectedRoutes.some(route => newPath.startsWith(route))
    
    if (isProtected && !toastStore.isLoggedIn) {
      toastStore.setToast('请先登录', 'error')
      setTimeout(() => {
        window.location.href = '/login'
      }, 1000)
    }
  },
  { immediate: true }
)
</script>

<script>
export default {
  computed: {
    toast() {
      return {
        show: this.$pinia.state.value.toast.show,
        message: this.$pinia.state.value.toast.message,
        type: this.$pinia.state.value.toast.type
      }
    }
  }
}
</script>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

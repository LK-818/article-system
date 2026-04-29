import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import router from '../router'

// 创建axios实例
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    const token = authStore.token
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    const res = response.data
    
    if (res.code === 200) {
      return res
    }
    
    // 业务错误
    const toastStore = useToastStore()
    toastStore.setToast(res.message || '请求失败', 'error')
    
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  (error) => {
    const toastStore = useToastStore()
    const authStore = useAuthStore()
    
    let message = '网络错误'
    
    if (error.response) {
      switch (error.response.status) {
        case 401:
          message = '登录已过期，请重新登录'
          // 清除登录状态
          authStore.logout()
          // 跳转到登录页
          router.push({ name: 'Login' })
          break
        case 403:
          message = '没有权限执行此操作'
          break
        case 404:
          message = '请求的资源不存在'
          break
        case 500:
          message = '服务器内部错误'
          break
        default:
          message = error.response.data?.message || `请求失败 (${error.response.status})`
      }
    } else if (error.request) {
      message = '网络连接失败，请检查网络'
    }
    
    toastStore.setToast(message, 'error')
    
    return Promise.reject(error)
  }
)

export default request

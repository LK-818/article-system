<template>
  <div class="login-container">
    <div class="login-box">
      <h2>注册</h2>
      <form @submit.prevent="handleRegister">
        <div class="form-group">
          <label for="username">用户名</label>
          <input
            type="text"
            id="username"
            v-model="form.username"
            class="form-control"
            placeholder="请输入用户名（3-20个字符）"
            required
          />
          <div v-if="errors.username" class="error-message">{{ errors.username }}</div>
        </div>
        <div class="form-group">
          <label for="email">邮箱</label>
          <input
            type="email"
            id="email"
            v-model="form.email"
            class="form-control"
            placeholder="请输入邮箱地址"
            required
          />
          <div v-if="errors.email" class="error-message">{{ errors.email }}</div>
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input
            type="password"
            id="password"
            v-model="form.password"
            class="form-control"
            placeholder="请输入密码（至少6个字符）"
            required
          />
          <div v-if="errors.password" class="error-message">{{ errors.password }}</div>
        </div>
        <div class="form-group">
          <label for="confirmPassword">确认密码</label>
          <input
            type="password"
            id="confirmPassword"
            v-model="form.confirmPassword"
            class="form-control"
            placeholder="请再次输入密码"
            required
          />
          <div v-if="errors.confirmPassword" class="error-message">{{ errors.confirmPassword }}</div>
        </div>
        <button type="submit" class="btn btn-primary" :disabled="loading">
          <span v-if="loading" class="loading"></span>
          <span v-else>注册</span>
        </button>
      </form>
      <div class="switch">
        已有账号？<router-link to="/login">立即登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const form = ref({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const loading = ref(false)

function validateForm() {
  let isValid = true

  // 重置错误
  errors.username = ''
  errors.email = ''
  errors.password = ''
  errors.confirmPassword = ''

  // 用户名验证
  if (!form.value.username) {
    errors.username = '用户名不能为空'
    isValid = false
  } else if (form.value.username.length < 3 || form.value.username.length > 20) {
    errors.username = '用户名长度为3-20个字符'
    isValid = false
  }

  // 邮箱验证
  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/
  if (!form.value.email) {
    errors.email = '邮箱不能为空'
    isValid = false
  } else if (!emailRegex.test(form.value.email)) {
    errors.email = '请输入有效的邮箱地址'
    isValid = false
  }

  // 密码验证
  if (!form.value.password) {
    errors.password = '密码不能为空'
    isValid = false
  } else if (form.value.password.length < 6) {
    errors.password = '密码至少6个字符'
    isValid = false
  }

  // 确认密码验证
  if (!form.value.confirmPassword) {
    errors.confirmPassword = '请确认密码'
    isValid = false
  } else if (form.value.password !== form.value.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
    isValid = false
  }

  return isValid
}

async function handleRegister() {
  if (!validateForm()) {
    return
  }

  loading.value = true

  const result = await authStore.register({
    username: form.value.username,
    email: form.value.email,
    password: form.value.password
  })

  loading.value = false

  if (result.success) {
    toastStore.setToast('注册成功', 'success')
    router.push('/articles')
  } else {
    toastStore.setToast(result.message, 'error')
  }
}
</script>

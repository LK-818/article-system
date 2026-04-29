<template>
  <div>
    <!-- 头部导航 -->
    <header class="header">
      <div class="header-content">
        <router-link to="/articles" class="logo">文章管理系统</router-link>
        <nav class="nav">
          <router-link to="/articles">文章列表</router-link>
          <template v-if="authStore.isLoggedIn">
            <router-link to="/articles/create">发布文章</router-link>
            <div class="user-info">
              <span class="username">{{ authStore.currentUser?.username }}</span>
              <button class="btn btn-default btn-small" @click="handleLogout">退出登录</button>
            </div>
          </template>
          <template v-else>
            <router-link to="/login">登录</router-link>
            <router-link to="/register">注册</router-link>
          </template>
        </nav>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="main-content container">
      <div class="card">
        <div class="card-body">
          <template v-if="loading">
            <div style="text-align: center; padding: 40px;">
              <div class="loading"></div>
              <p style="margin-top: 10px; color: #909399;">加载中...</p>
            </div>
          </template>

          <template v-else-if="error">
            <div class="empty-state">
              <div class="icon">😔</div>
              <p>{{ error }}</p>
              <router-link to="/articles" class="btn btn-primary">返回列表</router-link>
            </div>
          </template>

          <template v-else>
            <!-- 返回按钮 -->
            <div style="margin-bottom: 20px;">
              <router-link to="/articles" class="btn btn-default">
                ← 返回列表
              </router-link>
            </div>

            <!-- 文章详情 -->
            <div class="article-detail">
              <h1>{{ article.title }}</h1>
              
              <div class="article-meta">
                <span>作者：{{ article.author?.username || '-' }}</span>
                <span>分类：{{ article.category?.name || '-' }}</span>
                <span>状态：
                  <span :class="['tag', article.status === 'published' ? 'tag-success' : 'tag-warning']">
                    {{ article.status === 'published' ? '已发布' : '草稿' }}
                  </span>
                </span>
                <span>浏览：{{ article.views }} 次</span>
                <span>发布时间：{{ article.createdAtFormatted }}</span>
              </div>

              <!-- 标签 -->
              <div v-if="article.tags && article.tags.length > 0" style="margin-bottom: 20px;">
                <span v-for="tag in article.tags" :key="tag" class="tag">
                  {{ tag }}
                </span>
              </div>

              <!-- 文章内容 -->
              <div class="article-content">
                <p>{{ article.content }}</p>
              </div>

              <!-- 操作按钮 -->
              <div v-if="canEditArticle" style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ebeef5;">
                <router-link :to="`/articles/edit/${article._id}`" class="btn btn-primary">
                  编辑文章
                </router-link>
                <button class="btn btn-danger" style="margin-left: 10px;" @click="confirmDelete">
                  删除文章
                </button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import * as articleApi from '../api/article'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const article = ref({})
const loading = ref(false)
const error = ref('')

// 是否可以编辑文章
const canEditArticle = computed(() => {
  if (!authStore.isLoggedIn) return false
  if (authStore.currentUser.role === 'admin') return true
  return article.value.author?._id === authStore.currentUser.id
})

// 获取文章详情
async function fetchArticle() {
  loading.value = true
  error.value = ''
  
  try {
    const response = await articleApi.getArticleById(route.params.id)
    article.value = response.data
  } catch (err) {
    console.error('获取文章详情失败:', err)
    error.value = '文章不存在或已被删除'
  } finally {
    loading.value = false
  }
}

// 确认删除
function confirmDelete() {
  if (confirm(`确定要删除文章「${article.value.title}」吗？`)) {
    deleteArticle()
  }
}

// 删除文章
async function deleteArticle() {
  try {
    await articleApi.deleteArticle(article.value._id)
    toastStore.setToast('删除成功', 'success')
    router.push('/articles')
  } catch (error) {
    console.error('删除文章失败:', error)
  }
}

// 退出登录
function handleLogout() {
  if (confirm('确定要退出登录吗？')) {
    authStore.logout()
    toastStore.setToast('已退出登录', 'success')
    router.push('/login')
  }
}

onMounted(() => {
  fetchArticle()
})
</script>

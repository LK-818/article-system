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
      <div class="page-header">
        <h1>文章列表</h1>
        <router-link v-if="authStore.isLoggedIn" to="/articles/create" class="btn btn-primary">
          + 发布文章
        </router-link>
      </div>

      <!-- 搜索和筛选 -->
      <div class="card">
        <div class="card-body">
          <div class="search-box">
            <div class="form-group">
              <label>关键词</label>
              <input
                type="text"
                v-model="searchParams.keyword"
                class="form-control"
                placeholder="搜索标题、内容或标签"
                @keyup.enter="handleSearch"
              />
            </div>
            <div class="form-group">
              <label>分类</label>
              <select
                v-model="searchParams.category"
                class="form-control"
                @change="handleSearch"
              >
                <option value="">全部分类</option>
                <option
                  v-for="category in categories"
                  :key="category._id"
                  :value="category._id"
                >
                  {{ category.name }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>状态</label>
              <select
                v-model="searchParams.status"
                class="form-control"
                @change="handleSearch"
              >
                <option value="">全部状态</option>
                <option value="published">已发布</option>
                <option value="draft">草稿</option>
              </select>
            </div>
            <button class="btn btn-primary" @click="handleSearch">搜索</button>
            <button class="btn btn-default" @click="resetSearch">重置</button>
          </div>
        </div>
      </div>

      <!-- 文章列表 -->
      <div class="card">
        <div class="card-body">
          <template v-if="loading">
            <div style="text-align: center; padding: 40px;">
              <div class="loading"></div>
              <p style="margin-top: 10px; color: #909399;">加载中...</p>
            </div>
          </template>

          <template v-else-if="articles.length === 0">
            <div class="empty-state">
              <div class="icon">📝</div>
              <p>暂无文章</p>
              <router-link v-if="authStore.isLoggedIn" to="/articles/create" class="btn btn-primary">
                发布第一篇文章
              </router-link>
            </div>
          </template>

          <template v-else>
            <table class="table">
              <thead>
                <tr>
                  <th style="width: 40%;">标题</th>
                  <th style="width: 15%;">分类</th>
                  <th style="width: 15%;">作者</th>
                  <th style="width: 10%;">状态</th>
                  <th style="width: 10%;">浏览量</th>
                  <th style="width: 10%;">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="article in articles" :key="article._id">
                  <td>
                    <router-link
                      :to="`/articles/${article._id}`"
                      style="color: #303133; text-decoration: none;"
                    >
                      {{ article.title }}
                    </router-link>
                  </td>
                  <td>{{ article.category?.name || '-' }}</td>
                  <td>{{ article.author?.username || '-' }}</td>
                  <td>
                    <span :class="['tag', article.status === 'published' ? 'tag-success' : 'tag-warning']">
                      {{ article.status === 'published' ? '已发布' : '草稿' }}
                    </span>
                  </td>
                  <td>{{ article.views }}</td>
                  <td>
                    <template v-if="canEditArticle(article)">
                      <router-link
                        :to="`/articles/edit/${article._id}`"
                        class="btn btn-primary btn-small"
                      >
                        编辑
                      </router-link>
                      <button
                        class="btn btn-danger btn-small"
                        style="margin-left: 5px;"
                        @click="confirmDelete(article)"
                      >
                        删除
                      </button>
                    </template>
                    <template v-else>
                      <span style="color: #909399; font-size: 12px;">-</span>
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- 分页 -->
            <div v-if="pagination.totalPages > 1" class="pagination">
              <button
                class="btn btn-default btn-small"
                :disabled="pagination.page === 1"
                @click="changePage(pagination.page - 1)"
              >
                上一页
              </button>
              <span class="page-info">
                第 {{ pagination.page }} / {{ pagination.totalPages }} 页，共 {{ pagination.total }} 条
              </span>
              <button
                class="btn btn-default btn-small"
                :disabled="pagination.page === pagination.totalPages"
                @click="changePage(pagination.page + 1)"
              >
                下一页
              </button>
            </div>
          </template>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import * as articleApi from '../api/article'
import * as categoryApi from '../api/category'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const articles = ref([])
const categories = ref([])
const loading = ref(false)

const searchParams = reactive({
  keyword: '',
  category: '',
  status: '',
  page: 1,
  pageSize: 10
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0
})

// 是否可以编辑文章
const canEditArticle = (article) => {
  if (!authStore.isLoggedIn) return false
  if (authStore.currentUser.role === 'admin') return true
  return article.author?._id === authStore.currentUser.id
}

// 获取文章列表
async function fetchArticles() {
  loading.value = true
  try {
    const params = {
      page: searchParams.page,
      pageSize: searchParams.pageSize
    }
    
    if (searchParams.keyword) params.keyword = searchParams.keyword
    if (searchParams.category) params.category = searchParams.category
    if (searchParams.status) params.status = searchParams.status

    const response = await articleApi.getArticles(params)
    articles.value = response.data.list
    
    // 更新分页信息
    pagination.page = response.data.pagination.page
    pagination.pageSize = response.data.pagination.pageSize
    pagination.total = response.data.pagination.total
    pagination.totalPages = response.data.pagination.totalPages
  } catch (error) {
    console.error('获取文章列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取分类列表
async function fetchCategories() {
  try {
    const response = await categoryApi.getCategories()
    categories.value = response.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

// 搜索
function handleSearch() {
  searchParams.page = 1
  fetchArticles()
}

// 重置搜索
function resetSearch() {
  searchParams.keyword = ''
  searchParams.category = ''
  searchParams.status = ''
  searchParams.page = 1
  fetchArticles()
}

// 切换页码
function changePage(page) {
  searchParams.page = page
  fetchArticles()
}

// 确认删除
function confirmDelete(article) {
  if (confirm(`确定要删除文章「${article.title}」吗？`)) {
    deleteArticle(article._id)
  }
}

// 删除文章
async function deleteArticle(id) {
  try {
    await articleApi.deleteArticle(id)
    toastStore.setToast('删除成功', 'success')
    fetchArticles()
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
  fetchCategories()
  fetchArticles()
})
</script>

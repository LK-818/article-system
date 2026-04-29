<template>
  <div>
    <!-- 头部导航 -->
    <header class="header">
      <div class="header-content">
        <router-link to="/articles" class="logo">文章管理系统</router-link>
        <nav class="nav">
          <router-link to="/articles">文章列表</router-link>
          <router-link to="/articles/create">发布文章</router-link>
          <div class="user-info">
            <span class="username">{{ authStore.currentUser?.username }}</span>
            <button class="btn btn-default btn-small" @click="handleLogout">退出登录</button>
          </div>
        </nav>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="main-content container">
      <div class="page-header">
        <h1>{{ isEdit ? '编辑文章' : '发布文章' }}</h1>
        <router-link to="/articles" class="btn btn-default">返回列表</router-link>
      </div>

      <div class="card">
        <div class="card-body">
          <form @submit.prevent="handleSubmit">
            <!-- 标题 -->
            <div class="form-group">
              <label for="title">文章标题 <span style="color: #f56c6c;">*</span></label>
              <input
                type="text"
                id="title"
                v-model="form.title"
                class="form-control"
                placeholder="请输入文章标题（最多200个字符）"
                required
              />
              <div v-if="errors.title" class="error-message">{{ errors.title }}</div>
            </div>

            <!-- 分类 -->
            <div class="form-group">
              <label for="category">分类 <span style="color: #f56c6c;">*</span></label>
              <select
                id="category"
                v-model="form.category"
                class="form-control"
                required
              >
                <option value="">请选择分类</option>
                <option
                  v-for="category in categories"
                  :key="category._id"
                  :value="category._id"
                >
                  {{ category.name }}
                </option>
              </select>
              <div v-if="errors.category" class="error-message">{{ errors.category }}</div>
            </div>

            <!-- 摘要 -->
            <div class="form-group">
              <label for="summary">文章摘要</label>
              <textarea
                id="summary"
                v-model="form.summary"
                class="form-control"
                placeholder="请输入文章摘要（最多500个字符，不填则自动从内容截取）"
                rows="2"
              ></textarea>
              <div v-if="errors.summary" class="error-message">{{ errors.summary }}</div>
            </div>

            <!-- 内容 -->
            <div class="form-group">
              <label for="content">文章内容 <span style="color: #f56c6c;">*</span></label>
              <textarea
                id="content"
                v-model="form.content"
                class="form-control"
                placeholder="请输入文章内容"
                rows="15"
                required
              ></textarea>
              <div v-if="errors.content" class="error-message">{{ errors.content }}</div>
            </div>

            <!-- 标签 -->
            <div class="form-group">
              <label for="tags">标签</label>
              <input
                type="text"
                id="tags"
                v-model="form.tags"
                class="form-control"
                placeholder="请输入标签，多个标签用逗号分隔"
              />
              <div style="font-size: 12px; color: #909399; margin-top: 5px;">
                例如：技术,前端,Vue
              </div>
            </div>

            <!-- 封面图片 -->
            <div class="form-group">
              <label for="coverImage">封面图片</label>
              <input
                type="text"
                id="coverImage"
                v-model="form.coverImage"
                class="form-control"
                placeholder="请输入封面图片URL（可选）"
              />
            </div>

            <!-- 状态 -->
            <div class="form-group">
              <label>发布状态</label>
              <div style="margin-top: 8px;">
                <label style="margin-right: 20px; cursor: pointer;">
                  <input
                    type="radio"
                    v-model="form.status"
                    value="draft"
                    style="margin-right: 5px;"
                  />
                  保存为草稿
                </label>
                <label style="cursor: pointer;">
                  <input
                    type="radio"
                    v-model="form.status"
                    value="published"
                    style="margin-right: 5px;"
                  />
                  立即发布
                </label>
              </div>
            </div>

            <!-- 提交按钮 -->
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ebeef5;">
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="loading"
              >
                <span v-if="loading" class="loading"></span>
                <span v-else>{{ isEdit ? '保存修改' : '发布文章' }}</span>
              </button>
              <button
                type="button"
                class="btn btn-default"
                style="margin-left: 10px;"
                @click="handleCancel"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import * as articleApi from '../api/article'
import * as categoryApi from '../api/category'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const isEdit = computed(() => !!route.params.id)
const categories = ref([])
const loading = ref(false)

const form = reactive({
  title: '',
  content: '',
  summary: '',
  category: '',
  tags: '',
  coverImage: '',
  status: 'published'
})

const errors = reactive({
  title: '',
  content: '',
  summary: '',
  category: ''
})

// 获取分类列表
async function fetchCategories() {
  try {
    const response = await categoryApi.getCategories()
    categories.value = response.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

// 获取文章详情（编辑模式）
async function fetchArticle() {
  if (!isEdit.value) return

  try {
    const response = await articleApi.getArticleById(route.params.id)
    const article = response.data

    // 检查权限
    if (!canEditArticle(article)) {
      toastStore.setToast('没有权限编辑此文章', 'error')
      router.push('/articles')
      return
    }

    // 填充表单
    form.title = article.title
    form.content = article.content
    form.summary = article.summary || ''
    form.category = article.category?._id || ''
    form.tags = article.tags?.join(',') || ''
    form.coverImage = article.coverImage || ''
    form.status = article.status
  } catch (error) {
    console.error('获取文章详情失败:', error)
    toastStore.setToast('文章不存在或已被删除', 'error')
    router.push('/articles')
  }
}

// 是否可以编辑文章
function canEditArticle(article) {
  if (authStore.currentUser.role === 'admin') return true
  return article.author?._id === authStore.currentUser.id
}

// 验证表单
function validateForm() {
  let isValid = true

  // 重置错误
  errors.title = ''
  errors.content = ''
  errors.summary = ''
  errors.category = ''

  // 标题验证
  if (!form.title) {
    errors.title = '标题不能为空'
    isValid = false
  } else if (form.title.length > 200) {
    errors.title = '标题最多200个字符'
    isValid = false
  }

  // 内容验证
  if (!form.content) {
    errors.content = '内容不能为空'
    isValid = false
  }

  // 分类验证
  if (!form.category) {
    errors.category = '请选择分类'
    isValid = false
  }

  // 摘要验证
  if (form.summary && form.summary.length > 500) {
    errors.summary = '摘要最多500个字符'
    isValid = false
  }

  return isValid
}

// 提交表单
async function handleSubmit() {
  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    // 准备数据
    const data = {
      title: form.title,
      content: form.content,
      category: form.category,
      status: form.status
    }

    if (form.summary) data.summary = form.summary
    if (form.tags) data.tags = form.tags.split(',').map(tag => tag.trim()).filter(tag => tag)
    if (form.coverImage) data.coverImage = form.coverImage

    if (isEdit.value) {
      // 编辑模式
      await articleApi.updateArticle(route.params.id, data)
      toastStore.setToast('更新成功', 'success')
    } else {
      // 创建模式
      await articleApi.createArticle(data)
      toastStore.setToast('发布成功', 'success')
    }

    router.push('/articles')
  } catch (error) {
    console.error('保存文章失败:', error)
  } finally {
    loading.value = false
  }
}

// 取消
function handleCancel() {
  router.push('/articles')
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
  fetchArticle()
})
</script>

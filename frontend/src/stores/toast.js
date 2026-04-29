import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {
  const show = ref(false)
  const message = ref('')
  const type = ref('info')
  let timer = null

  function setToast(msg, msgType = 'info', duration = 3000) {
    // 清除之前的定时器
    if (timer) {
      clearTimeout(timer)
    }

    message.value = msg
    type.value = msgType
    show.value = true

    // 自动关闭
    timer = setTimeout(() => {
      show.value = false
      message.value = ''
      type.value = 'info'
    }, duration)
  }

  function hideToast() {
    if (timer) {
      clearTimeout(timer)
    }
    show.value = false
    message.value = ''
    type.value = 'info'
  }

  return {
    show,
    message,
    type,
    setToast,
    hideToast
  }
})

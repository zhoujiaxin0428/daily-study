<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTaskStore } from '@/stores/tasks'
import { useMembersStore } from '@/stores/members'
import { useToastStore } from '@/stores/toast'
import ToastStack from '@/components/common/ToastStack.vue'

const router = useRouter()
const auth = useAuthStore()
const tasks = useTaskStore()
const members = useMembersStore()
const toast = useToastStore()

let handlingUnauthorized = false

function handleUnauthorized() {
  if (handlingUnauthorized || !auth.token) return
  handlingUnauthorized = true
  auth.clearSession()
  tasks.clearState()
  members.clear()
  toast.warning('登录已过期，请重新登录')
  router.push({ name: 'login' }).finally(() => {
    window.setTimeout(() => {
      handlingUnauthorized = false
    }, 600)
  })
}

onMounted(() => {
  window.addEventListener('dreamchaser:unauthorized', handleUnauthorized)
})

onBeforeUnmount(() => {
  window.removeEventListener('dreamchaser:unauthorized', handleUnauthorized)
})
</script>

<template>
  <RouterView />
  <ToastStack />
</template>

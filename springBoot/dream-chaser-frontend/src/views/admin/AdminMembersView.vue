<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Search, RefreshCw, ArrowUpDown, X, Loader2, Users } from 'lucide-vue-next'
import MemberDetailDrawer from '@/components/admin/MemberDetailDrawer.vue'
import { useAuthStore } from '@/stores/auth'
import { useMembersStore } from '@/stores/members'
import { useToastStore } from '@/stores/toast'
import { formatDateTime } from '@/utils/date'
import { ApiError, type MemberUser } from '@/types/api'

const auth = useAuthStore()
const members = useMembersStore()
const toast = useToastStore()

const keyword = ref('')
const roleFilter = ref<'ALL' | 'ADMIN' | 'USER'>('ALL')
const sortField = ref<'createTime' | 'username'>('createTime')
const sortOrder = ref<'desc' | 'asc'>('desc')
const selectedMember = ref<MemberUser | null>(null)

const filteredMembers = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const list = members.list.filter((m) => {
    const isAdmin = m.role === 'ADMIN'
    const matchRole =
      roleFilter.value === 'ALL' ? true : roleFilter.value === 'ADMIN' ? isAdmin : !isAdmin
    const matchKw = !kw || m.username.toLowerCase().includes(kw)
    return matchRole && matchKw
  })

  return list.sort((a, b) => {
    const cmp =
      sortField.value === 'username'
        ? a.username.localeCompare(b.username, 'zh-CN')
        : (a.createTime ?? '').localeCompare(b.createTime ?? '')
    return sortOrder.value === 'asc' ? cmp : -cmp
  })
})

async function refresh() {
  try {
    await members.fetchMembers()
  } catch (err) {
    if (err instanceof ApiError && err.status !== 401) {
      toast.error(err.message)
    }
  }
}

onMounted(() => {
  if (members.list.length === 0) refresh()
})
</script>

<template>
  <div class="members-page">
    <header class="page-head">
      <div class="title-row">
        <h1 class="page-title">成员管理</h1>
        <span class="count-pill mono">{{ filteredMembers.length }}</span>
      </div>
      <button type="button" class="btn btn-sm btn-secondary" :disabled="members.loading" @click="refresh">
        <RefreshCw :size="13" :class="{ spin: members.loading }" />
        <span>刷新</span>
      </button>
    </header>

    <section class="toolbar">
      <div class="toolbar-left">
        <div class="pill-group">
          <button
            type="button"
            class="pill-btn"
            :class="{ active: roleFilter === 'ALL' }"
            @click="roleFilter = 'ALL'"
          >
            全部
          </button>
          <button
            type="button"
            class="pill-btn"
            :class="{ active: roleFilter === 'ADMIN' }"
            @click="roleFilter = 'ADMIN'"
          >
            管理员
          </button>
          <button
            type="button"
            class="pill-btn"
            :class="{ active: roleFilter === 'USER' }"
            @click="roleFilter = 'USER'"
          >
            普通成员
          </button>
        </div>

        <div class="search-wrap">
          <Search :size="14" class="search-ico" />
          <input
            v-model="keyword"
            type="text"
            class="search-input"
            placeholder="搜索用户名..."
          />
          <button
            v-if="keyword"
            type="button"
            class="clear-btn"
            aria-label="清空"
            @click="keyword = ''"
          >
            <X :size="13" />
          </button>
        </div>
      </div>

      <div class="toolbar-right">
        <select v-model="sortField" class="sort-select" aria-label="排序字段">
          <option value="createTime">注册时间</option>
          <option value="username">用户名</option>
        </select>

        <button
          type="button"
          class="btn btn-sm btn-secondary"
          @click="sortOrder = sortOrder === 'desc' ? 'asc' : 'desc'"
        >
          <ArrowUpDown :size="13" />
          <span>{{ sortOrder === 'desc' ? '降序' : '升序' }}</span>
        </button>
      </div>
    </section>

    <section class="card table-card">
      <div v-if="members.loading && members.list.length === 0" class="center-box">
        <Loader2 :size="18" class="spin" />
      </div>

      <div v-else-if="filteredMembers.length === 0" class="center-box">
        <Users :size="26" class="empty-ico" />
        <span>暂无匹配成员</span>
      </div>

      <div v-else class="table-wrap">
        <table class="member-table">
          <thead>
            <tr>
              <th>成员</th>
              <th style="width: 140px">角色</th>
              <th style="width: 190px">注册时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in filteredMembers" :key="m.id" @click="selectedMember = m">
              <td>
                <div class="user-cell">
                  <div class="avatar" :class="{ admin: m.role === 'ADMIN' }">
                    {{ m.username.slice(0, 2).toUpperCase() }}
                  </div>
                  <span class="user-name">{{ m.username }}</span>
                  <span v-if="m.id === auth.user?.id" class="badge badge-accent">当前账号</span>
                </div>
              </td>
              <td>
                <span class="badge" :class="m.role === 'ADMIN' ? 'badge-accent' : 'badge-neutral'">
                  {{ m.role === 'ADMIN' ? '管理员' : '普通成员' }}
                </span>
              </td>
              <td class="mono muted">{{ formatDateTime(m.createTime) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <MemberDetailDrawer
      :member="selectedMember"
      :is-self="selectedMember?.id === auth.user?.id"
      @close="selectedMember = null"
    />
  </div>
</template>

<style scoped>
.members-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.count-pill {
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  font-size: 12px;
  color: var(--text-secondary);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.pill-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: var(--bg-subtle);
  gap: 2px;
}

.pill-btn {
  height: 30px;
  padding: 0 11px;
  border-radius: 7px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-secondary);
}

.pill-btn.active {
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-ico {
  position: absolute;
  left: 11px;
  color: var(--text-muted);
}

.search-input {
  height: 36px;
  width: 220px;
  padding: 0 28px 0 32px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-size: 13px;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.clear-btn {
  position: absolute;
  right: 7px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--text-muted);
}

.sort-select {
  height: 30px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  font-size: 12.5px;
}

.table-card {
  overflow: hidden;
}

.center-box {
  padding: 64px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
}

.empty-ico {
  opacity: 0.65;
}

.table-wrap {
  overflow-x: auto;
}

.member-table {
  width: 100%;
  border-collapse: collapse;
}

.member-table th {
  text-align: left;
  padding: 11px 18px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-canvas);
  border-bottom: 1px solid var(--border-subtle);
}

.member-table td {
  padding: 13px 18px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 13.5px;
}

.member-table tbody tr {
  cursor: pointer;
  transition: background-color var(--t-fast) ease;
}

.member-table tbody tr:hover {
  background: var(--bg-surface-hover);
}

.member-table tbody tr:last-child td {
  border-bottom: none;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.avatar.admin {
  background: var(--accent-soft);
  color: var(--accent);
}

.user-name {
  font-weight: 600;
}

.muted {
  color: var(--text-muted);
  font-size: 12.5px;
}

@media (max-width: 680px) {
  .search-input {
    width: 100%;
  }
}
</style>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Users, ShieldCheck, UserCheck, UserPlus, ArrowRight, RefreshCw } from 'lucide-vue-next'
import MemberDetailDrawer from '@/components/admin/MemberDetailDrawer.vue'
import { useAuthStore } from '@/stores/auth'
import { useMembersStore } from '@/stores/members'
import { useToastStore } from '@/stores/toast'
import { formatDateTime, getTimeGreeting } from '@/utils/date'
import { ApiError, type MemberUser } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()
const members = useMembersStore()
const toast = useToastStore()

const selectedMember = ref<MemberUser | null>(null)
const greeting = computed(() => getTimeGreeting())
const todayLabel = computed(() => {
  const now = new Date()
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${weekdays[now.getDay()]}`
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
  <div class="admin-overview">
    <header class="page-head">
      <div>
        <div class="date-label mono">{{ todayLabel }}</div>
        <h1 class="page-title">{{ greeting }}，{{ auth.user?.username || '管理员' }}</h1>
      </div>
      <button type="button" class="btn btn-sm btn-secondary" :disabled="members.loading" @click="refresh">
        <RefreshCw :size="13" :class="{ spin: members.loading }" />
        <span>刷新</span>
      </button>
    </header>

    <section class="kpi-grid">
      <button type="button" class="card kpi-card" @click="router.push({ name: 'admin-members' })">
        <div class="kpi-top">
          <span class="kpi-label">成员总数</span>
          <span class="kpi-ico neutral"><Users :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ members.totalCount }}</div>
      </button>

      <div class="card kpi-card static">
        <div class="kpi-top">
          <span class="kpi-label">管理员</span>
          <span class="kpi-ico accent"><ShieldCheck :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ members.adminCount }}</div>
      </div>

      <div class="card kpi-card static">
        <div class="kpi-top">
          <span class="kpi-label">普通成员</span>
          <span class="kpi-ico success"><UserCheck :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ members.regularCount }}</div>
      </div>

      <div class="card kpi-card static">
        <div class="kpi-top">
          <span class="kpi-label">近 7 日新增</span>
          <span class="kpi-ico warning"><UserPlus :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ members.recentSevenDaysCount }}</div>
      </div>
    </section>

    <section class="lower-grid">
      <div class="card trend-card">
        <div class="card-head">
          <h2 class="card-title">近 7 日注册趋势</h2>
        </div>
        <div class="bar-chart">
          <div
            v-for="day in members.registrationTrend"
            :key="day.key"
            class="bar-col"
            :title="`${day.shortDay} · 新增 ${day.count}`"
          >
            <span class="bar-count mono">{{ day.count || '' }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :class="{ empty: day.count === 0 }"
                :style="{ height: day.count === 0 ? '5px' : `${Math.max(16, day.heightPercent)}%` }"
              />
            </div>
            <span class="bar-label">{{ day.label }}</span>
          </div>
        </div>
      </div>

      <div class="card latest-card">
        <div class="card-head">
          <h2 class="card-title">最新加入</h2>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            @click="router.push({ name: 'admin-members' })"
          >
            全部成员
            <ArrowRight :size="14" />
          </button>
        </div>

        <div class="latest-list">
          <button
            v-for="m in members.latestMembers"
            :key="m.id"
            type="button"
            class="latest-row"
            @click="selectedMember = m"
          >
            <div class="mini-avatar" :class="{ admin: m.role === 'ADMIN' }">
              {{ m.username.slice(0, 2).toUpperCase() }}
            </div>
            <div class="latest-info">
              <span class="latest-name">{{ m.username }}</span>
              <span class="latest-time mono">{{ formatDateTime(m.createTime) }}</span>
            </div>
            <span class="badge" :class="m.role === 'ADMIN' ? 'badge-accent' : 'badge-neutral'">
              {{ m.role === 'ADMIN' ? '管理员' : '成员' }}
            </span>
          </button>
        </div>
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
.admin-overview {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.date-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.page-title {
  font-size: 25px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

.kpi-card {
  padding: 18px 20px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform var(--t-fast) var(--ease-out), border-color var(--t-fast) ease,
    box-shadow var(--t-fast) ease;
}

.kpi-card:not(.static):hover {
  transform: translateY(-2px);
  border-color: var(--border-default);
  box-shadow: var(--shadow-md);
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.kpi-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.kpi-ico {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
}

.kpi-ico.neutral {
  background: var(--bg-subtle);
}

.kpi-ico.accent {
  background: var(--accent-soft);
  color: var(--accent);
}

.kpi-ico.success {
  background: var(--success-soft);
  color: var(--success);
}

.kpi-ico.warning {
  background: var(--warning-soft);
  color: var(--warning);
}

.kpi-num {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}

.lower-grid {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 16px;
}

.trend-card,
.latest-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
}

.bar-chart {
  flex: 1;
  min-height: 200px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  align-items: end;
}

.bar-col {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.bar-count {
  font-size: 11px;
  color: var(--text-muted);
  height: 14px;
}

.bar-track {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar-fill {
  width: 24px;
  border-radius: 7px;
  background: var(--accent);
  transition: height 420ms var(--ease-out);
}

.bar-fill.empty {
  background: var(--bg-subtle);
}

.bar-label {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.latest-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.latest-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  text-align: left;
  transition: all var(--t-fast) ease;
}

.latest-row:hover {
  background: var(--bg-surface-hover);
  border-color: var(--border-default);
}

.mini-avatar {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 11.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.mini-avatar.admin {
  background: var(--accent-soft);
  color: var(--accent);
}

.latest-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.latest-name {
  font-size: 13.5px;
  font-weight: 600;
}

.latest-time {
  font-size: 11.5px;
  color: var(--text-muted);
}

@media (max-width: 960px) {
  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .lower-grid {
    grid-template-columns: 1fr;
  }
}
</style>

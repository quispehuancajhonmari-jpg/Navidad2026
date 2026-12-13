<script setup lang="ts">
import { Calendar, History, LayoutDashboard, UserRound, Users } from '@lucide/vue'

const route = useRoute()

const items = [
  { to: '/admin/dashboard', label: 'Resumen', icon: LayoutDashboard, match: '/admin/dashboard' },
  { to: '/admin/families', label: 'Familias', icon: Users, match: '/admin/families' },
  { to: '/admin/users', label: 'Participantes', icon: UserRound, match: '/admin/users' },
  { to: '/admin/events', label: 'Eventos', icon: Calendar, match: '/admin/events' },
  { to: '/admin/audit', label: 'Auditoría', icon: History, match: '/admin/audit' },
]

function isActive(match: string) {
  return route.path === match || route.path.startsWith(`${match}/`)
}
</script>

<template>
  <nav
    aria-label="Módulos de administración"
    class="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-emerald-900/10 bg-white/90 p-1.5 shadow-sm backdrop-blur-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
  >
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :aria-current="isActive(item.match) ? 'page' : undefined"
      :class="[
        'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm',
        isActive(item.match)
          ? 'bg-gradient-to-r from-[#071f1b] to-[#0e3029] text-amber-200 shadow-sm ring-1 ring-amber-300/30'
          : 'text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-900',
      ]"
    >
      <component :is="item.icon" class="size-4" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>

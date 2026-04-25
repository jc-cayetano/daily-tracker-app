<script setup lang="ts">
import { computed, type Component } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { LayoutDashboard, ListTodo, FolderOpen, UsersRound, LogOut, User } from 'lucide-vue-next'
import { useAuth } from '@/composables/useAuth'
import { usePermissions } from '@/composables/usePermissions'
import { Permission, type UserRole } from '@/types/auth.types'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const router = useRouter()
const route = useRoute()
const { currentUser, logout } = useAuth()
const { hasPermission } = usePermissions()

interface NavigationItem {
  title: string
  path: string
  icon: Component
  permission?: Permission
}

const allNavigationItems: NavigationItem[] = [
  { title: 'Dashboard', path: '/', icon: LayoutDashboard },
  { title: 'Tasks', path: '/tasks', icon: ListTodo, permission: Permission.TASK_READ },
  { title: 'Projects', path: '/projects', icon: FolderOpen, permission: Permission.PROJECT_READ },
  { title: 'Users', path: '/users', icon: UsersRound, permission: Permission.USER_MANAGE },
]

const visibleNavigationItems = computed<NavigationItem[]>(() =>
  allNavigationItems.filter((item) => !item.permission || hasPermission(item.permission)),
)

const roleLabels: Record<UserRole, string> = {
  admin: 'Admin',
  project_manager: 'PM',
  team_member: 'Member',
}

async function handleLogout(): Promise<void> {
  await logout()
  toast.success('Logged out successfully')
  router.push('/login')
}
</script>

<template>
  <header class="flex h-12 items-center justify-between border-b px-4">
    <div class="flex items-center gap-4">
      <span class="text-sm font-semibold">Daily Tracker</span>

      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem v-for="item in visibleNavigationItems" :key="item.path">
            <NavigationMenuLink as-child :class="navigationMenuTriggerStyle()">
              <router-link
                :to="item.path"
                :data-active="route.path === item.path || (item.path !== '/' && route.path.startsWith(item.path + '/')) || undefined"
              >
                <div class="flex items-center gap-1.5">
                  <component :is="item.icon" class="size-3.5" />
                  <span>{{ item.title }}</span>
                </div>
              </router-link>
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>

    <div class="flex items-center gap-3">
      <div v-if="currentUser" class="flex items-center gap-1.5">
        <User class="size-3.5 text-muted-foreground" />
        <span class="text-xs text-muted-foreground">{{ currentUser.username }}</span>
        <Badge variant="outline" class="text-xs">
          {{ roleLabels[currentUser.role] }}
        </Badge>
      </div>
      <Button variant="ghost" size="sm" @click="handleLogout">
        <LogOut />
        Logout
      </Button>
    </div>
  </header>
</template>

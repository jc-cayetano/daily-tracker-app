<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { LayoutDashboard, ListTodo, FolderOpen, LogOut, User } from 'lucide-vue-next'
import { tokenStorage } from '@/lib/token-storage'
import { useAuth } from '@/composables/useAuth'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { Button } from '@/components/ui/button'

const router = useRouter()
const route = useRoute()
const { currentUser, clearUser } = useAuth()

const navigationItems = [
  { title: 'Dashboard', path: '/', icon: LayoutDashboard },
  { title: 'Tasks', path: '/tasks', icon: ListTodo },
  { title: 'Projects', path: '/projects', icon: FolderOpen },
]

async function handleLogout() {
  await tokenStorage.remove()
  clearUser()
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
          <NavigationMenuItem v-for="item in navigationItems" :key="item.path">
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
      <span v-if="currentUser" class="flex items-center gap-1.5 text-xs text-muted-foreground">
        <User class="size-3.5" />
        {{ currentUser.username }}
      </span>
      <Button variant="ghost" size="sm" @click="handleLogout">
        <LogOut />
        Logout
      </Button>
    </div>
  </header>
</template>

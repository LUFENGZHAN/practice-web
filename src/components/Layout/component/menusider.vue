<template>
    <el-menu
        class="menu-sider"
        :default-active="routerStore.active"
        :collapse="collapsed"
        :collapse-transition="false"
        @select="handleSelect"
    >
        <template v-for="item in menus" :key="item.key">
            <el-sub-menu v-if="item.children?.length" :index="item.key">
                <template #title>
                    <menu-icon :name="iconName(item)" />
                    <span class="menu-label">{{ item.label }}</span>
                </template>
                <el-menu-item v-for="child in item.children" :key="child.key" :index="child.key">
                    <menu-icon :name="iconName(child)" />
                    <template #title>
                        <span class="menu-label">{{ child.label }}</span>
                    </template>
                </el-menu-item>
            </el-sub-menu>

            <el-menu-item v-else :index="item.key">
                <menu-icon :name="iconName(item)" />
                <template #title>
                    <span class="menu-label">{{ item.label }}</span>
                </template>
            </el-menu-item>
        </template>
    </el-menu>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRouters } from '@/pinia/modules/pinia-router';
import menuIcon from './menu-icon.vue';

defineProps<{
    collapsed?: boolean;
}>();

const route = useRoute();
const router = useRouter();
const routerStore = useRouters();

const menus = computed(() => routerStore.getMenuSiderList());

const iconName = (item: any): string => {
    const raw = String(item?.name || item?.key || '').toLowerCase();
    if (raw.includes('online') || raw.includes('workbench')) return 'online';
    if (raw.includes('home') || raw.includes('room')) return 'room';
    if (raw.includes('role')) return 'role';
    if (raw.includes('user')) return 'user';
    if (raw.includes('menu')) return 'menu';
    if (raw.includes('model') || raw.includes('scene')) return 'cube';
    if (raw.includes('config')) return 'config';
    if (raw.includes('system')) return 'system';
    return 'folder';
};

const handleSelect = (index: string) => {
    if (index && index.startsWith('/') && index !== route.path) {
        router.push(index);
    }
};
</script>

<style lang="less" scoped>
.menu-sider {
    width: 100%;
    border-right: none;
    background: transparent;
    --el-menu-bg-color: transparent;
    --el-menu-text-color: rgba(255, 255, 255, 0.72);
    --el-menu-hover-bg-color: rgba(255, 255, 255, 0.08);
    --el-menu-active-color: #ffffff;
    --el-menu-item-height: 46px;
    --el-menu-sub-item-height: 42px;
    --el-menu-base-level-padding: 16px;
    --el-menu-level-padding: 14px;
    --el-menu-icon-width: 22px;

    &.el-menu--collapse {
        width: 100%;
    }

    :deep(.el-menu) {
        background: transparent;
        border-right: none;
    }

    :deep(.el-menu-item),
    :deep(.el-sub-menu__title) {
        margin: 4px 10px;
        border-radius: 10px;
        transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
    }

    :deep(.el-menu-item:hover),
    :deep(.el-sub-menu__title:hover) {
        color: #fff;
        background: rgba(255, 255, 255, 0.08);
    }

    :deep(.el-menu-item.is-active) {
        color: #fff;
        background: linear-gradient(120deg, rgba(0, 200, 212, 0.92), rgba(59, 130, 246, 0.88));
        box-shadow: 0 8px 18px rgba(0, 170, 190, 0.35);
    }

    :deep(.el-sub-menu.is-active > .el-sub-menu__title) {
        color: #fff;
    }

    :deep(.el-menu-item .menu-icon),
    :deep(.el-sub-menu__title .menu-icon) {
        margin-right: 10px;
    }

    :deep(.el-menu-item .menu-label),
    :deep(.el-sub-menu__title .menu-label) {
        font-size: 14px;
        letter-spacing: 0.3px;
    }

    &.el-menu--collapse {
        :deep(.menu-icon) {
            margin-right: 0;
        }

        :deep(.el-menu-item),
        :deep(.el-sub-menu__title) {
            justify-content: center;
        }
    }
}
</style>

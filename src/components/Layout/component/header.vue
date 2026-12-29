<template>
    <header class="layout-header">
        <div class="header-left">
            <button
                class="icon-btn"
                :title="collapsed ? '展开菜单' : '收起菜单'"
                type="button"
                @click="emit('toggle')"
            >
                <svg v-if="collapsed" viewBox="0 0 24 24" fill="none">
                    <path d="M4 6h16M4 12h10M4 18h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                    <path d="m17.5 9.5 2.5 2.5-2.5 2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none">
                    <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                </svg>
            </button>

            <nav class="breadcrumb" aria-label="面包屑">
                <template v-for="(crumb, index) in breadcrumbs" :key="crumb + index">
                    <span v-if="index > 0" class="sep">/</span>
                    <span class="crumb" :class="{ current: index === breadcrumbs.length - 1 }">{{ crumb }}</span>
                </template>
            </nav>
        </div>

        <div class="header-right">
            <button
                class="icon-btn"
                type="button"
                :title="isFullscreen ? '退出全屏' : '全屏'"
                @click="toggleFullscreen"
            >
                <svg v-if="!isFullscreen" viewBox="0 0 24 24" fill="none">
                    <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none">
                    <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
            </button>

            <el-dropdown trigger="click" @command="handleCommand">
                <div class="user-chip">
                    <img class="avatar" :src="avatarUrl" alt="用户头像" />
                    <div class="user-meta">
                        <span class="user-name">{{ userName }}</span>
                        <span class="user-role">{{ userRole }}</span>
                    </div>
                    <svg class="chevron" viewBox="0 0 24 24" fill="none">
                        <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </div>
                <template #dropdown>
                    <el-dropdown-menu>
                        <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                        <el-dropdown-item divided command="logout">
                            <span class="logout-text">退出登录</span>
                        </el-dropdown-item>
                    </el-dropdown-menu>
                </template>
            </el-dropdown>
        </div>
    </header>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import auth from '@/api/auth';
import { useToken } from '@/pinia/modules/pinia-token';
import { useRouters } from '@/pinia/modules/pinia-router';
import { resolveFileUrl } from '@/utils/file';
import avatarImg from '@/assets/images/avatar.png';

defineProps<{
    collapsed?: boolean;
}>();

const emit = defineEmits<{
    (e: 'toggle'): void;
}>();

const route = useRoute();
const router = useRouter();
const tokenStore = useToken();
const routerStore = useRouters();

const isFullscreen = ref(false);

const userName = computed(
    () =>
        tokenStore.userInfo?.username ||
        tokenStore.userInfo?.nickname ||
        tokenStore.userInfo?.name ||
        '管理员',
);

const userRole = computed(
    () => tokenStore.userInfo?.roleName || tokenStore.userInfo?.role || '普通用户',
);

const avatarUrl = computed(() => resolveFileUrl(tokenStore.userInfo?.avatar) || avatarImg);

const breadcrumbs = computed<string[]>(() => {
    const matched = (routerStore.flatten as any[]).find((item) => item.path === route.path);
    if (matched?.breadcrumb) {
        return String(matched.breadcrumb)
            .split('/')
            .filter(Boolean);
    }
    return route.matched
        .map((item) => item.meta?.title)
        .filter((title): title is string => !!title);
});

const syncFullscreen = () => {
    isFullscreen.value = !!document.fullscreenElement;
};

const toggleFullscreen = () => {
    try {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen();
        }
    } catch {
        /* 浏览器不支持时忽略 */
    }
};

const handleCommand = async (command: string) => {
    if (command === 'profile') {
        // 个人中心入口：账号信息 + 登录设备（页面路由为 /profile）
        if (route.name !== 'profile') {
            router.push({ name: 'profile' });
        }
        return;
    }
    if (command !== 'logout') return;

    try {
        await ElMessageBox.confirm('确定要退出当前账号吗？', '退出登录', {
            confirmButtonText: '退出',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }

    try {
        await auth.logout();
    } catch {
        /* 退出接口异常时仍继续清理本地登录态 */
    }
    tokenStore.reset();
    routerStore.setTab([]);
    router.replace({ name: 'login' });
    ElMessage.success('已退出登录');
};

onMounted(() => {
    document.addEventListener('fullscreenchange', syncFullscreen);
});

onBeforeUnmount(() => {
    document.removeEventListener('fullscreenchange', syncFullscreen);
});
</script>

<style lang="less" scoped>
.layout-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    height: var(--header-height);
    padding: 0 20px;
    background: rgba(255, 255, 255, 0.9);
    border-bottom: 1px solid #eef1f6;
    backdrop-filter: blur(10px);
    box-sizing: border-box;
}

.header-left {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
}

.header-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
}

.icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
    color: #5b6475;
    background: transparent;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;

    svg {
        width: 20px;
        height: 20px;
    }

    &:hover {
        color: #00a8b5;
        background: #eef8fa;
    }
}

.breadcrumb {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 14px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    .sep {
        color: #c0c6d4;
    }

    .crumb {
        color: #8a90a2;

        &.current {
            color: #1f2430;
            font-weight: 600;
        }
    }
}

.user-chip {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 12px 4px 4px;
    border-radius: 999px;
    cursor: pointer;
    transition: background 0.2s ease;
    outline: none;

    &:hover {
        background: #f2f6fb;
    }

    .avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #fff;
        box-shadow: 0 2px 8px rgba(31, 36, 48, 0.12);
        background: #e8eef5;
    }

    .user-meta {
        display: flex;
        flex-direction: column;
        line-height: 1.25;

        .user-name {
            font-size: 13px;
            font-weight: 600;
            color: #1f2430;
        }

        .user-role {
            font-size: 11px;
            color: #9aa1b2;
        }
    }

    .chevron {
        width: 14px;
        height: 14px;
        color: #9aa1b2;
    }
}

.logout-text {
    color: #e5484d;
}

@media (max-width: 768px) {
    .user-meta {
        display: none;
    }

    .layout-header {
        padding: 0 12px;
    }
}
</style>

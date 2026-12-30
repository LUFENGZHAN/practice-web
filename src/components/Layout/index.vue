<template>
    <div class="layout" :class="{ 'is-collapsed': collapsed }">
        <aside class="sidebar">
            <div class="brand" @click="goHome">
                <span class="brand-logo">
                    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                        <defs>
                            <linearGradient id="brand-gradient" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                                <stop stop-color="#5eead4" />
                                <stop offset="1" stop-color="#3b82f6" />
                            </linearGradient>
                        </defs>
                        <rect x="2" y="2" width="28" height="28" rx="9" fill="url(#brand-gradient)" />
                        <path
                            d="M16 8.2 23 12v8l-7 3.8L9 20v-8l7-3.8Z"
                            fill="#0b1026"
                            fill-opacity="0.25"
                            stroke="#fff"
                            stroke-width="1.5"
                            stroke-linejoin="round"
                        />
                        <path d="M9 12l7 4 7-4M16 16v7.8" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" />
                    </svg>
                </span>
                <transition name="brand-fade">
                    <div v-show="!collapsed" class="brand-text">
                        <span class="brand-name">{{ appInfo.name }}</span>
                        <span class="brand-sub">{{ appInfo.subtitle }}</span>
                    </div>
                </transition>
            </div>

            <div class="menu-scroll">
                <menu-sider :collapsed="collapsed" />
            </div>

            <div class="sidebar-footer">
                <span v-show="!collapsed" class="version">v{{ appInfo.version }}</span>
            </div>
        </aside>

        <div class="content">
            <layout-header :collapsed="collapsed" @toggle="collapsed = !collapsed" />

            <div v-if="tabs.length" class="tags-bar">
                <div ref="tagsScrollRef" class="tags-scroll" @scroll="updateScrollState">
                    <div
                        v-for="tab in tabs"
                        :key="tab.path"
                        class="tag-item"
                        :class="{ active: tab.path === route.path }"
                        @click="goTab(tab)"
                    >
                        <span class="tag-dot"></span>
                        <span class="tag-text">{{ tab.title }}</span>
                        <span v-if="tabs.length > 1" class="tag-close" @click.stop="closeTab(tab.path)">
                            <svg viewBox="0 0 24 24" fill="none">
                                <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                            </svg>
                        </span>
                    </div>
                </div>
                <div v-if="tabs.length > 1" class="tags-actions">
                    <button
                        class="tags-action"
                        type="button"
                        title="向左查看更多标签"
                        :disabled="!canScrollLeft"
                        @click="scrollTags(-1)"
                    >
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="m14.5 6.5-5.5 5.5 5.5 5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </button>
                    <button
                        class="tags-action"
                        type="button"
                        title="向右查看更多标签"
                        :disabled="!canScrollRight"
                        @click="scrollTags(1)"
                    >
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="m9.5 6.5 5.5 5.5-5.5 5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </button>
                    <button
                        class="tags-action tags-clear"
                        type="button"
                        title="关闭其他标签，保留当前页面"
                        @click="clearTabs"
                    >
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12M10 11v5M14 11v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                        <span>清空</span>
                    </button>
                </div>
            </div>

            <main class="main">
                <router-view v-slot="{ Component, route: currentRoute }">
                    <transition name="page-fade" mode="out-in">
                        <keep-alive :max="8">
                            <component :is="Component" :key="currentRoute.fullPath" />
                        </keep-alive>
                    </transition>
                </router-view>
            </main>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import menuSider from './component/menusider.vue';
import layoutHeader from './component/header.vue';
import config from '@/config';
import auth from '@/api/auth';
import { useRouters } from '@/pinia/modules/pinia-router';
import { useToken } from '@/pinia/modules/pinia-token';

const appInfo = config.app;

interface TabItem {
    path: string;
    title: string;
    name: string | symbol;
}

const collapsed = ref(false);
const route = useRoute();
const router = useRouter();
const routerStore = useRouters();
const tokenStore = useToken();

// 登录态心跳：被踢下线、管理员禁用/重置密码或会话失效后，心跳请求返回 401，
// 由请求拦截器清理登录态并跳转登录页
const HEARTBEAT_INTERVAL = 10_000;
let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
let heartbeatPending = false;

const heartbeat = async () => {
    if (heartbeatPending || !tokenStore.information_auth) return;
    heartbeatPending = true;
    try {
        await auth.heartbeat();
    } catch {
        /* 401 等错误已由请求拦截器统一处理 */
    } finally {
        heartbeatPending = false;
    }
};

onMounted(() => {
    heartbeatTimer = setInterval(heartbeat, HEARTBEAT_INTERVAL);
    window.addEventListener('resize', updateScrollState);
});

onBeforeUnmount(() => {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    window.removeEventListener('resize', updateScrollState);
});

const tabs = computed<TabItem[]>(() => (routerStore.tab || []) as TabItem[]);
const tagsScrollRef = ref<HTMLDivElement | null>(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

const updateScrollState = () => {
    const el = tagsScrollRef.value;
    if (!el) {
        canScrollLeft.value = false;
        canScrollRight.value = false;
        return;
    }
    canScrollLeft.value = el.scrollLeft > 1;
    canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
};

const scrollTags = (direction: number) => {
    const el = tagsScrollRef.value;
    if (!el) return;
    const distance = Math.max(180, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: distance * direction, behavior: 'smooth' });
};

const goHome = () => {
    router.push('/');
};

const goTab = (tab: TabItem) => {
    if (tab.path !== route.path) router.push(tab.path);
};

const closeTab = (path: string) => {
    const currentTabs = tabs.value;
    const index = currentTabs.findIndex((tab) => tab.path === path);
    if (index === -1) return;

    const nextTabs = currentTabs.filter((tab) => tab.path !== path);
    routerStore.setTab(nextTabs);

    if (route.path === path) {
        const fallback = nextTabs[index] || nextTabs[index - 1];
        router.replace(fallback ? fallback.path : '/');
    }
};

const HOME_PATH = '/home';

const clearTabs = () => {
    if (tabs.value.length <= 1) return;
    const active = tabs.value.find((tab) => tab.path === route.path);
    if (active) {
        routerStore.setTab([active]);
        return;
    }
    const home = router.resolve(HOME_PATH);
    const title = home.meta?.title || '工作台';
    routerStore.setTab([{ path: HOME_PATH, title, name: String(home.name) }]);
    if (route.path !== HOME_PATH) {
        router.replace(HOME_PATH);
    }
};

watch(
    () => tabs.value.length,
    async () => {
        await nextTick();
        updateScrollState();
    },
    { immediate: true },
);

watch(
    () => route.path,
    async () => {
        if (route.name && route.name !== 'NotFound') {
            const title = route.meta?.title;
            if (title && !route.meta?.hiddenInTag && !tabs.value.some((tab) => tab.path === route.path)) {
                routerStore.setTab([
                    ...tabs.value,
                    { path: route.path, title, name: String(route.name) },
                ]);
            }
        }
        await nextTick();
        const active = tagsScrollRef.value?.querySelector<HTMLElement>('.tag-item.active');
        active?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        updateScrollState();
    },
    { immediate: true },
);
</script>

<style lang="less" scoped>
.layout {
    display: flex;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #f3f5fb;
}

.sidebar {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    width: var(--menu-width);
    height: 100%;
    background:
        radial-gradient(circle at 20% 0%, rgba(0, 200, 212, 0.18), transparent 46%),
        linear-gradient(180deg, #0d1229 0%, #131a3a 100%);
    box-shadow: 4px 0 24px rgba(10, 16, 42, 0.18);
    transition: width 0.25s ease;
    overflow: hidden;
}

.is-collapsed .sidebar {
    width: 76px;
}

.brand {
    display: flex;
    align-items: center;
    gap: 12px;
    height: var(--header-height);
    padding: 0 18px;
    cursor: pointer;
    box-sizing: border-box;
    flex-shrink: 0;

    .brand-logo {
        display: inline-flex;
        flex-shrink: 0;
        width: 36px;
        height: 36px;

        svg {
            width: 100%;
            height: 100%;
        }
    }

    .brand-text {
        display: flex;
        flex-direction: column;
        line-height: 1.3;
        white-space: nowrap;

        .brand-name {
            font-size: 16px;
            font-weight: 700;
            letter-spacing: 0.4px;
            color: #fff;
        }

        .brand-sub {
            font-size: 11px;
            letter-spacing: 1.2px;
            color: rgba(255, 255, 255, 0.45);
            text-transform: uppercase;
        }
    }
}

.menu-scroll {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 8px 0;

    &::-webkit-scrollbar {
        width: 4px;
    }

    &::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 4px;
    }
}

.sidebar-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 44px;
    flex-shrink: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.08);

    .version {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.35);
        letter-spacing: 1px;
    }
}

.content {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    height: 100%;
}

.tags-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    padding: 8px 16px;
    background: #fff;
    border-bottom: 1px solid #eef1f6;

    .tags-scroll {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        scroll-behavior: smooth;

        &::-webkit-scrollbar {
            height: 0;
        }
    }
}

.tags-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

.tags-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 30px;
    min-width: 30px;
    padding: 0 8px;
    flex-shrink: 0;
    font-size: 12px;
    color: #5b6475;
    background: #fff;
    border: 1px solid #dfe5ef;
    border-radius: 8px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.2s ease;

    svg {
        width: 15px;
        height: 15px;
        stroke-width: 2.2;
    }

    &:hover:not(:disabled) {
        color: #00a8b5;
        border-color: #b8ecf1;
        background: #f0fbfc;
    }

    &:disabled {
        color: #b6bfd0;
        background: #f7f9fc;
        border-color: #edf0f6;
        cursor: not-allowed;
    }
}

.tags-clear {
    padding: 0 10px;

    &:hover:not(:disabled) {
        color: #ef4444;
        border-color: #fecaca;
        background: #fef2f2;
    }
}

.tag-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 10px;
    font-size: 13px;
    color: #5b6475;
    background: #f4f6fb;
    border: 1px solid #e8ecf4;
    border-radius: 8px;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.2s ease;

    .tag-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #c3cad8;
        transition: background 0.2s ease;
    }

    &:hover {
        color: #00a8b5;
        border-color: #b8ecf1;
        background: #f0fbfc;
    }

    &.active {
        color: #fff;
        border-color: transparent;
        background: linear-gradient(120deg, #00c8d4, #3b82f6);
        box-shadow: 0 6px 14px rgba(0, 170, 190, 0.28);

        .tag-dot {
            background: #fff;
        }

        .tag-close:hover {
            background: rgba(255, 255, 255, 0.25);
        }
    }
}

.tag-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    color: inherit;
    opacity: 0.7;
    transition: background 0.2s ease, opacity 0.2s ease;

    svg {
        width: 11px;
        height: 11px;
    }

    &:hover {
        opacity: 1;
        background: rgba(0, 0, 0, 0.08);
    }
}

.main {
    position: relative;
    flex: 1;
    padding: 16px;
    box-sizing: border-box;
    overflow: auto;
    background:
        radial-gradient(circle at 100% 0%, rgba(0, 200, 212, 0.06), transparent 40%),
        #f3f5fb;

    &::-webkit-scrollbar {
        width: 8px;
        height: 8px;
    }

    &::-webkit-scrollbar-thumb {
        background: #d3d9e4;
        border-radius: 5px;

        &:hover {
            background: #b9c2d4;
        }
    }
}

.brand-fade-enter-active,
.brand-fade-leave-active {
    transition: opacity 0.18s ease;
}

.brand-fade-enter-from,
.brand-fade-leave-to {
    opacity: 0;
}

.page-fade-enter-active,
.page-fade-leave-active {
    transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-fade-enter-from {
    opacity: 0;
    transform: translateY(8px);
}

.page-fade-leave-to {
    opacity: 0;
    transform: translateY(-6px);
}

@media (max-width: 768px) {
    .sidebar {
        width: 76px;
    }

    .brand {
        padding: 0 20px;
    }

    .brand-text {
        display: none;
    }
}
</style>

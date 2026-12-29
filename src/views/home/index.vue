<template>
    <div class="home-page">
        <section class="welcome-card">
            <div class="welcome-text">
                <span class="welcome-badge">{{ greeting }}</span>
                <h2>{{ displayName }}，欢迎回来</h2>
                <p>{{ today }} · {{ appInfo.name }} {{ appInfo.subtitle }}</p>
            </div>
            <div class="welcome-orb" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                    <path
                        d="M24 6 40 15v18L24 42 8 33V15L24 6Z"
                        fill="rgba(255,255,255,0.10)"
                        stroke="rgba(255,255,255,0.75)"
                        stroke-width="1.6"
                        stroke-linejoin="round"
                    />
                    <path d="M8 15l16 9 16-9M24 24v18" stroke="rgba(255,255,255,0.75)" stroke-width="1.6" stroke-linejoin="round" />
                </svg>
            </div>
        </section>

        <section class="stat-grid">
            <div class="stat-card">
                <span class="stat-label">登录设备</span>
                <span class="stat-value">{{ onlineCount ?? '--' }}</span>
                <span class="stat-desc">当前账号登录中的设备数量</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">账号状态</span>
                <span class="stat-value">正常</span>
                <span class="stat-desc">登录方式：Token（Authorization 请求头）</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">快捷入口</span>
                <span class="stat-value">{{ entries.length }}</span>
                <span class="stat-desc">根据你的访问行为自动生成</span>
            </div>
        </section>

        <section class="panel">
            <div class="panel-head">
                <h3>快捷入口</h3>
                <span>按你常访问的功能自动排序，点击即可进入</span>
            </div>
            <div v-if="entries.length > 0" class="entry-grid">
                <div v-for="entry in entries" :key="entry.path" class="entry-card" @click="router.push(entry.path)">
                    <span class="entry-icon" :class="entry.tone">
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path :d="entry.icon" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </span>
                    <div class="entry-info">
                        <span class="entry-title">{{ entry.title }}</span>
                        <span class="entry-desc">{{ entry.desc }}</span>
                    </div>
                    <svg class="entry-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="m9 6 6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                </div>
            </div>
            <div v-else class="entry-empty">
                <span>还没有访问记录，去左侧菜单浏览页面后，常访问的功能会自动出现在这里</span>
            </div>
        </section>
    </div>
</template>

<script lang="ts" setup>
import { computed, onActivated, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import auth from '@/api/auth';
import config from '@/config';
import { useToken } from '@/pinia/modules/pinia-token';
import { useRouters } from '@/pinia/modules/pinia-router';
import { getQuickEntries } from '@/utils/quick-entry';

const appInfo = config.app;

const router = useRouter();
const tokenStore = useToken();
const routerStore = useRouters();

const onlineCount = ref<number | null>(null);
// 页面激活时刷新快捷入口（访问记录由 router.afterEach 写入）
const visitTick = ref(0);
const refreshEntries = () => {
    visitTick.value += 1;
};

/** 按路由名称映射图标与配色，新增页面可在菜单管理中维护后在此补充 */
const ICON_MAP: Record<string, { tone: string; icon: string }> = {
    profile: {
        tone: 'tone-teal',
        icon: 'M4 5.5h16v13H4zM8 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM6 15.2c0-1.3 1-2.2 2-2.2s2 .9 2 2.2M12.5 9.5H17M12.5 13H17',
    },
    user: {
        tone: 'tone-blue',
        icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 7c0-3 3.1-5.2 7-5.2s7 2.2 7 5.2',
    },
    role: {
        tone: 'tone-purple',
        icon: 'M12 3.5 19 6v5.4c0 4.3-2.8 7.5-7 9.1-4.2-1.6-7-4.8-7-9.1V6l7-2.5Zm-2.8 8.3 2 2 3.8-4',
    },
    menu: {
        tone: 'tone-amber',
        icon: 'M5 7h14M5 12h14M5 17h9',
    },
    files: {
        tone: 'tone-teal',
        icon: 'M12 16V5m0 0-4 4m4-4 4 4M5 19h14',
    },
};
const DEFAULT_STYLE = {
    tone: 'tone-teal',
    icon: 'M5 5h14v14H5zM5 10h14M10 10v9',
};

const pad = (n: number) => String(n).padStart(2, '0');
const formatTime = (ts: number) => {
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    return sameDay ? `今天 ${hm}` : `${d.getMonth() + 1}-${d.getDate()} ${hm}`;
};

const displayName = computed(
    () => tokenStore.userInfo?.nickname || tokenStore.userInfo?.username || '管理员',
);

const greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 6) return '凌晨好';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    return '晚上好';
});

const today = computed(() => {
    const now = new Date();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    return `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 ${weekdays[now.getDay()]}`;
});

// 快捷入口完全由当前账号的访问记录生成，并只保留当前账号有权访问的页面
const entries = computed(() => {
    visitTick.value; // 主动收集依赖，刷新访问记录后重新计算
    const userId = tokenStore.userInfo?.id;
    if (!userId) return [];
    const accessible = new Map<string, any>();
    (routerStore.flatten as any[]).forEach((item) => {
        if (item?.path && !item.meta?.isFullPage) {
            accessible.set(item.path, item);
        }
    });
    return getQuickEntries(userId)
        .filter((item) => accessible.has(item.path))
        .map((item) => {
            const route = accessible.get(item.path);
            const name = String(route?.name || item.name);
            const style = ICON_MAP[name] || DEFAULT_STYLE;
            return {
                path: item.path,
                title: route?.meta?.title || item.title,
                tone: style.tone,
                icon: style.icon,
                desc: `最近访问 ${formatTime(item.lastAt)} · 共 ${item.visits} 次`,
            };
        });
});

onMounted(async () => {
    refreshEntries();
    try {
        const res = await auth.sessions();
        onlineCount.value = Array.isArray(res?.data) ? res.data.length : 0;
    } catch {
        /* 401 已由请求拦截器统一处理 */
    }
});

onActivated(() => {
    refreshEntries();
});
</script>

<style lang="less" scoped>
.home-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.welcome-card {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28px 32px;
    overflow: hidden;
    color: #fff;
    background: radial-gradient(circle at 88% 12%, rgba(0, 200, 212, 0.35), transparent 45%),
        linear-gradient(120deg, #0d1229 0%, #1b2455 55%, #0f3a55 100%);
    border-radius: 18px;
    box-shadow: 0 16px 36px rgba(13, 18, 41, 0.22);

    .welcome-badge {
        display: inline-block;
        padding: 4px 12px;
        margin-bottom: 14px;
        font-size: 12px;
        letter-spacing: 1px;
        color: #9df3fb;
        background: rgba(0, 200, 212, 0.16);
        border: 1px solid rgba(157, 243, 251, 0.35);
        border-radius: 999px;
    }

    h2 {
        margin: 0 0 10px;
        font-size: 26px;
        font-weight: 700;
        letter-spacing: 0.5px;
    }

    p {
        margin: 0;
        font-size: 13px;
        color: rgba(255, 255, 255, 0.72);
    }

    .welcome-orb {
        flex-shrink: 0;
        width: 96px;
        height: 96px;
        margin-left: 24px;
        animation: orb-float 5s ease-in-out infinite;

        svg {
            width: 100%;
            height: 100%;
        }
    }
}

.stat-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
}

.stat-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 22px 24px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    .stat-label {
        font-size: 13px;
        color: #8a90a2;
    }

    .stat-value {
        font-size: 28px;
        font-weight: 700;
        color: #1f2430;
    }

    .stat-desc {
        font-size: 12px;
        color: #a3a9b8;
    }
}

.panel {
    padding: 22px 24px 26px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    .panel-head {
        display: flex;
        align-items: baseline;
        gap: 12px;
        margin-bottom: 18px;

        h3 {
            margin: 0;
            font-size: 16px;
            font-weight: 600;
            color: #1f2430;
        }

        span {
            font-size: 12px;
            color: #a3a9b8;
        }
    }
}

.entry-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 14px;
}

.entry-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 32px 16px;
    font-size: 13px;
    color: #a3a9b8;
    background: #f8fafd;
    border: 1px dashed #e2e7f0;
    border-radius: 14px;
}

.entry-card {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px;
    background: #f8fafd;
    border: 1px solid #edf0f6;
    border-radius: 14px;
    cursor: pointer;
    transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: rgba(0, 200, 212, 0.45);
        box-shadow: 0 12px 24px rgba(0, 168, 185, 0.12);

        .entry-arrow {
            color: #00a8b5;
            transform: translateX(2px);
        }
    }

    .entry-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        flex-shrink: 0;
        border-radius: 12px;

        svg {
            width: 22px;
            height: 22px;
        }

        &.tone-teal {
            color: #008e9b;
            background: rgba(0, 200, 212, 0.14);
        }

        &.tone-blue {
            color: #2563eb;
            background: rgba(59, 130, 246, 0.14);
        }

        &.tone-purple {
            color: #7c3aed;
            background: rgba(139, 92, 246, 0.14);
        }

        &.tone-amber {
            color: #b45309;
            background: rgba(245, 158, 11, 0.16);
        }
    }

    .entry-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        flex: 1;

        .entry-title {
            font-size: 14px;
            font-weight: 600;
            color: #1f2430;
        }

        .entry-desc {
            font-size: 12px;
            color: #8a90a2;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
    }

    .entry-arrow {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        color: #c0c6d4;
        transition: color 0.2s ease, transform 0.2s ease;
    }
}

@keyframes orb-float {
    0%,
    100% {
        transform: translateY(0) rotate(-2deg);
    }

    50% {
        transform: translateY(-10px) rotate(3deg);
    }
}

@media (max-width: 960px) {
    .stat-grid {
        grid-template-columns: 1fr;
    }

    .welcome-orb {
        display: none;
    }
}
</style>

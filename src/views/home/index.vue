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
                <span class="stat-label">在线会话</span>
                <span class="stat-value">{{ onlineCount ?? '--' }}</span>
                <span class="stat-desc">当前账号在线的设备数量</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">账号状态</span>
                <span class="stat-value">正常</span>
                <span class="stat-desc">登录方式：Token（Authorization 请求头）</span>
            </div>
            <div class="stat-card">
                <span class="stat-label">快捷入口</span>
                <span class="stat-value">{{ entries.length }}</span>
                <span class="stat-desc">常用管理功能一步直达</span>
            </div>
        </section>

        <section class="panel">
            <div class="panel-head">
                <h3>快捷入口</h3>
                <span>常用功能，点击即可进入</span>
            </div>
            <div class="entry-grid">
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
        </section>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import auth from '@/api/auth';
import config from '@/config';
import { useToken } from '@/pinia/modules/pinia-token';

const appInfo = config.app;

const router = useRouter();
const tokenStore = useToken();

const onlineCount = ref<number | null>(null);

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

const entries = [
    {
        title: '在线会话',
        desc: '查看登录设备，可踢出其他会话',
        path: '/system/online',
        tone: 'tone-teal',
        icon: 'M3.5 4.5h17v11.5h-17zM9 20h6M12 16v4',
    },
    {
        title: '用户管理',
        desc: '维护后台账号与基础信息',
        path: '/system/user',
        tone: 'tone-blue',
        icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 7c0-3 3.1-5.2 7-5.2s7 2.2 7 5.2',
    },
    {
        title: '角色管理',
        desc: '配置角色与权限分配',
        path: '/system/role',
        tone: 'tone-purple',
        icon: 'M12 3.5 19 6v5.4c0 4.3-2.8 7.5-7 9.1-4.2-1.6-7-4.8-7-9.1V6l7-2.5Zm-2.8 8.3 2 2 3.8-4',
    },
    {
        title: '菜单管理',
        desc: '管理后台菜单与路由结构',
        path: '/system/menu',
        tone: 'tone-amber',
        icon: 'M5 7h14M5 12h14M5 17h9',
    },
];

onMounted(async () => {
    try {
        const res = await auth.sessions();
        onlineCount.value = Array.isArray(res?.data) ? res.data.length : 0;
    } catch {
        /* 401 已由请求拦截器统一处理 */
    }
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

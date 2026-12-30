<template>
    <div class="profile-page">
        <PageHeader title="个人中心" description="查看账号资料与登录设备，PC、App 等多端可同时在线" />

        <div class="account-card">
            <div class="avatar-wrap">
                <img class="avatar" :src="avatarUrl" alt="用户头像" />
                <el-button size="small" :loading="avatarUploading" @click="triggerAvatarSelect">更换头像</el-button>
                <input
                    ref="avatarInputRef"
                    class="avatar-input"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,image/bmp"
                    @change="handleAvatarChange"
                />
            </div>
            <div class="account-main">
                <div class="account-name">
                    <span>{{ userInfo?.nickname || userInfo?.username || '管理员' }}</span>
                    <el-tag size="small" type="success" effect="light">账号正常</el-tag>
                </div>
                <div class="account-sub">登录账号：{{ userInfo?.username || '-' }}</div>
            </div>
            <div class="account-meta">
                <div class="meta-item">
                    <span class="meta-label">邮箱</span>
                    <span class="meta-value">{{ userInfo?.email || '未绑定' }}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">创建时间</span>
                    <span class="meta-value">{{ userInfo?.createdAt || '-' }}</span>
                </div>
            </div>
        </div>

        <div class="table-wrap">
            <div class="panel-head">
                <div>
                    <h3>登录设备</h3>
                    <span>在线按实时连接判断，关闭页面后会自动转为未在线；仅在线设备可手动下线，其余保留为登录记录</span>
                </div>
                <el-button :loading="loading" @click="loadSessions">刷新列表</el-button>
            </div>
            <div v-for="group in sessionGroups" :key="group.key" class="device-group">
                <div class="group-head">
                    <span class="group-title">{{ group.title }}</span>
                    <span class="group-count">{{ group.items.length }} {{ group.unit }}</span>
                </div>
                <el-table :data="group.items" stripe>
                    <el-table-column label="设备" min-width="220">
                        <template #default="{ row }">
                            <div class="device-cell">
                                <span
                                    class="device-dot"
                                    :class="{ current: row.current, offline: !row.online }"
                                ></span>
                                <div class="device-info">
                                    <span class="device-name">{{ row.device || '未知设备' }}</span>
                                    <el-tag v-if="row.current" size="small" type="success" effect="light">当前设备</el-tag>
                                </div>
                            </div>
                        </template>
                    </el-table-column>
                    <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                            <el-tag
                                size="small"
                                :type="row.online ? 'success' : 'info'"
                                effect="light"
                            >
                                {{ row.online ? '在线' : '未在线' }}
                            </el-tag>
                        </template>
                    </el-table-column>
                    <el-table-column prop="ip" label="IP 地址" min-width="150" />
                    <el-table-column prop="loginAt" label="登录时间" min-width="190" />
                    <el-table-column label="操作" width="140" align="right">
                        <template #default="{ row }">
                            <el-button
                                v-if="row.online && !row.current"
                                type="danger"
                                link
                                @click="handleKick(row as SessionItem)"
                            >
                                下线
                            </el-button>
                            <span v-else-if="row.current" class="self-tip">当前设备</span>
                            <span v-else class="self-tip">-</span>
                        </template>
                    </el-table-column>
                    <template #empty>
                        <div class="empty-tip">{{ loading ? '加载中...' : group.empty }}</div>
                    </template>
                </el-table>
            </div>
            <div class="table-foot">
                共 {{ sessions.length }} 条登录记录（在线 {{ onlineCount }} 台 · 历史 {{ historyCount }} 条）
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import auth from '@/api/auth';
import avatarImg from '@/assets/images/avatar.png';
import { useToken } from '@/pinia/modules/pinia-token';

interface SessionItem {
    tokenValue: string;
    device: string;
    ip: string;
    userAgent?: string;
    loginAt: string;
    current: boolean;
    online: boolean;
    active: boolean;
}

const tokenStore = useToken();
const userInfo = computed(() => tokenStore.userInfo);
const avatarUrl = computed(() => userInfo.value?.avatar || avatarImg);

const sessions = ref<SessionItem[]>([]);
const loading = ref(false);
const onlineCount = computed(() => sessions.value.filter((item) => item.online).length);
const historyCount = computed(() => sessions.value.length - onlineCount.value);
const sessionGroups = computed(() => [
    {
        key: 'online',
        title: '在线设备',
        unit: '台',
        items: sessions.value.filter((item) => item.online),
        empty: '暂无在线设备',
    },
    {
        key: 'history',
        title: '登录记录',
        unit: '条',
        items: sessions.value.filter((item) => !item.online),
        empty: '暂无登录记录',
    },
]);

const avatarUploading = ref(false);
const avatarInputRef = ref<HTMLInputElement | null>(null);
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

const triggerAvatarSelect = () => {
    if (avatarUploading.value) return;
    avatarInputRef.value?.click();
};

const handleAvatarChange = async (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // 清空以便重复选择同一文件也能触发 change
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        ElMessage.warning('请选择图片文件');
        return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
        ElMessage.warning('头像图片不能超过 5MB');
        return;
    }
    avatarUploading.value = true;
    try {
        const formData = new FormData();
        formData.append('file', file);
        await auth.uploadAvatar(formData);
        await tokenStore.getInformation(true);
        ElMessage.success('头像已更新');
    } catch {
        /* 错误信息已由请求拦截器提示 */
    } finally {
        avatarUploading.value = false;
    }
};

const loadSessions = async () => {
    loading.value = true;
    try {
        const res = await auth.sessions();
        const list = (res?.data || []) as SessionItem[];
        sessions.value = list.map((item) => ({
            ...item,
            online: item.online === true,
            active: item.active === true,
        }));
    } catch {
        /* 401 等错误已由请求拦截器统一处理 */
    } finally {
        loading.value = false;
    }
};

const handleKick = async (row: SessionItem) => {
    try {
        await ElMessageBox.confirm(`确定将「${row.device || '该设备'}」下线吗？`, '下线设备', {
            confirmButtonText: '下线',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }
    try {
        await auth.kick({ tokenValue: row.tokenValue });
        ElMessage.success('已将该设备下线');
        await loadSessions();
    } catch (error: any) {
        const status = error?.response?.status ?? error?.code;
        // 会话可能刚在其他页面失效，刷新列表同步真实状态
        if (status !== 401) {
            await loadSessions();
        }
    }
};

onMounted(async () => {
    // 进入个人中心时刷新一次账号资料
    tokenStore.getInformation(true).catch(() => {});
    await loadSessions();
});
</script>

<style lang="less" scoped>
.profile-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.account-card {
    display: flex;
    align-items: center;
    gap: 18px;
    padding: 22px 24px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    .avatar-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
    }

    .avatar-input {
        display: none;
    }

    .avatar {
        width: 64px;
        height: 64px;
        flex-shrink: 0;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid #fff;
        box-shadow: 0 4px 14px rgba(31, 36, 48, 0.14);
        background: #e8eef5;
    }

    .account-main {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        flex: 1;

        .account-name {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 18px;
            font-weight: 600;
            color: #1f2430;
        }

        .account-sub {
            font-size: 13px;
            color: #8a90a2;
        }
    }

    .account-meta {
        display: flex;
        gap: 36px;
        flex-shrink: 0;

        .meta-item {
            display: flex;
            flex-direction: column;
            gap: 4px;

            .meta-label {
                font-size: 12px;
                color: #a3a9b8;
            }

            .meta-value {
                font-size: 13px;
                color: #1f2430;
            }
        }
    }
}

.table-wrap {
    padding: 18px 20px 14px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    .panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;

        h3 {
            margin: 0 0 4px;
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

.device-group + .device-group {
    margin-top: 18px;
}

.group-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;

    .group-title {
        font-size: 14px;
        font-weight: 600;
        color: #1f2430;
    }

    .group-count {
        font-size: 12px;
        color: #a3a9b8;
    }
}

.device-cell {
    display: flex;
    align-items: center;
    gap: 10px;

    .device-dot {
        width: 8px;
        height: 8px;
        flex-shrink: 0;
        border-radius: 50%;
        /* 在线设备绿点；当前设备青色光晕；离线设备灰点 */
        background: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);

        &.current {
            background: #00c8d4;
            box-shadow: 0 0 0 3px rgba(0, 200, 212, 0.2);
        }

        &.offline {
            background: #c0c6d4;
            box-shadow: 0 0 0 3px rgba(160, 167, 184, 0.16);
        }
    }

    .device-info {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;

        .device-name {
            font-size: 14px;
            color: #1f2430;
        }
    }
}

.self-tip {
    font-size: 12px;
    color: #a3a9b8;
}

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
}

.table-foot {
    margin-top: 12px;
    font-size: 12px;
    color: #a3a9b8;
    text-align: right;
}

@media (max-width: 768px) {
    .account-card {
        flex-wrap: wrap;

        .account-meta {
            width: 100%;
            gap: 24px;
        }
    }
}
</style>

<template>
    <div class="online-page">
        <div class="page-head">
            <div>
                <h2>在线会话</h2>
                <p>查看当前账号在多端的登录情况，可将其他设备踢下线</p>
            </div>
            <el-button :loading="loading" @click="loadSessions">刷新列表</el-button>
        </div>

        <div class="table-wrap">
            <el-table v-loading="loading" :data="sessions" stripe>
                <el-table-column label="设备" min-width="220">
                    <template #default="{ row }">
                        <div class="device-cell">
                            <span class="device-dot" :class="{ current: row.current }"></span>
                            <div class="device-info">
                                <span class="device-name">{{ row.device || '未知设备' }}</span>
                                <el-tag v-if="row.current" size="small" type="success" effect="light">当前会话</el-tag>
                            </div>
                        </div>
                    </template>
                </el-table-column>
                <el-table-column prop="ip" label="IP 地址" min-width="150" />
                <el-table-column prop="loginAt" label="登录时间" min-width="190" />
                <el-table-column label="操作" width="140" align="right">
                    <template #default="{ row }">
                        <el-button v-if="!row.current" type="danger" link @click="handleKick(row as SessionItem)">踢下线</el-button>
                        <span v-else class="self-tip">当前设备</span>
                    </template>
                </el-table-column>
                <template #empty>
                    <div class="empty-tip">暂无在线会话</div>
                </template>
            </el-table>
            <div class="table-foot">共 {{ sessions.length }} 个在线会话</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import auth from '@/api/auth';

interface SessionItem {
    tokenValue: string;
    device: string;
    ip: string;
    userAgent?: string;
    loginAt: string;
    current: boolean;
}

const sessions = ref<SessionItem[]>([]);
const loading = ref(false);

const loadSessions = async () => {
    loading.value = true;
    try {
        const res = await auth.sessions();
        sessions.value = (res?.data || []) as SessionItem[];
    } catch {
        /* 401 等错误已由请求拦截器统一处理 */
    } finally {
        loading.value = false;
    }
};

const handleKick = async (row: SessionItem) => {
    try {
        await ElMessageBox.confirm(`确定将「${row.device || '该设备'}」踢下线吗？`, '踢下线', {
            confirmButtonText: '踢下线',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }
    try {
        await auth.kick({ tokenValue: row.tokenValue });
        ElMessage.success('已将该会话踢下线');
        await loadSessions();
    } catch {
        /* 错误信息已由响应拦截器提示 */
    }
};

onMounted(loadSessions);
</script>

<style lang="less" scoped>
.online-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 22px 24px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    h2 {
        margin: 0 0 6px;
        font-size: 18px;
        font-weight: 600;
        color: #1f2430;
    }

    p {
        margin: 0;
        font-size: 13px;
        color: #8a90a2;
    }
}

.table-wrap {
    padding: 18px 20px 14px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);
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
        background: #c0c6d4;

        &.current {
            background: #00c8d4;
            box-shadow: 0 0 0 3px rgba(0, 200, 212, 0.18);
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
</style>

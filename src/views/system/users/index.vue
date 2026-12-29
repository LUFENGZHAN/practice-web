<template>
    <div class="system-page">
        <div class="page-head">
            <div>
                <h2>用户管理</h2>
                <p>维护后台账号、分配角色与启用状态；禁用或重置密码后该账号会被立即踢下线</p>
            </div>
            <el-button v-if="can('system:user:add')" type="primary" @click="openCreate">新增用户</el-button>
        </div>

        <div class="table-wrap">
            <div class="table-toolbar">
                <el-input
                    v-model.trim="keyword"
                    placeholder="按账号或昵称搜索"
                    clearable
                    style="width: 240px"
                    @keyup.enter="handleSearch"
                    @clear="handleSearch"
                />
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
            </div>

            <el-table v-loading="loading" :data="users" stripe>
                <el-table-column prop="username" label="账号" min-width="130" />
                <el-table-column prop="nickname" label="昵称" min-width="120">
                    <template #default="{ row }">
                        <span>{{ row.nickname || '-' }}</span>
                    </template>
                </el-table-column>
                <el-table-column prop="email" label="邮箱" min-width="170">
                    <template #default="{ row }">
                        <span>{{ row.email || '-' }}</span>
                    </template>
                </el-table-column>
                <el-table-column label="角色" min-width="130">
                    <template #default="{ row }">
                        <el-tag v-if="row.roleName" size="small" :type="row.roleCode === 'admin' ? 'warning' : 'info'" effect="light">
                            {{ row.roleName }}
                        </el-tag>
                        <span v-else class="muted">未分配</span>
                    </template>
                </el-table-column>
                <el-table-column label="状态" width="90">
                    <template #default="{ row }">
                        <el-tag size="small" :type="row.status === 1 ? 'success' : 'danger'" effect="light">
                            {{ row.status === 1 ? '启用' : '禁用' }}
                        </el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="创建时间" min-width="170" />
                <el-table-column label="操作" width="220" align="right">
                    <template #default="{ row }">
                        <el-button v-if="can('system:user:edit')" link type="primary" @click="openEdit(row as UserRow)">编辑</el-button>
                        <el-button v-if="can('system:user:edit')" link type="primary" @click="openResetPassword(row as UserRow)">重置密码</el-button>
                        <el-button
                            v-if="row.id !== currentUserId && can('system:user:delete')"
                            link
                            type="danger"
                            @click="handleDelete(row as UserRow)"
                        >
                            删除
                        </el-button>
                    </template>
                </el-table-column>
                <template #empty>
                    <div class="empty-tip">暂无用户数据</div>
                </template>
            </el-table>

            <div class="table-foot">
                <span>共 {{ total }} 条</span>
                <el-pagination
                    v-model:current-page="page"
                    v-model:page-size="size"
                    :total="total"
                    :page-sizes="[10, 20, 50]"
                    layout="sizes, prev, pager, next"
                    background
                    @current-change="loadUsers"
                    @size-change="handleSizeChange"
                />
            </div>
        </div>

        <!-- 新增 / 编辑用户 -->
        <el-dialog
            v-model="dialogVisible"
            :title="editingId ? '编辑用户' : '新增用户'"
            width="520px"
            destroy-on-close
            :close-on-click-modal="false"
        >
            <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
                <el-form-item label="账号" prop="username">
                    <el-input
                        v-model.trim="form.username"
                        :disabled="!!editingId"
                        placeholder="3-32 位字母、数字或下划线"
                        maxlength="32"
                    />
                </el-form-item>
                <el-form-item v-if="!editingId" label="密码" prop="password">
                    <el-input v-model="form.password" type="password" show-password placeholder="6-32 位" autocomplete="new-password" />
                </el-form-item>
                <el-form-item label="昵称">
                    <el-input v-model.trim="form.nickname" placeholder="显示名称（可选）" maxlength="64" />
                </el-form-item>
                <el-form-item label="邮箱">
                    <el-input v-model.trim="form.email" placeholder="邮箱（可选）" maxlength="128" />
                </el-form-item>
                <el-form-item label="角色">
                    <el-select v-model="form.roleId" placeholder="请选择角色" clearable style="width: 100%">
                        <el-option v-for="item in roleOptions" :key="item.id" :label="item.name" :value="item.id" />
                    </el-select>
                </el-form-item>
                <el-form-item label="状态">
                    <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="禁用" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
            </template>
        </el-dialog>

        <!-- 重置密码 -->
        <el-dialog
            v-model="pwdDialogVisible"
            title="重置密码"
            width="420px"
            destroy-on-close
            :close-on-click-modal="false"
        >
            <p class="pwd-tip">将为账号「{{ pwdTarget?.username }}」设置新密码，该账号在其他设备上的登录会立即失效</p>
            <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="88px">
                <el-form-item label="新密码" prop="password">
                    <el-input v-model="pwdForm.password" type="password" show-password placeholder="6-32 位" autocomplete="new-password" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="pwdDialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="pwdSaving" @click="handleResetPassword">确定</el-button>
            </template>
        </el-dialog>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import systemApi from '@/api/system';
import { useToken } from '@/pinia/modules/pinia-token';

interface UserRow {
    id: number;
    username: string;
    nickname: string | null;
    email: string | null;
    roleId: number | null;
    roleCode: string | null;
    roleName: string | null;
    status: number;
    createdAt: string;
}

interface RoleOption {
    id: number;
    code: string;
    name: string;
}

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);
const currentUserId = computed(() => tokenStore.userInfo?.id);

const loading = ref(false);
const saving = ref(false);
const users = ref<UserRow[]>([]);
const total = ref(0);
const page = ref(1);
const size = ref(10);
const keyword = ref('');

const roleOptions = ref<RoleOption[]>([]);

const dialogVisible = ref(false);
const editingId = ref<number | null>(null);
const formRef = ref<FormInstance>();

const form = reactive<{
    username: string;
    password: string;
    nickname: string;
    email: string;
    roleId: number | null;
    status: number;
}>({
    username: '',
    password: '',
    nickname: '',
    email: '',
    roleId: null,
    status: 1,
});

const rules = computed<FormRules>(() => ({
    username: [
        { required: true, message: '请输入账号', trigger: 'blur' },
        { pattern: /^[a-zA-Z0-9_]{3,32}$/, message: '账号需为 3-32 位字母、数字或下划线', trigger: 'blur' },
    ],
    password: editingId.value
        ? []
        : [
              { required: true, message: '请输入密码', trigger: 'blur' },
              { min: 6, max: 32, message: '密码长度需为 6-32 位', trigger: 'blur' },
          ],
}));

const pwdDialogVisible = ref(false);
const pwdSaving = ref(false);
const pwdTarget = ref<UserRow | null>(null);
const pwdFormRef = ref<FormInstance>();
const pwdForm = reactive({ password: '' });
const pwdRules: FormRules = {
    password: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, max: 32, message: '密码长度需为 6-32 位', trigger: 'blur' },
    ],
};

const loadUsers = async () => {
    loading.value = true;
    try {
        const res = await systemApi.userList({
            keyword: keyword.value || undefined,
            page: page.value,
            size: size.value,
        });
        const data = res?.data || {};
        users.value = (data.list || []) as UserRow[];
        total.value = Number(data.total || 0);
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        loading.value = false;
    }
};

const loadRoleOptions = async () => {
    try {
        const res = await systemApi.roleOptions();
        roleOptions.value = (res?.data || []) as RoleOption[];
    } catch {
        roleOptions.value = [];
    }
};

const handleSearch = () => {
    page.value = 1;
    loadUsers();
};

const handleReset = () => {
    keyword.value = '';
    page.value = 1;
    loadUsers();
};

const handleSizeChange = () => {
    page.value = 1;
    loadUsers();
};

const openCreate = async () => {
    editingId.value = null;
    Object.assign(form, {
        username: '',
        password: '',
        nickname: '',
        email: '',
        roleId: null,
        status: 1,
    });
    dialogVisible.value = true;
    await loadRoleOptions();
};

const openEdit = async (row: UserRow) => {
    editingId.value = row.id;
    Object.assign(form, {
        username: row.username,
        password: '',
        nickname: row.nickname || '',
        email: row.email || '',
        roleId: row.roleId ?? null,
        status: row.status ?? 1,
    });
    dialogVisible.value = true;
    await loadRoleOptions();
};

const handleSave = async () => {
    if (!formRef.value || saving.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    saving.value = true;
    const payload: any = {
        nickname: form.nickname || null,
        email: form.email || null,
        roleId: form.roleId ?? null,
        status: form.status,
    };
    try {
        if (editingId.value) {
            await systemApi.userUpdate(editingId.value, payload);
            ElMessage.success('用户已更新');
            // 若编辑的是当前登录账号，刷新本地用户信息
            if (editingId.value === currentUserId.value) {
                tokenStore.getInformation(true).catch(() => {});
            }
        } else {
            payload.username = form.username;
            payload.password = form.password;
            await systemApi.userCreate(payload);
            ElMessage.success('用户已新增');
        }
        dialogVisible.value = false;
        await loadUsers();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        saving.value = false;
    }
};

const openResetPassword = (row: UserRow) => {
    pwdTarget.value = row;
    pwdForm.password = '';
    pwdDialogVisible.value = true;
};

const handleResetPassword = async () => {
    if (!pwdFormRef.value || !pwdTarget.value || pwdSaving.value) return;
    const valid = await pwdFormRef.value.validate().catch(() => false);
    if (!valid) return;
    pwdSaving.value = true;
    try {
        await systemApi.userResetPassword(pwdTarget.value.id, { password: pwdForm.password });
        ElMessage.success('密码已重置');
        pwdDialogVisible.value = false;
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        pwdSaving.value = false;
    }
};

const handleDelete = async (row: UserRow) => {
    try {
        await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？删除后该账号将无法登录`, '删除用户', {
            confirmButtonText: '删除',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }
    try {
        await systemApi.userDelete(row.id);
        ElMessage.success('用户已删除');
        // 当前页删空后回到上一页
        if (users.value.length === 1 && page.value > 1) {
            page.value -= 1;
        }
        await loadUsers();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

onMounted(() => {
    loadUsers();
});
</script>

<style lang="less" scoped>
.system-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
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

.table-toolbar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
}

.table-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 14px;
    font-size: 12px;
    color: #a3a9b8;
}

.muted {
    font-size: 12px;
    color: #a3a9b8;
}

.pwd-tip {
    margin: 0 0 16px;
    font-size: 13px;
    line-height: 1.6;
    color: #6b7280;
}

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
}
</style>

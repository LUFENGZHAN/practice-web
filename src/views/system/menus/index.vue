<template>
    <div class="system-page">
        <div class="page-head">
            <div>
                <h2>菜单管理</h2>
                <p>简化配置：用「是否页面」开关区分目录与页面；页面权限标识由访问路径自动生成，勾选增删改查即可授予操作权限</p>
            </div>
            <el-button v-if="can('system:menu:add')" type="primary" @click="openCreate()">新增菜单</el-button>
        </div>

        <div class="table-wrap">
            <el-table
                v-loading="loading"
                :data="menus"
                row-key="id"
                default-expand-all
                :tree-props="{ children: 'children' }"
                stripe
            >
                <el-table-column label="菜单名称" min-width="190">
                    <template #default="{ row }">
                        <span>{{ row.title }}</span>
                        <el-tag v-if="row.menuType === 'DIR'" size="small" type="warning" effect="plain" class="type-tag">目录</el-tag>
                        <el-tag v-else-if="row.menuType === 'BUTTON'" size="small" type="info" effect="plain" class="type-tag">操作</el-tag>
                    </template>
                </el-table-column>
                <el-table-column label="路由名称" min-width="120">
                    <template #default="{ row }">
                        <span v-if="row.menuType === 'BUTTON'">-</span>
                        <span v-else>{{ row.name }}</span>
                    </template>
                </el-table-column>
                <el-table-column label="访问路径" min-width="150">
                    <template #default="{ row }">
                        <span>{{ row.path || '-' }}</span>
                    </template>
                </el-table-column>
                <el-table-column label="权限标识" min-width="150">
                    <template #default="{ row }">
                        <el-tag v-if="row.permission" size="small" effect="light">{{ row.permission }}</el-tag>
                        <span v-else class="muted">无需授权</span>
                    </template>
                </el-table-column>
                <el-table-column label="操作权限" min-width="160">
                    <template #default="{ row }">
                        <template v-if="row.menuType === 'PAGE'">
                            <el-tag size="small" effect="plain">查</el-tag>
                            <el-tag
                                v-for="child in buttonChildren(row)"
                                :key="child.id"
                                size="small"
                                type="success"
                                effect="light"
                                class="perm-tag"
                            >
                                {{ child.title }}
                            </el-tag>
                        </template>
                        <span v-else class="muted">-</span>
                    </template>
                </el-table-column>
                <el-table-column prop="sort" label="排序" width="80" />
                <el-table-column label="状态" width="90">
                    <template #default="{ row }">
                        <el-tag size="small" :type="row.status === 1 ? 'success' : 'info'" effect="light">
                            {{ row.status === 1 ? '启用' : '停用' }}
                        </el-tag>
                    </template>
                </el-table-column>
                <el-table-column label="操作" width="220" align="right">
                    <template #default="{ row }">
                        <span v-if="row.menuType === 'BUTTON'" class="muted">随页面维护</span>
                        <template v-else>
                            <el-button
                                v-if="row.menuType === 'DIR' && can('system:menu:add')"
                                link
                                type="primary"
                                @click="openCreate(row as MenuNode)"
                            >
                                新增子菜单
                            </el-button>
                            <el-button v-if="can('system:menu:edit')" link type="primary" @click="openEdit(row as MenuNode)">编辑</el-button>
                            <el-button v-if="can('system:menu:delete')" link type="danger" @click="handleDelete(row as MenuNode)">删除</el-button>
                        </template>
                    </template>
                </el-table-column>
                <template #empty>
                    <div class="empty-tip">暂无菜单数据</div>
                </template>
            </el-table>
        </div>

        <el-dialog
            v-model="dialogVisible"
            :title="editingId ? '编辑菜单' : '新增菜单'"
            width="560px"
            destroy-on-close
            :close-on-click-modal="false"
        >
            <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
                <el-form-item label="是否页面">
                    <el-switch v-model="form.isPage" active-text="页面" inactive-text="目录" />
                    <span class="form-tip">{{ form.isPage ? '页面可访问并自动生成权限标识' : '目录仅用于分组，无需权限' }}</span>
                </el-form-item>
                <el-form-item label="上级菜单">
                    <el-tree-select
                        v-model="form.parentId"
                        :data="parentOptions"
                        check-strictly
                        clearable
                        :render-after-expand="false"
                        placeholder="不选则为顶级菜单"
                        style="width: 100%"
                    />
                </el-form-item>
                <el-form-item label="菜单名称" prop="title">
                    <el-input v-model.trim="form.title" placeholder="如：用户管理" maxlength="64" />
                </el-form-item>
                <el-form-item label="路由名称" prop="name">
                    <el-input v-model.trim="form.name" placeholder="与前端路由 name 对应，如：user" maxlength="64" />
                </el-form-item>
                <el-form-item label="访问路径" prop="path">
                    <el-input
                        v-model.trim="form.path"
                        :placeholder="form.isPage ? '如：/system/user' : '如：/system（可选）'"
                        maxlength="255"
                    />
                </el-form-item>
                <el-form-item v-if="form.isPage" label="权限标识">
                    <div class="perm-preview">
                        <el-tag v-if="permissionPreview" size="small" effect="light">{{ permissionPreview }}</el-tag>
                        <span v-else class="muted">填写访问路径后自动生成</span>
                        <span class="form-tip">无需手动填写</span>
                    </div>
                </el-form-item>
                <el-form-item v-if="form.isPage" label="操作权限">
                    <el-checkbox-group v-model="form.actions" class="action-group">
                        <el-checkbox value="query" disabled>查（查看页面，默认包含）</el-checkbox>
                        <el-checkbox value="add">增（新增，{{ permissionPreview }}:add）</el-checkbox>
                        <el-checkbox value="edit">改（编辑，{{ permissionPreview }}:edit）</el-checkbox>
                        <el-checkbox value="delete">删（删除，{{ permissionPreview }}:delete）</el-checkbox>
                    </el-checkbox-group>
                </el-form-item>
                <el-form-item label="图标">
                    <el-input v-model.trim="form.icon" placeholder="图标标识，如：user" maxlength="64" />
                </el-form-item>
                <el-form-item label="排序">
                    <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" />
                </el-form-item>
                <el-form-item label="状态">
                    <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="dialogVisible = false">取消</el-button>
                <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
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

type MenuType = 'DIR' | 'PAGE' | 'BUTTON';

interface MenuNode {
    id: number;
    parentId: number | null;
    menuType: MenuType;
    title: string;
    name: string;
    path: string | null;
    icon: string | null;
    permission: string | null;
    sort: number;
    status: number;
    children: MenuNode[];
}

interface TreeOption {
    value: number;
    label: string;
    children?: TreeOption[];
}

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);

const loading = ref(false);
const saving = ref(false);
const menus = ref<MenuNode[]>([]);

const dialogVisible = ref(false);
const editingId = ref<number | null>(null);
const formRef = ref<FormInstance>();

const form = reactive<{
    parentId: number | null;
    title: string;
    name: string;
    path: string;
    icon: string;
    sort: number;
    status: number;
    isPage: boolean;
    actions: string[];
}>({
    parentId: null,
    title: '',
    name: '',
    path: '',
    icon: '',
    sort: 0,
    status: 1,
    isPage: true,
    actions: ['query', 'add', 'edit', 'delete'],
});

const rules: FormRules = {
    title: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
    name: [
        { required: true, message: '请输入路由名称', trigger: 'blur' },
        {
            pattern: /^[a-zA-Z][a-zA-Z0-9_-]{1,63}$/,
            message: '2-64 位字母开头，可包含字母、数字、下划线、横线',
            trigger: 'blur',
        },
    ],
    path: [
        {
            validator: (_rule, value, callback) => {
                if (form.isPage && !value) {
                    callback(new Error('页面需填写访问路径，用于自动生成权限标识'));
                } else if (value && !value.startsWith('/')) {
                    callback(new Error('访问路径需以 / 开头'));
                } else {
                    callback();
                }
            },
            trigger: 'blur',
        },
    ],
};

const permissionPreview = computed(() => {
    const source = (form.path || form.name || '').trim();
    if (!source) return '';
    return source
        .replace(/^\/+/, '')
        .replace(/\/+$/, '')
        .split('/')
        .join(':')
        .toLowerCase();
});

const buttonChildren = (row: MenuNode) => (row.children || []).filter((child) => child.menuType === 'BUTTON');

const actionOfButton = (node: MenuNode): string | null => {
    const name = node.name || '';
    const perm = node.permission || '';
    for (const action of ['add', 'edit', 'delete']) {
        if (name.endsWith('_' + action) || perm.endsWith(':' + action)) return action;
    }
    return null;
};

// 上级菜单选项（不包含操作按钮；编辑时排除自身及其子孙，避免形成环）
const parentOptions = computed<TreeOption[]>(() => {
    const build = (list: MenuNode[], excludeId: number | null): TreeOption[] =>
        list
            .filter((item) => item.id !== excludeId && item.menuType !== 'BUTTON')
            .map((item) => {
                const option: TreeOption = { value: item.id, label: item.title };
                if (item.children?.length) {
                    const children = build(item.children, excludeId);
                    if (children.length) option.children = children;
                }
                return option;
            });
    return build(menus.value, editingId.value);
});

const loadMenus = async () => {
    loading.value = true;
    try {
        const res = await systemApi.menuTree();
        menus.value = (res?.data || []) as MenuNode[];
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        loading.value = false;
    }
};

const openCreate = (parent?: MenuNode) => {
    editingId.value = null;
    Object.assign(form, {
        parentId: parent?.id ?? null,
        title: '',
        name: '',
        path: '',
        icon: '',
        sort: 0,
        status: 1,
        isPage: true,
        actions: ['query', 'add', 'edit', 'delete'],
    });
    dialogVisible.value = true;
};

const openEdit = (row: MenuNode) => {
    editingId.value = row.id;
    const actions = ['query'];
    buttonChildren(row).forEach((child) => {
        const action = actionOfButton(child);
        if (action && !actions.includes(action)) actions.push(action);
    });
    Object.assign(form, {
        parentId: row.parentId ?? null,
        title: row.title,
        name: row.name,
        path: row.path || '',
        icon: row.icon || '',
        sort: row.sort ?? 0,
        status: row.status ?? 1,
        isPage: row.menuType !== 'DIR',
        actions,
    });
    dialogVisible.value = true;
};

const handleSave = async () => {
    if (!formRef.value || saving.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    saving.value = true;
    const payload = {
        parentId: form.parentId || null,
        title: form.title,
        name: form.name,
        path: form.path || null,
        icon: form.icon || null,
        sort: form.sort ?? 0,
        status: form.status,
        page: form.isPage,
        actions: form.isPage ? form.actions.filter((action) => action !== 'query') : [],
    };
    try {
        if (editingId.value) {
            await systemApi.menuUpdate(editingId.value, payload);
            ElMessage.success('菜单已更新');
        } else {
            await systemApi.menuCreate(payload);
            ElMessage.success('菜单已新增');
        }
        dialogVisible.value = false;
        await loadMenus();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        saving.value = false;
    }
};

const handleDelete = async (row: MenuNode) => {
    try {
        await ElMessageBox.confirm(`确定删除菜单「${row.title}」吗？`, '删除菜单', {
            confirmButtonText: '删除',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }
    try {
        await systemApi.menuDelete(row.id);
        ElMessage.success('菜单已删除');
        await loadMenus();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

onMounted(() => {
    loadMenus();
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

.muted {
    font-size: 12px;
    color: #a3a9b8;
}

.type-tag {
    margin-left: 6px;
}

.perm-tag {
    margin-left: 6px;
}

.form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: #a3a9b8;
}

.perm-preview {
    display: flex;
    align-items: center;
    gap: 8px;
}

.action-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
}
</style>

<template>
    <div class="system-page">
        <PageHeader
            title="角色管理"
            description="配置角色页面权限：勾选「查」可进入页面，增 / 改 / 删分别控制该页面的按钮显示与接口调用权限"
        >
            <template #actions>
                <el-button v-if="can('system:role:add')" type="primary" @click="openCreate">新增角色</el-button>
            </template>
        </PageHeader>

        <div class="table-wrap">
            <div class="table-toolbar">
                <el-input
                    v-model.trim="keyword"
                    placeholder="按角色名称、编码或描述搜索"
                    clearable
                    style="width: 260px"
                    @keyup.enter="handleSearch"
                    @clear="handleSearch"
                />
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
            </div>
            <el-table :data="roles" stripe>
                <el-table-column prop="code" label="角色编码" min-width="130">
                    <template #default="{ row }">
                        <el-tag size="small" effect="plain">{{ row.code }}</el-tag>
                        <el-tag v-if="isBuiltin(row.code)" size="small" type="info" effect="light" class="builtin-tag">内置</el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="name" label="角色名称" min-width="130" />
                <el-table-column prop="description" label="描述" min-width="200">
                    <template #default="{ row }">
                        <span>{{ row.description || '-' }}</span>
                    </template>
                </el-table-column>
                <el-table-column label="状态" width="90">
                    <template #default="{ row }">
                        <el-tag size="small" :type="row.status === 1 ? 'success' : 'info'" effect="light">
                            {{ row.status === 1 ? '启用' : '停用' }}
                        </el-tag>
                    </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="创建时间" min-width="170" />
                <el-table-column label="操作" width="150" align="right">
                    <template #default="{ row }">
                        <el-button v-if="can('system:role:edit')" link type="primary" @click="openEdit(row as RoleRow)">编辑</el-button>
                        <el-button v-if="!isBuiltin(row.code) && can('system:role:delete')" link type="danger" @click="handleDelete(row as RoleRow)">删除</el-button>
                    </template>
                </el-table-column>
                <template #empty>
                    <div class="empty-tip">{{ appliedKeyword ? '没有匹配的角色' : '暂无角色数据' }}</div>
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
                    @current-change="loadRoles"
                    @size-change="handleSizeChange"
                />
            </div>
        </div>

        <el-dialog
            v-model="dialogVisible"
            :title="editingId ? '编辑角色' : '新增角色'"
            width="620px"
            destroy-on-close
            :close-on-click-modal="false"
        >
            <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
                <el-form-item label="角色编码" prop="code">
                    <el-input
                        v-model.trim="form.code"
                        :disabled="!!editingId"
                        placeholder="如：operator，字母开头可含数字、下划线、冒号、横线"
                        maxlength="32"
                    />
                </el-form-item>
                <el-form-item label="角色名称" prop="name">
                    <el-input v-model.trim="form.name" placeholder="如：运营人员" maxlength="64" />
                </el-form-item>
                <el-form-item label="描述">
                    <el-input v-model.trim="form.description" type="textarea" :rows="2" placeholder="角色用途说明（可选）" maxlength="255" />
                </el-form-item>
                <el-form-item label="状态">
                    <el-switch
                        v-model="form.status"
                        :active-value="1"
                        :inactive-value="0"
                        :disabled="!!editingId && isBuiltin(editingCode)"
                        active-text="启用"
                        inactive-text="停用"
                    />
                    <span v-if="editingId && isBuiltin(editingCode)" class="form-tip">内置角色不能停用</span>
                </el-form-item>
                <el-form-item label="页面权限">
                    <div class="menu-tree-box">
                        <el-tree
                            :data="menus"
                            node-key="id"
                            default-expand-all
                            :props="{ label: 'title', children: 'children', class: treeNodeClass }"
                        >
                            <template #default="{ data }">
                                <div class="perm-node" @click.stop>
                                    <span class="perm-node-title">{{ data.title }}</span>
                                    <el-tag
                                        v-if="data.menuType === 'DIR'"
                                        size="small"
                                        type="warning"
                                        effect="plain"
                                        class="node-tag"
                                    >
                                        目录
                                    </el-tag>
                                    <span v-else-if="!data.permission" class="node-perm">无需授权</span>
                                    <div v-else class="perm-checks">
                                        <el-checkbox
                                            :model-value="isQuery(data.id)"
                                            :disabled="adminEditing"
                                            @change="(val) => toggleQuery(data as MenuNode, !!val)"
                                        >
                                            查
                                        </el-checkbox>
                                        <el-checkbox
                                            v-for="action in availableActions(data as MenuNode)"
                                            :key="action.key"
                                            :model-value="hasAction(data.id, action.key)"
                                            :disabled="adminEditing || !isQuery(data.id)"
                                            @change="(val) => toggleAction(data as MenuNode, action.key, !!val)"
                                        >
                                            {{ action.label }}
                                        </el-checkbox>
                                    </div>
                                </div>
                            </template>
                        </el-tree>
                        <div v-if="!menusLoading && menus.length === 0" class="empty-tip">暂无可分配的菜单</div>
                    </div>
                    <div class="form-tip">
                        {{ adminEditing ? '超级管理员默认拥有全部页面与操作权限' : '勾选「查」后页面可见可进入；增 / 改 / 删控制页面上的按钮显示，后端接口也会校验' }}
                    </div>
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
import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import systemApi from '@/api/system';
import { useToken } from '@/pinia/modules/pinia-token';

interface RoleMenuGrant {
    menuId: string;
    actions: string[];
}

interface RoleRow {
    id: string;
    code: string;
    name: string;
    description: string | null;
    status: number;
    menus: RoleMenuGrant[];
    createdAt: string;
}

interface MenuNode {
    id: string;
    parentId: string | null;
    menuType: 'DIR' | 'PAGE';
    title: string;
    permission: string | null;
    permissions: string[];
    children: MenuNode[];
}

interface GrantState {
    query: boolean;
    actions: string[];
}

const ACTION_DEFS = [
    { key: 'add', label: '增' },
    { key: 'edit', label: '改' },
    { key: 'delete', label: '删' },
];

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);

const saving = ref(false);
const menusLoading = ref(false);
const roles = ref<RoleRow[]>([]);
const menus = ref<MenuNode[]>([]);
const keyword = ref('');
const appliedKeyword = ref('');
const total = ref(0);
const page = ref(1);
const size = ref(10);

const dialogVisible = ref(false);
const editingId = ref<string | null>(null);
const editingCode = ref('');
const adminEditing = ref(false);
const formRef = ref<FormInstance>();
const grants = ref<Record<string, GrantState>>({});

const form = reactive({
    code: '',
    name: '',
    description: '',
    status: 1,
});

const rules: FormRules = {
    code: [
        { required: true, message: '请输入角色编码', trigger: 'blur' },
        {
            pattern: /^[a-zA-Z][a-zA-Z0-9_:\-]{1,31}$/,
            message: '2-32 位字母开头，可包含字母、数字、下划线、冒号、横线',
            trigger: 'blur',
        },
    ],
    name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
};

const isBuiltin = (code: string) => code === 'admin' || code === 'user';

const loadRoles = async () => {
    try {
        const res = await systemApi.roleList({
            keyword: appliedKeyword.value.trim() || undefined,
            page: page.value,
            size: size.value,
        });
        const data = res?.data || {};
        roles.value = (data.list || []) as RoleRow[];
        total.value = Number(data.total || 0);
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

const handleSearch = () => {
    appliedKeyword.value = keyword.value;
    page.value = 1;
    loadRoles();
};

const handleReset = () => {
    keyword.value = '';
    appliedKeyword.value = '';
    page.value = 1;
    loadRoles();
};

const handleSizeChange = () => {
    page.value = 1;
    loadRoles();
};

const loadMenus = async () => {
    menusLoading.value = true;
    try {
        const res = await systemApi.menuTree();
        menus.value = (res?.data || []) as MenuNode[];
    } catch {
        menus.value = [];
    } finally {
        menusLoading.value = false;
    }
};

const collectPages = (list: MenuNode[], result: MenuNode[] = []): MenuNode[] => {
    list.forEach((node) => {
        if (node.menuType === 'PAGE') result.push(node);
        if (node.children?.length) collectPages(node.children, result);
    });
    return result;
};

/** 页面已配置的操作权限（增/改/删） */
const availableActions = (node: MenuNode) => {
    const base = node.permission || '';
    if (!base) return [];
    const perms: string[] = Array.isArray(node.permissions) ? node.permissions : [];
    return ACTION_DEFS.filter((action) => perms.includes(`${base}:${action.key}`));
};

/** 目录无权限，弱化展示 */
const treeNodeClass = (data: MenuNode) => (data.menuType === 'DIR' ? 'dir-node' : '');

const isQuery = (menuId: string) => !!grants.value[menuId]?.query;

const hasAction = (menuId: string, action: string) =>
    !!grants.value[menuId]?.actions.includes(action);

const toggleQuery = (menu: MenuNode, checked: boolean) => {
    if (!checked) {
        const next = { ...grants.value };
        delete next[menu.id];
        grants.value = next;
        return;
    }
    grants.value = {
        ...grants.value,
        [menu.id]: { query: true, actions: grants.value[menu.id]?.actions || [] },
    };
};

const toggleAction = (menu: MenuNode, action: string, checked: boolean) => {
    const current = grants.value[menu.id] || { query: false, actions: [] };
    const actions = checked
        ? Array.from(new Set([...current.actions, action]))
        : current.actions.filter((item) => item !== action);
    const ordered = ACTION_DEFS.map((item) => item.key).filter((key) => actions.includes(key));
    grants.value = {
        ...grants.value,
        [menu.id]: { query: true, actions: ordered },
    };
};

const applyGrants = (row: RoleRow | null) => {
    const next: Record<string, GrantState> = {};
    const pageMap = new Map(collectPages(menus.value).map((node) => [node.id, node]));
    if (row && row.code === 'admin') {
        adminEditing.value = true;
        pageMap.forEach((node) => {
            if (!node.permission) return;
            next[node.id] = {
                query: true,
                actions: availableActions(node).map((action) => action.key),
            };
        });
    } else {
        adminEditing.value = false;
        (row?.menus || []).forEach((grant) => {
            const node = pageMap.get(grant.menuId);
            if (!node || !node.permission) return;
            const allowed = availableActions(node).map((action) => action.key);
            const actions = ACTION_DEFS.map((action) => action.key).filter(
                (key) => allowed.includes(key) && (grant.actions || []).includes(key)
            );
            next[node.id] = { query: true, actions };
        });
    }
    grants.value = next;
};

const openCreate = async () => {
    editingId.value = null;
    editingCode.value = '';
    adminEditing.value = false;
    grants.value = {};
    Object.assign(form, { code: '', name: '', description: '', status: 1 });
    dialogVisible.value = true;
    await loadMenus();
};

const openEdit = async (row: RoleRow) => {
    editingId.value = row.id;
    editingCode.value = row.code;
    Object.assign(form, {
        code: row.code,
        name: row.name,
        description: row.description || '',
        status: row.status ?? 1,
    });
    dialogVisible.value = true;
    await loadMenus();
    applyGrants(row);
};

const handleSave = async () => {
    if (!formRef.value || saving.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    const pageMap = new Map(collectPages(menus.value).map((node) => [node.id, node]));
    const menuGrants: RoleMenuGrant[] = [];
    Object.entries(grants.value).forEach(([menuId, state]) => {
        if (!state.query) return;
        const node = pageMap.get(menuId);
        if (!node || !node.permission) return;
        const allowed = availableActions(node).map((action) => action.key);
        menuGrants.push({
            menuId,
            actions: ACTION_DEFS.map((action) => action.key).filter(
                (key) => allowed.includes(key) && state.actions.includes(key)
            ),
        });
    });

    saving.value = true;
    const payload = {
        code: form.code,
        name: form.name,
        description: form.description || null,
        status: form.status,
        menus: menuGrants,
    };
    try {
        if (editingId.value) {
            await systemApi.roleUpdate(editingId.value, payload);
            ElMessage.success('角色已更新');
        } else {
            await systemApi.roleCreate(payload);
            ElMessage.success('角色已新增');
        }
        dialogVisible.value = false;
        await loadRoles();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        saving.value = false;
    }
};

const handleDelete = async (row: RoleRow) => {
    try {
        await ElMessageBox.confirm(`确定删除角色「${row.name}」吗？`, '删除角色', {
            confirmButtonText: '删除',
            cancelButtonText: '取消',
            type: 'warning',
        });
    } catch {
        return;
    }
    try {
        await systemApi.roleDelete(row.id);
        ElMessage.success('角色已删除');
        if (roles.value.length === 1 && page.value > 1) {
            page.value -= 1;
        }
        await loadRoles();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

onMounted(() => {
    loadRoles();
});
</script>

<style lang="less" scoped>
.system-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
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

.builtin-tag {
    margin-left: 6px;
}

.form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: #a3a9b8;
}

.menu-tree-box + .form-tip {
    margin-left: 0;
    line-height: 1.6;
}

.node-tag {
    margin-left: 6px;
}

.node-perm {
    margin-left: 8px;
    font-size: 12px;
    color: #b0b6c4;
}

.perm-node {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding-right: 8px;
}

.perm-node-title {
    font-size: 13px;
    color: #1f2430;
}

.perm-checks {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;

    :deep(.el-checkbox) {
        height: 24px;
        margin-right: 10px;
    }

    :deep(.el-checkbox__label) {
        padding-left: 4px;
        font-size: 12px;
    }
}

.menu-tree-box {
    width: 100%;
    max-height: 320px;
    padding: 8px 4px;
    overflow: auto;
    border: 1px solid #e3e7f0;
    border-radius: 10px;

    :deep(.el-tree-node__content) {
        height: auto;
        min-height: 32px;
    }
}

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
    text-align: center;
}
</style>

<template>
    <div class="system-page">
        <div class="page-head">
            <div>
                <h2>角色管理</h2>
                <p>配置角色权限：勾选页面 = 可查看（查）；页面下的 增 / 改 / 删 可单独勾选</p>
            </div>
            <el-button v-if="can('system:role:add')" type="primary" @click="openCreate">新增角色</el-button>
        </div>

        <div class="table-wrap">
            <el-table v-loading="loading" :data="roles" stripe>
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
                    <div class="empty-tip">暂无角色数据</div>
                </template>
            </el-table>
        </div>

        <el-dialog
            v-model="dialogVisible"
            :title="editingId ? '编辑角色' : '新增角色'"
            width="580px"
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
                <el-form-item label="菜单权限">
                    <div v-loading="menusLoading" class="menu-tree-box">
                        <el-tree
                            ref="treeRef"
                            :data="menus"
                            show-checkbox
                            check-strictly
                            node-key="id"
                            default-expand-all
                            :props="{ label: 'title', children: 'children', class: treeNodeClass }"
                            @check="handleTreeCheck"
                        >
                            <template #default="{ data }">
                                <span>{{ data.title }}</span>
                                <el-tag v-if="data.menuType === 'PAGE'" size="small" effect="plain" class="node-tag">查</el-tag>
                                <el-tag
                                    v-else-if="data.menuType === 'BUTTON'"
                                    size="small"
                                    type="success"
                                    effect="light"
                                    class="node-tag"
                                >
                                    {{ actionLabel(data as MenuNode) }}
                                </el-tag>
                                <span v-if="data.menuType === 'BUTTON' && data.permission" class="node-perm">{{ data.permission }}</span>
                            </template>
                        </el-tree>
                        <div v-if="!menusLoading && menus.length === 0" class="empty-tip">暂无可分配的菜单</div>
                    </div>
                    <div class="form-tip">勾选页面 = 查（可进入页面查看）；增 / 改 / 删 可单独勾选；勾选操作会自动带上所属页面，取消页面会一并取消其操作</div>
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
import { nextTick, onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import systemApi from '@/api/system';
import { useToken } from '@/pinia/modules/pinia-token';

interface RoleRow {
    id: string;
    code: string;
    name: string;
    description: string | null;
    status: number;
    menuIds: string[];
    createdAt: string;
}

interface MenuNode {
    id: string;
    parentId: string | null;
    menuType: 'DIR' | 'PAGE' | 'BUTTON';
    title: string;
    permission: string | null;
    children: MenuNode[];
}

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);

const loading = ref(false);
const saving = ref(false);
const menusLoading = ref(false);
const roles = ref<RoleRow[]>([]);
const menus = ref<MenuNode[]>([]);

const dialogVisible = ref(false);
const editingId = ref<string | null>(null);
const editingCode = ref('');
const formRef = ref<FormInstance>();
const treeRef = ref<any>();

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
    loading.value = true;
    try {
        const res = await systemApi.roleList();
        roles.value = (res?.data || []) as RoleRow[];
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        loading.value = false;
    }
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

/** 收集菜单树中全部节点 ID，以及 id -> 节点 的映射 */
const collectMenuMeta = (list: MenuNode[], ids: string[] = [], map: Record<string, MenuNode> = {}): { ids: string[]; map: Record<string, MenuNode> } => {
    list.forEach((node) => {
        ids.push(node.id);
        map[node.id] = node;
        if (node.children?.length) collectMenuMeta(node.children, ids, map);
    });
    return { ids, map };
};

const openCreate = async () => {
    editingId.value = null;
    editingCode.value = '';
    Object.assign(form, { code: '', name: '', description: '', status: 1 });
    dialogVisible.value = true;
    await loadMenus();
    await nextTick();
    treeRef.value?.setCheckedKeys([]);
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
    await nextTick();
    // 树使用 check-strictly 精确控制每个节点，勾选页面/按钮均由 handleTreeCheck 联动
    const { ids } = collectMenuMeta(menus.value);
    const validIds = new Set(ids);
    if (row.code === 'admin') {
        treeRef.value?.setCheckedKeys(ids);
    } else {
        treeRef.value?.setCheckedKeys((row.menuIds || []).filter((id) => validIds.has(id)));
    }
};

/** 操作标签：按按钮权限后缀显示 增 / 改 / 删 */
const actionLabel = (node: MenuNode) => {
    const perm = node.permission || '';
    if (perm.endsWith(':add')) return '增';
    if (perm.endsWith(':edit')) return '改';
    if (perm.endsWith(':delete')) return '删';
    return '操作';
};

/** 目录节点无权限，隐藏其复选框 */
const treeNodeClass = (data: MenuNode) => (data.menuType === 'DIR' ? 'dir-node' : '');

/**
 * 勾选联动（简单规则）：
 * - 勾选页面 = 仅获得「查」，不自动勾选增/改/删；
 * - 勾选操作（增/改/删）时自动带上所属页面；
 * - 取消勾选页面时，一并取消该页面下的操作。
 */
const handleTreeCheck = (data: MenuNode, state: { checkedKeys: string[] }) => {
    const checked = state.checkedKeys.includes(data.id);
    if (data.menuType === 'BUTTON') {
        if (checked && data.parentId != null) {
            treeRef.value?.setChecked(data.parentId, true, false);
        }
        return;
    }
    if (data.menuType === 'PAGE' && !checked) {
        (data.children || []).forEach((child) => treeRef.value?.setChecked(child.id, false, false));
    }
};

const handleSave = async () => {
    if (!formRef.value || saving.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    // check-strictly 模式下 getCheckedKeys 即全部被勾选节点，无需再取半选
    const menuIds: string[] = treeRef.value?.getCheckedKeys() || [];

    saving.value = true;
    const payload = {
        code: form.code,
        name: form.name,
        description: form.description || null,
        status: form.status,
        menuIds,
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

// 目录仅用于分组，不参与勾选
:deep(.dir-node .el-checkbox) {
    display: none;
}

.node-perm {
    margin-left: 8px;
    font-size: 12px;
    color: #b0b6c4;
}

.menu-tree-box {
    width: 100%;
    max-height: 260px;
    padding: 8px 4px;
    overflow: auto;
    border: 1px solid #e3e7f0;
    border-radius: 10px;
}

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
    text-align: center;
}
</style>

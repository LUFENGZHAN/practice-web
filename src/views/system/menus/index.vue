<template>
    <div class="system-page">
        <PageHeader title="菜单管理" description="页面从已注册路由中选择，菜单层级可自由摆放；支持导出、导入同步菜单配置">
            <template #actions>
                <el-button v-if="canView" :loading="exporting" @click="handleExport">导出</el-button>
                <el-button v-if="can('system:menu:add') || can('system:menu:edit')" @click="importVisible = true">导入</el-button>
                <el-button v-if="can('system:menu:add')" type="primary" @click="openCreate()">新增菜单</el-button>
            </template>
        </PageHeader>

        <div class="table-wrap">
            <div class="table-toolbar">
                <el-input
                    v-model.trim="keyword"
                    placeholder="按菜单名称、路由名称、路径或权限搜索"
                    clearable
                    style="width: 260px"
                    @keyup.enter="handleSearch"
                    @clear="handleSearch"
                />
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
            </div>
            <el-table :data="menuRows" stripe>
                <el-table-column label="菜单名称" min-width="190">
                    <template #default="{ row }">
                        <span>{{ row.title }}</span>
                        <el-tag v-if="row.menuType === 'DIR'" size="small" type="warning" effect="plain" class="type-tag">目录</el-tag>
                    </template>
                </el-table-column>
                <el-table-column label="上级菜单" min-width="140">
                    <template #default="{ row }">
                        <span>{{ row.parentTitle || '顶级' }}</span>
                    </template>
                </el-table-column>
                <el-table-column label="路由名称" min-width="120">
                    <template #default="{ row }">
                        <span>{{ row.name }}</span>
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
                        <template v-if="row.menuType === 'PAGE' && row.permission">
                            <el-tag size="small" effect="plain">查</el-tag>
                            <el-tag
                                v-for="action in actionTags(row as MenuRow)"
                                :key="action.key"
                                size="small"
                                type="success"
                                effect="light"
                                class="perm-tag"
                            >
                                {{ action.label }}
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
                        <el-button
                            v-if="row.menuType === 'DIR' && can('system:menu:add')"
                            link
                            type="primary"
                            @click="openCreate(toFormMenu(row as MenuRow))"
                        >
                            新增子菜单
                        </el-button>
                        <el-button v-if="can('system:menu:edit')" link type="primary" @click="openEdit(toFormMenu(row as MenuRow))">编辑</el-button>
                        <el-button v-if="can('system:menu:delete')" link type="danger" @click="handleDelete(row as MenuRow)">删除</el-button>
                    </template>
                </el-table-column>
                <template #empty>
                    <div class="empty-tip">{{ appliedKeyword ? '没有匹配的菜单' : '暂无菜单数据' }}</div>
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
                    @current-change="loadMenuList"
                    @size-change="handleSizeChange"
                />
            </div>
        </div>

        <MenuFormDialog
            v-model="formVisible"
            :menu="formMenu"
            :default-parent-id="formParentId"
            :menus="treeMenus"
            @saved="handleReload"
        />
        <MenuImportDialog v-model="importVisible" @imported="handleReload" />
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import systemApi from '@/api/system';
import { useToken } from '@/pinia/modules/pinia-token';
import MenuFormDialog from './components/MenuFormDialog.vue';
import MenuImportDialog from './components/MenuImportDialog.vue';
import type { MenuNode, MenuRow } from './types';

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);
const canView = computed(() => can('system:menu') || can('system:role'));

const exporting = ref(false);
const menuRows = ref<MenuRow[]>([]);
const treeMenus = ref<MenuNode[]>([]);
const keyword = ref('');
const appliedKeyword = ref('');
const total = ref(0);
const page = ref(1);
const size = ref(10);

const formVisible = ref(false);
const formMenu = ref<MenuNode | null>(null);
const formParentId = ref<string | null>(null);
const importVisible = ref(false);

const actionTags = (row: MenuRow) => {
    const base = row.permission || '';
    if (!base) return [];
    const perms: string[] = Array.isArray(row.permissions) ? row.permissions : [];
    return [
        { key: 'add', label: '新增' },
        { key: 'edit', label: '编辑' },
        { key: 'delete', label: '删除' },
    ].filter((action) => perms.includes(`${base}:${action.key}`));
};

const toFormMenu = (row: MenuRow): MenuNode => ({ ...row, children: [] });

const loadMenuList = async () => {
    try {
        const res = await systemApi.menuList({
            keyword: appliedKeyword.value.trim() || undefined,
            page: page.value,
            size: size.value,
        });
        const data = res?.data || {};
        menuRows.value = (data.list || []) as MenuRow[];
        total.value = Number(data.total || 0);
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

const loadMenuTree = async () => {
    try {
        const res = await systemApi.menuTree();
        treeMenus.value = (res?.data || []) as MenuNode[];
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

const handleReload = async () => {
    await Promise.all([loadMenuList(), loadMenuTree()]);
};

const handleSearch = () => {
    appliedKeyword.value = keyword.value;
    page.value = 1;
    loadMenuList();
};

const handleReset = () => {
    keyword.value = '';
    appliedKeyword.value = '';
    page.value = 1;
    loadMenuList();
};

const handleSizeChange = () => {
    page.value = 1;
    loadMenuList();
};

const openCreate = (parent?: MenuNode) => {
    formMenu.value = null;
    formParentId.value = parent?.id ?? null;
    formVisible.value = true;
};

const openEdit = (row: MenuNode) => {
    formMenu.value = row;
    formParentId.value = row.parentId ?? null;
    formVisible.value = true;
};

const handleExport = async () => {
    if (exporting.value) return;
    exporting.value = true;
    try {
        const res = await systemApi.menuExport();
        const data = res?.data || {};
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
        const link = document.createElement('a');
        link.href = url;
        link.download = `menus-${stamp}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        ElMessage.success('菜单已导出');
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        exporting.value = false;
    }
};

const handleDelete = async (row: MenuRow) => {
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
        if (menuRows.value.length === 1 && page.value > 1) {
            page.value -= 1;
        }
        await handleReload();
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    }
};

onMounted(() => {
    loadMenuList();
    loadMenuTree();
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

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
}
</style>

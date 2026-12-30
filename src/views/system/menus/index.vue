<template>
    <div class="system-page">
        <div class="page-head">
            <div>
                <h2>菜单管理</h2>
                <p>页面从已注册路由中选择，菜单层级可自由摆放；支持导出、导入同步菜单配置</p>
            </div>
            <div class="head-actions">
                <el-button v-if="canView" :loading="exporting" @click="handleExport">导出</el-button>
                <el-button v-if="can('system:menu:add') || can('system:menu:edit')" @click="importVisible = true">导入</el-button>
                <el-button v-if="can('system:menu:add')" type="primary" @click="openCreate()">新增菜单</el-button>
            </div>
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
                                v-for="child in buttonChildren(row as MenuNode)"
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

        <MenuFormDialog
            v-model="formVisible"
            :menu="formMenu"
            :default-parent-id="formParentId"
            :menus="menus"
            @saved="loadMenus"
        />
        <MenuImportDialog v-model="importVisible" @imported="loadMenus" />
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import systemApi from '@/api/system';
import { useToken } from '@/pinia/modules/pinia-token';
import MenuFormDialog from './components/MenuFormDialog.vue';
import MenuImportDialog from './components/MenuImportDialog.vue';
import type { MenuNode } from './types';

const tokenStore = useToken();
const can = (permission: string) => tokenStore.hasPermission(permission);
const canView = computed(() => can('system:menu') || can('system:role'));

const loading = ref(false);
const exporting = ref(false);
const menus = ref<MenuNode[]>([]);

const formVisible = ref(false);
const formMenu = ref<MenuNode | null>(null);
const formParentId = ref<string | null>(null);
const importVisible = ref(false);

const buttonChildren = (row: MenuNode) => (row.children || []).filter((child) => child.menuType === 'BUTTON');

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

.head-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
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

.empty-tip {
    padding: 24px 0;
    color: #a3a9b8;
}
</style>

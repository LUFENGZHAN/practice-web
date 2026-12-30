<template>
    <el-dialog
        v-model="visible"
        :title="editingId ? '编辑菜单' : '新增菜单'"
        width="600px"
        destroy-on-close
        :close-on-click-modal="false"
    >
        <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
            <el-form-item label="是否页面">
                <el-switch v-model="form.isPage" active-text="页面" inactive-text="目录" @change="handleIsPageChange" />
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
                <el-input
                    v-model.trim="form.title"
                    placeholder="如：用户管理"
                    maxlength="64"
                    @input="titleTouched = true"
                />
            </el-form-item>

            <template v-if="form.isPage">
                <el-form-item label="访问页面" prop="name">
                    <el-select
                        :model-value="pageValue"
                        :filter-method="handlePageFilter"
                        filterable
                        clearable
                        :fit-input-width="false"
                        popper-class="page-select-popper"
                        placeholder="选择本地项目已注册的页面（显示标题 / 路径 / 路由名称）"
                        style="width: 100%"
                        @update:model-value="handlePagePick"
                        @visible-change="handlePageVisibleChange"
                    >
                        <el-option
                            v-for="page in filteredPageOptions"
                            :key="page.name"
                            :value="page.name"
                            :label="`${page.title}（${page.path}）`"
                            :disabled="page.used"
                        >
                            <div class="page-option">
                                <div class="page-option-head">
                                    <span class="page-option-title">{{ page.title }}</span>
                                    <span class="page-option-flags">
                                        <el-tag v-if="page.hidden" size="small" type="info" effect="plain">隐藏</el-tag>
                                        <el-tag v-if="page.used" size="small" type="warning" effect="plain">已被其他菜单使用</el-tag>
                                    </span>
                                </div>
                                <div class="page-option-sub">
                                    <span class="page-option-path">{{ page.path }}</span>
                                    <span class="page-option-name">{{ page.name }}</span>
                                </div>
                            </div>
                        </el-option>
                    </el-select>
                    <div v-if="matchedPage" class="page-picked">
                        <span class="picked-label">路由名称</span>
                        <code>{{ matchedPage.name }}</code>
                        <span class="picked-label">访问路径</span>
                        <code>{{ matchedPage.path }}</code>
                    </div>
                    <div v-else-if="form.name || form.path" class="page-missing">
                        当前菜单的「{{ form.name || '-' }} / {{ form.path || '-' }}」未在本地项目中注册，请重新选择页面
                    </div>
                    <div v-else class="page-hint">
                        从已注册的页面中选择；菜单可放在任意目录下，不必与路由层级一致
                    </div>
                </el-form-item>
            </template>
            <template v-else>
                <el-form-item label="路由名称" prop="name">
                    <el-input v-model.trim="form.name" placeholder="如：system" maxlength="64" />
                </el-form-item>
                <el-form-item label="访问路径" prop="path">
                    <el-input v-model.trim="form.path" placeholder="如：/system（可选）" maxlength="255" />
                </el-form-item>
            </template>

            <el-form-item v-if="form.isPage" label="权限标识">
                <div class="perm-preview">
                    <el-tag v-if="permissionPreview" size="small" effect="light">{{ permissionPreview }}</el-tag>
                    <span v-else class="muted">选择页面后自动生成</span>
                    <span class="form-tip">无需手动填写</span>
                </div>
            </el-form-item>
            <el-form-item v-if="form.isPage" label="操作权限">
                <el-checkbox-group v-model="form.actions" class="action-group">
                    <el-checkbox value="query" disabled>查（查看页面，默认包含）</el-checkbox>
                    <el-checkbox value="add">增（新增，{{ permissionPreview || '权限标识' }}:add）</el-checkbox>
                    <el-checkbox value="edit">改（编辑，{{ permissionPreview || '权限标识' }}:edit）</el-checkbox>
                    <el-checkbox value="delete">删（删除，{{ permissionPreview || '权限标识' }}:delete）</el-checkbox>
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
            <el-button @click="visible = false">取消</el-button>
            <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
        </template>
    </el-dialog>
</template>

<script lang="ts" setup>
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import systemApi from '@/api/system';
import { getLocalPages, type LocalPage } from '../localPages';
import type { MenuNode, TreeOption } from '../types';

const props = defineProps<{
    modelValue: boolean;
    /** 编辑对象；为空表示新增 */
    menu?: MenuNode | null;
    /** 新增时默认的上级菜单 */
    defaultParentId?: string | null;
    /** 当前完整菜单树：用于上级菜单选项与判断页面是否已被使用 */
    menus: MenuNode[];
}>();

const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void;
    (e: 'saved'): void;
}>();

interface PageOption extends LocalPage {
    used: boolean;
}

const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
});

const localPages = getLocalPages();
const formRef = ref<FormInstance>();
const saving = ref(false);
const editingId = ref<string | null>(null);
const titleTouched = ref(false);
const autoTitle = ref('');
const pageKeyword = ref('');

const form = reactive<{
    parentId: string | null;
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

// 上级菜单选项（编辑时排除自身及其子孙，避免形成环）
const parentOptions = computed<TreeOption[]>(() => {
    const excludeId = props.menu?.id ?? null;
    const build = (list: MenuNode[], exclude: string | null): TreeOption[] =>
        list
            .filter((item) => item.id !== exclude)
            .map((item) => {
                const option: TreeOption = { value: item.id, label: item.title };
                if (item.children?.length) {
                    const children = build(item.children, exclude);
                    if (children.length) option.children = children;
                }
                return option;
            });
    return build(props.menus, excludeId);
});

// 其他菜单已占用的路由名称（路由名称全局唯一）
const usedNames = computed<Set<string>>(() => {
    const names = new Set<string>();
    const walk = (list: MenuNode[]) => {
        list.forEach((node) => {
            if (node.id !== editingId.value) names.add(node.name);
            if (node.children?.length) walk(node.children);
        });
    };
    walk(props.menus);
    return names;
});

const pageOptions = computed<PageOption[]>(() =>
    localPages.map((page) => ({ ...page, used: usedNames.value.has(page.name) }))
);

const filteredPageOptions = computed<PageOption[]>(() => {
    const keyword = pageKeyword.value.trim().toLowerCase();
    if (!keyword) return pageOptions.value;
    return pageOptions.value.filter((page) =>
        [page.title, page.path, page.name].some((text) => text.toLowerCase().includes(keyword))
    );
});

// 当前表单对应的本地页面（路由名称与访问路径都匹配才生效）
const matchedPage = computed<LocalPage | null>(() => {
    if (!form.isPage) return null;
    const name = form.name.trim();
    const path = form.path.trim();
    if (!name || !path) return null;
    return localPages.find((page) => page.name === name && page.path === path) || null;
});

const pageValue = computed(() => matchedPage.value?.name || '');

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

const rules = computed<FormRules>(() => ({
    title: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
    name: [
        {
            validator: (_rule, value, callback) => {
                if (form.isPage) {
                    if (!value) {
                        callback(new Error('请选择本地已注册的页面'));
                    } else if (!matchedPage.value) {
                        callback(new Error('该菜单的路由/路径未在本地项目中注册，请重新选择页面'));
                    } else {
                        callback();
                    }
                    return;
                }
                const name = String(value || '').trim();
                if (!name) {
                    callback(new Error('请输入路由名称'));
                } else if (!/^[a-zA-Z][a-zA-Z0-9_-]{1,63}$/.test(name)) {
                    callback(new Error('2-64 位字母开头，可包含字母、数字、下划线、横线'));
                } else {
                    callback();
                }
            },
            trigger: 'change',
        },
    ],
    path: [
        {
            validator: (_rule, value, callback) => {
                if (form.isPage) {
                    callback();
                    return;
                }
                const path = String(value || '').trim();
                if (path && !path.startsWith('/')) {
                    callback(new Error('访问路径需以 / 开头'));
                } else {
                    callback();
                }
            },
            trigger: 'blur',
        },
    ],
}));

const handlePageFilter = (keyword: string) => {
    pageKeyword.value = keyword;
};

const handlePageVisibleChange = (open: boolean) => {
    if (!open) pageKeyword.value = '';
};

const applyPage = (page: LocalPage) => {
    form.name = page.name;
    form.path = page.path;
    if (!titleTouched.value || form.title === autoTitle.value) {
        form.title = page.title;
        autoTitle.value = page.title;
    }
};

const handlePagePick = (routeName: string | undefined) => {
    if (!routeName) {
        form.name = '';
        form.path = '';
        nextTick(() => formRef.value?.validateField('name').catch(() => {}));
        return;
    }
    const page = localPages.find((item) => item.name === routeName);
    if (!page) return;
    applyPage(page);
    nextTick(() => formRef.value?.validateField('name').catch(() => {}));
};

const handleIsPageChange = () => {
    if (form.isPage && form.name) {
        const byName = localPages.find((page) => page.name === form.name.trim());
        if (byName) applyPage(byName);
    }
    nextTick(() => formRef.value?.clearValidate());
};

const initForm = () => {
    const row = props.menu;
    if (row) {
        editingId.value = row.id;
        const actions = ['query'];
        const perms: string[] = Array.isArray(row.permissions) ? row.permissions : [];
        const base = row.permission || '';
        for (const action of ['add', 'edit', 'delete']) {
            if (perms.includes(`${base}:${action}`) || perms.some((perm) => perm.endsWith(':' + action))) {
                actions.push(action);
            }
        }
        const matched = localPages.find((page) => page.name === row.name && page.path === (row.path || ''));
        autoTitle.value = matched?.title || '';
        titleTouched.value = !!row.title.trim() && row.title !== matched?.title;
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
    } else {
        editingId.value = null;
        autoTitle.value = '';
        titleTouched.value = false;
        Object.assign(form, {
            parentId: props.defaultParentId ?? null,
            title: '',
            name: '',
            path: '',
            icon: '',
            sort: 0,
            status: 1,
            isPage: true,
            actions: ['query', 'add', 'edit', 'delete'],
        });
    }
    pageKeyword.value = '';
    nextTick(() => formRef.value?.clearValidate());
};

watch(
    () => props.modelValue,
    (open) => {
        if (open) initForm();
    }
);

const handleSave = async () => {
    if (!formRef.value || saving.value) return;
    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    saving.value = true;
    const basePermission = permissionPreview.value;
    const permissions = form.isPage && basePermission
        ? [basePermission, ...form.actions.filter((action) => action !== 'query').map((action) => `${basePermission}:${action}`)]
        : [];
    const payload = {
        parentId: form.parentId || null,
        title: form.title,
        name: form.name,
        path: form.path || null,
        icon: form.icon || null,
        sort: form.sort ?? 0,
        status: form.status,
        page: form.isPage,
        permissions,
    };
    try {
        if (editingId.value) {
            await systemApi.menuUpdate(editingId.value, payload);
            ElMessage.success('菜单已更新');
        } else {
            await systemApi.menuCreate(payload);
            ElMessage.success('菜单已新增');
        }
        visible.value = false;
        emit('saved');
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        saving.value = false;
    }
};
</script>

<style lang="less" scoped>
.form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: #a3a9b8;
}

.muted {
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

.page-option {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 4px 0;
    line-height: 1.4;
    min-width: 0;
}

.page-option-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
}

.page-option-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    color: #1f2430;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.page-option-flags {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;

    :deep(.el-tag) {
        flex-shrink: 0;
        white-space: nowrap;
    }
}

.page-option-sub {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    font-size: 12px;
    color: #8a90a2;
}

.page-option-path {
    font-family: Consolas, Monaco, monospace;
}

.page-option-name {
    padding: 0 5px;
    color: #5b6b8c;
    background: #f2f5fa;
    border-radius: 4px;
}

.page-picked {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
    font-size: 12px;
    color: #6b7280;

    code {
        padding: 1px 6px;
        font-family: Consolas, Monaco, monospace;
        color: #1f2430;
        background: #f2f5fa;
        border-radius: 4px;
    }
}

.picked-label {
    color: #a3a9b8;
}

.page-missing {
    margin-top: 6px;
    font-size: 12px;
    line-height: 1.5;
    color: #d97706;
}

.page-hint {
    margin-top: 6px;
    font-size: 12px;
    line-height: 1.5;
    color: #a3a9b8;
}
</style>

<style lang="less">
/* 下拉面板挂载在 body 下，需要全局样式放开选项高度以容纳两行内容 */
.page-select-popper {
    .el-select-dropdown__list {
        padding: 4px 0;
    }

    .el-select-dropdown__item {
        height: auto;
        min-height: 52px;
        padding: 6px 12px;
        line-height: 1.4;
        white-space: normal;
    }
}
</style>

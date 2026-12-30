<template>
    <el-dialog
        v-model="visible"
        title="导入菜单"
        width="520px"
        destroy-on-close
        :close-on-click-modal="false"
    >
        <div class="import-tips">
            <p>导入菜单管理导出的 JSON 文件：已存在则更新，不存在则新增，不会影响当前其他菜单。</p>
        </div>

        <el-upload
            v-model:file-list="fileList"
            drag
            accept=".json,application/json"
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            :on-remove="handleRemove"
            :on-exceed="handleExceed"
        >
            <div class="upload-inner">
                <div class="upload-title">将菜单 JSON 文件拖到此处，或点击选择文件</div>
                <div class="upload-sub">仅支持菜单管理「导出」生成的 .json 文件</div>
            </div>
        </el-upload>

        <div v-if="parseError" class="import-error">{{ parseError }}</div>

        <div v-else-if="parsedMenus" class="import-preview">
            <div class="preview-name">{{ fileName }}</div>
            <div class="preview-meta">
                <span>共 {{ summary.total }} 个节点</span>
                <span>目录 {{ summary.dirs }}</span>
                <span>页面 {{ summary.pages }}</span>
                <span>操作 {{ summary.buttons }}</span>
            </div>
        </div>

        <template #footer>
            <el-button @click="visible = false">取消</el-button>
            <el-button type="primary" :disabled="!parsedMenus" :loading="importing" @click="handleImport">
                开始导入
            </el-button>
        </template>
    </el-dialog>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadFile, UploadUserFile } from 'element-plus';
import systemApi from '@/api/system';

const props = defineProps<{
    modelValue: boolean;
}>();

const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void;
    (e: 'imported'): void;
}>();

const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
});

const fileList = ref<UploadUserFile[]>([]);
const fileName = ref('');
const parsedMenus = ref<any[] | null>(null);
const parseError = ref('');
const importing = ref(false);

const summary = computed(() => {
    let dirs = 0;
    let pages = 0;
    let buttons = 0;
    const walk = (list: any[]) => {
        list.forEach((node) => {
            if (!node || typeof node !== 'object') return;
            if (node.menuType === 'DIR') dirs++;
            else if (node.menuType === 'BUTTON') buttons++;
            else pages++;
            if (Array.isArray(node.children)) walk(node.children);
        });
    };
    if (parsedMenus.value) walk(parsedMenus.value);
    return { dirs, pages, buttons, total: dirs + pages + buttons };
});

const resetState = () => {
    fileList.value = [];
    fileName.value = '';
    parsedMenus.value = null;
    parseError.value = '';
    importing.value = false;
};

watch(
    () => props.modelValue,
    (open) => {
        if (open) resetState();
    }
);

const parseFile = (raw: File) => {
    fileName.value = raw.name;
    parsedMenus.value = null;
    parseError.value = '';
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(String(reader.result || ''));
            const menus = Array.isArray(data) ? data : data?.menus;
            if (!Array.isArray(menus) || menus.length === 0) {
                throw new Error('empty');
            }
            parsedMenus.value = menus;
        } catch {
            parseError.value = '文件内容不是有效的菜单导出 JSON，或其中没有菜单数据';
        }
    };
    reader.onerror = () => {
        parseError.value = '读取文件失败，请重新选择';
    };
    reader.readAsText(raw, 'utf-8');
};

const handleFileChange = (uploadFile: UploadFile) => {
    if (!uploadFile.raw) return;
    parseFile(uploadFile.raw);
};

const handleRemove = () => {
    fileName.value = '';
    parsedMenus.value = null;
    parseError.value = '';
};

const handleExceed = () => {
    ElMessage.warning('一次只能导入一个文件，请先移除已选文件');
};

const handleImport = async () => {
    if (!parsedMenus.value || importing.value) return;
    importing.value = true;
    try {
        const res = await systemApi.menuImport({ menus: parsedMenus.value });
        const result = res?.data || {};
        ElMessage.success(`导入完成：新增 ${result.created ?? 0} 个，更新 ${result.updated ?? 0} 个`);
        visible.value = false;
        emit('imported');
    } catch {
        /* 错误提示已由请求拦截器统一处理 */
    } finally {
        importing.value = false;
    }
};
</script>

<style lang="less" scoped>
.import-tips {
    margin-bottom: 12px;
    padding: 10px 12px;
    font-size: 12px;
    line-height: 1.6;
    color: #6b7280;
    background: #f7f9fc;
    border: 1px solid #eef1f6;
    border-radius: 8px;

    p {
        margin: 0;
    }
}

.upload-inner {
    padding: 10px 0;
}

.upload-title {
    font-size: 13px;
    color: #1f2430;
}

.upload-sub {
    margin-top: 6px;
    font-size: 12px;
    color: #a3a9b8;
}

.import-error {
    margin-top: 10px;
    font-size: 12px;
    line-height: 1.5;
    color: #dc2626;
}

.import-preview {
    margin-top: 12px;
    padding: 10px 12px;
    background: #f7f9fc;
    border: 1px solid #eef1f6;
    border-radius: 8px;
}

.preview-name {
    font-size: 13px;
    color: #1f2430;
    word-break: break-all;
}

.preview-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 6px;
    font-size: 12px;
    color: #8a90a2;
}
</style>

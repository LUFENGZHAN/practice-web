<template>
    <div class="files-page">
        <div class="page-head">
            <div>
                <h2>文件上传</h2>
                <p>支持图片与常见文档、压缩包上传，单个文件不超过 10MB</p>
            </div>
            <el-button v-if="records.length > 0" :disabled="uploadingCount > 0" @click="clearRecords">清空记录</el-button>
        </div>

        <div class="upload-card">
            <el-upload
                class="uploader"
                drag
                multiple
                :show-file-list="false"
                :accept="acceptTypes"
                :before-upload="beforeUpload"
                :http-request="handleUpload"
            >
                <div class="upload-inner">
                    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
                        <path
                            d="M24 32V13m0 0-7 7m7-7 7 7M12 34.5h24"
                            stroke="currentColor"
                            stroke-width="2.4"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                    </svg>
                    <div class="upload-title">点击或拖拽文件到此处上传</div>
                    <div class="upload-tip">支持 jpg / jpeg / png / gif / webp / bmp / pdf / doc / docx / xls / xlsx / ppt / pptx / txt / csv / md / zip / rar / 7z</div>
                    <div class="upload-tip">可同时选择多个文件，单个文件不超过 10MB</div>
                </div>
            </el-upload>
        </div>

        <div class="panel">
            <div class="panel-head">
                <div>
                    <h3>上传记录</h3>
                    <span>本次会话内的上传结果，链接可直接复制、打开或下载</span>
                </div>
                <span>共 {{ records.length }} 个文件</span>
            </div>

            <div v-if="records.length === 0" class="empty-tip">
                暂无上传记录，拖拽或点击上方区域开始上传
            </div>
            <div v-else class="file-list">
                <div v-for="item in records" :key="item.uid" class="file-item">
                    <div class="file-thumb">
                        <el-image
                            v-if="isImage(item) && item.url"
                            :src="item.url"
                            :preview-src-list="[item.url]"
                            fit="cover"
                            preview-teleported
                        />
                        <span v-else class="file-ext">{{ extOf(item.name) }}</span>
                    </div>

                    <div class="file-main">
                        <div class="file-name" :title="item.name">{{ item.name }}</div>
                        <div class="file-meta" :class="item.status">
                            <template v-if="item.status === 'uploading'">上传中 {{ item.percent }}%</template>
                            <template v-else-if="item.status === 'error'">{{ item.error || '上传失败' }}</template>
                            <template v-else>{{ formatSize(item.size) }} · {{ item.contentType || '未知类型' }}</template>
                        </div>
                        <el-progress
                            v-if="item.status === 'uploading'"
                            :percentage="item.percent"
                            :stroke-width="4"
                            :show-text="false"
                        />
                    </div>

                    <div class="file-actions">
                        <template v-if="item.status === 'success'">
                            <el-button link type="primary" @click="copyUrl(item)">复制链接</el-button>
                            <el-button link type="primary" @click="openFile(item)">打开</el-button>
                            <el-button link type="primary" @click="downloadFile(item)">下载</el-button>
                        </template>
                        <el-button v-else-if="item.status === 'error'" link type="primary" @click="retryUpload(item)">重试</el-button>
                        <span v-else class="uploading-tip">上传中…</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import fileApi from '@/api/file';

interface UploadRecord {
    uid: string;
    name: string;
    size: number;
    contentType: string;
    status: 'uploading' | 'success' | 'error';
    percent: number;
    url?: string;
    error?: string;
    file?: File;
}

const ALLOWED_EXTENSIONS = [
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp',
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'txt', 'csv', 'md', 'zip', 'rar', '7z',
];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPT = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',');

const acceptTypes = ACCEPT;
const records = ref<UploadRecord[]>([]);

const uploadingCount = computed(() => records.value.filter((item) => item.status === 'uploading').length);

const extOf = (name: string) => {
    const index = name.lastIndexOf('.');
    const ext = index >= 0 ? name.slice(index + 1) : '';
    return ext ? ext.slice(0, 4).toUpperCase() : 'FILE';
};

const isImage = (item: UploadRecord) => {
    const ext = extOf(item.name).toLowerCase();
    return IMAGE_EXTENSIONS.includes(ext) || item.contentType.startsWith('image/');
};

const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
};

const beforeUpload = (rawFile: File) => {
    const ext = rawFile.name.includes('.') ? rawFile.name.split('.').pop()!.toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
        ElMessage.warning(`不支持的文件类型：.${ext || '未知'}，请上传图片、文档或压缩包`);
        return false;
    }
    if (rawFile.size > MAX_FILE_SIZE) {
        ElMessage.warning(`文件「${rawFile.name}」超过 10MB，无法上传`);
        return false;
    }
    return true;
};

const resolveErrorMessage = (err: any) => {
    const message = err?.response?.data?.msg || err?.msg || err?.message;
    return typeof message === 'string' && message ? message : '上传失败，请重试';
};

const uploadRecord = async (record: UploadRecord) => {
    if (!record.file) return;
    record.status = 'uploading';
    record.percent = 0;
    record.error = '';
    const formData = new FormData();
    formData.append('file', record.file);
    try {
        const res = await fileApi.upload(formData, {
            onUploadProgress: (event: any) => {
                // 计算总大小时优先用进度事件，取不到（如无法获取 Content-Length）时用文件大小兜底
                const total = event?.total || record.size;
                if (total) {
                    record.percent = Math.min(99, Math.round((event.loaded / total) * 100));
                }
            },
        });
        const data = res?.data || {};
        // 后端直接返回完整访问地址（http://host:port/uploads/...），前端不再拼接服务地址
        record.url = data.url;
        record.name = data.name || record.name;
        record.size = data.size ?? record.size;
        record.contentType = data.contentType || record.contentType;
        record.percent = 100;
        record.status = 'success';
        ElMessage.success(`「${record.name}」上传成功`);
    } catch (err) {
        record.status = 'error';
        record.error = resolveErrorMessage(err);
    }
};

/** el-upload 自定义上传：逐个文件调用 /files/upload 并在列表中展示进度与结果 */
const handleUpload = async (options: any) => {
    const raw = options.file as File;
    // 使用 reactive 包裹，后续在异步回调中修改进度/状态才能触发视图更新
    const record = reactive<UploadRecord>({
        uid: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: raw.name,
        size: raw.size,
        contentType: raw.type || '',
        status: 'uploading',
        percent: 0,
        file: raw,
    });
    records.value.unshift(record);
    await uploadRecord(record);
    options.onSuccess?.({});
};

const retryUpload = async (item: UploadRecord) => {
    if (item.status === 'uploading') return;
    await uploadRecord(item);
};

const copyUrl = async (item: UploadRecord) => {
    const url = item.url || '';
    if (!url) return;
    try {
        await navigator.clipboard.writeText(url);
        ElMessage.success('链接已复制');
        return;
    } catch {
        /* 非 HTTPS 等环境降级为 execCommand */
    }
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        ElMessage.success('链接已复制');
    } catch {
        ElMessage.warning(`复制失败，请手动复制：${url}`);
    }
    document.body.removeChild(textarea);
};

const openFile = (item: UploadRecord) => {
    if (item.url) window.open(item.url, '_blank', 'noopener');
};

const downloadFile = (item: UploadRecord) => {
    const url = item.url;
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = item.name;
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const clearRecords = () => {
    if (uploadingCount.value > 0) return;
    records.value = [];
};
</script>

<style lang="less" scoped>
.files-page {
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

.upload-card {
    padding: 20px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);

    .uploader {
        width: 100%;
    }

    :deep(.el-upload) {
        width: 100%;
    }

    :deep(.el-upload-dragger) {
        width: 100%;
        padding: 34px 16px;
        background: #f7fbfc;
        border: 1px dashed #b9dde2;
        border-radius: 14px;
        transition: border-color 0.2s ease, background 0.2s ease;

        &:hover,
        &.is-dragover {
            background: #eef8fa;
            border-color: #00a8b5;
        }
    }

    .upload-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        color: #00a8b5;

        svg {
            width: 46px;
            height: 46px;
            margin-bottom: 4px;
        }

        .upload-title {
            font-size: 15px;
            font-weight: 600;
            color: #1f2430;
        }

        .upload-tip {
            font-size: 12px;
            color: #8a90a2;
            line-height: 1.6;
        }
    }
}

.panel {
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

.empty-tip {
    padding: 28px 0;
    font-size: 13px;
    color: #a3a9b8;
    text-align: center;
}

.file-list {
    display: flex;
    flex-direction: column;
}

.file-item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 4px;
    border-top: 1px solid #f1f4f8;

    &:first-child {
        border-top: none;
    }
}

.file-thumb {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    flex-shrink: 0;
    overflow: hidden;
    background: #eef8fa;
    border-radius: 10px;

    .el-image {
        width: 100%;
        height: 100%;
    }

    .file-ext {
        font-size: 12px;
        font-weight: 700;
        color: #00a8b5;
        letter-spacing: 0.4px;
    }
}

.file-main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;

    .file-name {
        font-size: 14px;
        color: #1f2430;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .file-meta {
        font-size: 12px;
        color: #a3a9b8;

        &.error {
            color: #e5484d;
        }
    }
}

.file-actions {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;

    .uploading-tip {
        font-size: 12px;
        color: #a3a9b8;
    }
}

@media (max-width: 768px) {
    .file-item {
        flex-wrap: wrap;
    }

    .file-actions {
        width: 100%;
        padding-left: 60px;
    }
}
</style>

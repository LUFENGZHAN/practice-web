import type { App } from 'vue';
import { ElLoading, ElMessage, ElMessageBox, ElNotification } from 'element-plus';

const elementGlobals: Record<string, unknown> = {
    $message: ElMessage,
    $notify: ElNotification,
    $notification: ElNotification,
    $msgbox: ElMessageBox,
    $confirm: ElMessageBox.confirm,
    $alert: ElMessageBox.alert,
    $prompt: ElMessageBox.prompt,
    $loading: ElLoading.service,
};

export default {
    install(app: App) {
        Object.entries(elementGlobals).forEach(([key, value]) => {
            app.config.globalProperties[key] = value;
            (window as unknown as Record<string, unknown>)[key] = value;
        });
    },
};

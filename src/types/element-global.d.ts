import type { ElLoading, ElMessage, ElMessageBox, ElNotification } from 'element-plus';

type MessageApi = typeof ElMessage;
type NotifyApi = typeof ElNotification;
type MsgBoxApi = typeof ElMessageBox;
type ConfirmApi = typeof ElMessageBox.confirm;
type AlertApi = typeof ElMessageBox.alert;
type PromptApi = typeof ElMessageBox.prompt;
type LoadingApi = typeof ElLoading.service;

declare global {
    const $message: MessageApi;
    const $notify: NotifyApi;
    const $notification: NotifyApi;
    const $msgbox: MsgBoxApi;
    const $confirm: ConfirmApi;
    const $alert: AlertApi;
    const $prompt: PromptApi;
    const $loading: LoadingApi;

    interface Window {
        $message: MessageApi;
        $notify: NotifyApi;
        $notification: NotifyApi;
        $msgbox: MsgBoxApi;
        $confirm: ConfirmApi;
        $alert: AlertApi;
        $prompt: PromptApi;
        $loading: LoadingApi;
    }
}

declare module 'vue' {
    interface ComponentCustomProperties {
        $message: MessageApi;
        $notify: NotifyApi;
        $notification: NotifyApi;
        $msgbox: MsgBoxApi;
        $confirm: ConfirmApi;
        $alert: AlertApi;
        $prompt: PromptApi;
        $loading: LoadingApi;
    }
}

export {};

import { defineStore } from 'pinia';
import { RouteRecordRaw } from 'vue-router';
import config from '@/config';
import api from '@/api/auth';
interface useTokenType {
    userInfo: any; // 用户信息
    information_auth: string; // 用户token
    routes: RouteRecordRaw[]; // 用户权限
    requests: any[]; // 请求列表
}
export const useToken = defineStore('token', {
    state: (): useTokenType => {
        return {
            userInfo: null, // 用户信息
            information_auth: '', // 用户token
            routes: [] as RouteRecordRaw[], // 用户权限
            requests: [] as any[], // 请求列表
        };
    },
    getters: {
        loading(state) {
            return state.requests.length > 0;
        },
        // 是否拥有指定权限标识；超级管理员的 * 拥有全部权限
        hasPermission: (state) => {
            return (permission: string) => {
                const owned: string[] = Array.isArray(state.userInfo?.permissions) ? state.userInfo.permissions : [];
                return owned.includes('*') || owned.includes(permission);
            };
        },
    },
    actions: {
        setToken(token: string) {
            const session = config.sessionStorage ? sessionStorage : localStorage;
            this.information_auth = token || '';
            if (token) {
                session.setItem(config.tokenField, token);
            } else {
                session.removeItem(config.tokenField);
            }
        },
        // 从本地缓存恢复 token（刷新页面后 store 状态为空）
        restoreToken() {
            if (this.information_auth) return;
            const session = config.sessionStorage ? sessionStorage : localStorage;
            const token = session.getItem(config.tokenField) || '';
            if (token) {
                this.information_auth = token;
            }
        },
        // 清理登录态（token + 用户信息）
        reset() {
            this.setToken('');
            this.userInfo = null;
        },
        async getInformation(force = false) {
            this.restoreToken();
            // 已拿到用户信息时直接复用，避免每次路由跳转都请求 /auth/profile
            if (!force && this.userInfo) return;
            if (!this.information_auth) return;
            try {
                const res = await api.profile();
                this.userInfo = res.data;
            } catch (error) {
                this.reset();
                throw error;
            }
        },
        async logout() {
            try {
                await api.logout();
            } catch {
                /* 接口异常时仍继续清理本地登录态 */
            }
            this.reset();
        },
        setRequests(requests: any) {
            this.requests.push(requests)
        },
        removeRequests() {
            this.requests.pop()
        }
    },
});

export default useToken;

/** 系统管理接口：用户 / 角色 / 菜单（后端按 RBAC 权限校验，无权限返回 403） */
export default {
    // ---------- 用户管理 ----------
    userList(params: { keyword?: string; page?: number; size?: number; paged?: boolean }) {
        return window.request({
            url: '/api/admin/system/users',
            method: 'get',
            params
        })
    },
    userCreate(data: any) {
        return window.request({
            url: '/api/admin/system/users',
            method: 'post',
            data
        })
    },
    userUpdate(id: string, data: any) {
        return window.request({
            url: `/api/admin/system/users/${id}`,
            method: 'put',
            data
        })
    },
    userResetPassword(id: string, data: { password: string }) {
        return window.request({
            url: `/api/admin/system/users/${id}/password`,
            method: 'put',
            data
        })
    },
    userDelete(id: string) {
        return window.request({
            url: `/api/admin/system/users/${id}`,
            method: 'delete'
        })
    },

    // ---------- 角色管理 ----------
    roleList(params?: { keyword?: string; page?: number; size?: number; paged?: boolean }) {
        return window.request({
            url: '/api/admin/system/roles',
            method: 'get',
            params
        })
    },
    roleOptions() {
        return window.request({
            url: '/api/admin/system/roles/options',
            method: 'get'
        })
    },
    roleCreate(data: any) {
        return window.request({
            url: '/api/admin/system/roles',
            method: 'post',
            data
        })
    },
    roleUpdate(id: string, data: any) {
        return window.request({
            url: `/api/admin/system/roles/${id}`,
            method: 'put',
            data
        })
    },
    roleDelete(id: string) {
        return window.request({
            url: `/api/admin/system/roles/${id}`,
            method: 'delete'
        })
    },

    // ---------- 菜单管理 ----------
    menuTree() {
        return window.request({
            url: '/api/admin/system/menus',
            method: 'get'
        })
    },
    menuList(params?: { keyword?: string; page?: number; size?: number; paged?: boolean }) {
        return window.request({
            url: '/api/admin/system/menus/list',
            method: 'get',
            params
        })
    },
    menuCreate(data: any) {
        return window.request({
            url: '/api/admin/system/menus',
            method: 'post',
            data
        })
    },
    menuUpdate(id: string, data: any) {
        return window.request({
            url: `/api/admin/system/menus/${id}`,
            method: 'put',
            data
        })
    },
    menuDelete(id: string) {
        return window.request({
            url: `/api/admin/system/menus/${id}`,
            method: 'delete'
        })
    },
    menuExport() {
        return window.request({
            url: '/api/admin/system/menus/export',
            method: 'get'
        })
    },
    menuImport(data: { menus: any[] }) {
        return window.request({
            url: '/api/admin/system/menus/import',
            method: 'post',
            data
        })
    },
}

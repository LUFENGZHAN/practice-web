/** 系统管理接口：用户 / 角色 / 菜单（后端按 RBAC 权限校验，无权限返回 403） */
export default {
    // ---------- 用户管理 ----------
    userList(params: { keyword?: string; page?: number; size?: number }) {
        return window.request({
            url: '/system/users',
            method: 'get',
            params
        })
    },
    userCreate(data: any) {
        return window.request({
            url: '/system/users',
            method: 'post',
            data
        })
    },
    userUpdate(id: number, data: any) {
        return window.request({
            url: `/system/users/${id}`,
            method: 'put',
            data
        })
    },
    userResetPassword(id: number, data: { password: string }) {
        return window.request({
            url: `/system/users/${id}/password`,
            method: 'put',
            data
        })
    },
    userDelete(id: number) {
        return window.request({
            url: `/system/users/${id}`,
            method: 'delete'
        })
    },

    // ---------- 角色管理 ----------
    roleList() {
        return window.request({
            url: '/system/roles',
            method: 'get'
        })
    },
    roleOptions() {
        return window.request({
            url: '/system/roles/options',
            method: 'get'
        })
    },
    roleCreate(data: any) {
        return window.request({
            url: '/system/roles',
            method: 'post',
            data
        })
    },
    roleUpdate(id: number, data: any) {
        return window.request({
            url: `/system/roles/${id}`,
            method: 'put',
            data
        })
    },
    roleDelete(id: number) {
        return window.request({
            url: `/system/roles/${id}`,
            method: 'delete'
        })
    },

    // ---------- 菜单管理 ----------
    menuTree() {
        return window.request({
            url: '/system/menus',
            method: 'get'
        })
    },
    menuCreate(data: any) {
        return window.request({
            url: '/system/menus',
            method: 'post',
            data
        })
    },
    menuUpdate(id: number, data: any) {
        return window.request({
            url: `/system/menus/${id}`,
            method: 'put',
            data
        })
    },
    menuDelete(id: number) {
        return window.request({
            url: `/system/menus/${id}`,
            method: 'delete'
        })
    },
}

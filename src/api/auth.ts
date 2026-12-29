export default {
    /** 自助注册：新账号默认分配普通用户角色（user） */
    register(data: { username: string; password: string; nickname?: string }) {
        return window.request({
            url: '/auth/register',
            method: 'post',
            data
        })
    },
    /** 生成扫码登录二维码：返回 { ticket, content, expiresIn } */
    qrCreate() {
        return window.request({
            url: '/auth/qr/create',
            method: 'post',
        },false)
    },
    /** Web 端轮询二维码状态：WAITING / SCANNED / CONFIRMED / CANCELED / EXPIRED，CONFIRMED 时携带 token 与 user */
    qrStatus(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/status',
            method: 'get',
            params: data
        },false)
    },
    /** App 端扫码上报（需携带 App 已登录的 token）：Web 端状态变为 SCANNED */
    qrScan(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/scan',
            method: 'post',
            data
        },false)
    },
    /** App 端确认登录（需携带 App 已登录的 token） */
    qrConfirm(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/confirm',
            method: 'post',
            data
        },false)
    },
    /** App 端取消登录（需携带 App 已登录的 token）：本次扫码登录作废 */
    qrCancel(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/cancel',
            method: 'post',
            data
        },false)
    },
    /** 账号密码登录，返回 tokenName / tokenValue / expiresIn / user */
    login(data: { username: string; password: string }) {
        return window.request({
            url: '/auth/login',
            method: 'post',
            data
        })
    },
    /** 当前账号可见菜单树（按 sort 升序）：远程路由模式下用于对页面路由排序 */
    menus() {
        return window.request({
            url: '/auth/menus',
            method: 'get',
        }, false)
    },
    profile(data?: any) {
        return window.request({
            url: '/auth/profile',
            method: 'get',
            params: data
        })
    },
    /** 上传并更新当前登录用户头像（需登录）：data 为 FormData，字段名 file，仅支持图片且不超过 5MB */
    uploadAvatar(data: FormData) {
        return window.request({
            url: '/auth/profile/avatar',
            method: 'post',
            data
        })
    },
    logout() {
        return window.request({
            url: '/auth/logout',
            method: 'post',
        })
    },
    /** 心跳检测：token 被踢下线/过期时返回 401，由请求拦截器统一退出登录 */
    heartbeat() {
        return window.request({
            url: '/auth/heartbeat',
            method: 'get',
        },false)
    },
    /** 当前账号在线会话列表 */
    sessions() {
        return window.request({
            url: '/auth/sessions',
            method: 'get',
        })
    },
    /** 踢指定会话下线 */
    kick(data: { tokenValue: string }) {
        return window.request({
            url: '/auth/sessions/kick',
            method: 'post',
            data
        })
    },

}
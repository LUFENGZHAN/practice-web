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
        })
    },
    /** Web 端轮询二维码状态：WAITING / CONFIRMED / EXPIRED，CONFIRMED 时携带 token 与 user */
    qrStatus(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/status',
            method: 'get',
            params: data
        })
    },
    /** App 端扫码后确认登录（需携带 App 已登录的 token） */
    qrConfirm(data: { ticket: string }) {
        return window.request({
            url: '/auth/qr/confirm',
            method: 'post',
            data
        })
    },
    /** 账号密码登录，返回 tokenName / tokenValue / expiresIn / user */
    login(data: { username: string; password: string }) {
        return window.request({
            url: '/auth/login',
            method: 'post',
            data
        })
    },
    profile(data?: any) {
        return window.request({
            url: '/auth/profile',
            method: 'get',
            params: data
        })
    },
    logout() {
        return window.request({
            url: '/auth/logout',
            method: 'post',
        })
    },
    /** 心跳检测：token 被顶替/踢下线时返回 401，由请求拦截器统一退出登录 */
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
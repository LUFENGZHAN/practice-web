export default {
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
import axios, { AxiosRequestConfig } from 'axios'
import type { App } from 'vue'
import { encrypt, decrypt, debounce } from 'pu-utilsjs'
import router from '@/router' 
const options = {
    tokenHeader: 'Authorization',
    tokenPrefix: 'Bearer ',
    defaultMessage: '接口调用错误，请重试',
    messageField: ['errorMsg', 'msg', 'message','error'],
    codeField: 'code',
    successCode: [0, 200],
    key: 'c6f8a0d1b7c247c9e6d92b349e1c8b58c47a1ab5f6a36fffbf4b39b7459ce61a',
}
// 使用 Token（Authorization 请求头）鉴权，不再依赖 Cookie
// 生产环境同源部署（Nginx 代理 /api/**），直接使用当前站点 origin；开发环境由 .env 的 VITE_BASE_API 指定后端
const baseURL = import.meta.env.PROD
    ? window.location.origin
    : (import.meta.env.VITE_BASE_API || window.location.origin)
const axiosCreate = axios.create({ baseURL, timeout: 15000, withCredentials: false })

axiosCreate.interceptors.request.use(
    config => {
        // 从本地缓存恢复 token（刷新页面后 store 状态为空）
        if (!$store.piniaToken.information_auth) {
            $store.piniaToken.restoreToken()
        }
        if ($store.piniaToken.information_auth && config.headers) {
            config.headers[options.tokenHeader] = `${options.tokenPrefix}${$store.piniaToken.information_auth}`
        }
        if (config.isFormData && !(config.data instanceof FormData)) {
            // 处理formdata
            const fromDate = new FormData()
            for (const [key, value] of Object.entries(config.data)) {
                fromDate.append(key, value as string)
            }
            config.data = fromDate
            config.headers['Content-Type'] = 'application/x-www-form-urlencoded'
        }
        if (config.isEncrypt && config.data) {
            const key = encrypt(config.data, options.key).value
            config.data.p_data = key
            for (let key in config.data) {
                if (key !== 'p_data') {
                    delete config.data[key]
                }
            }
        }
        return config
    },
    error => {
        return Promise.reject(error)
    }
)
const requestMsg = debounce((message: string) => $message.error(message), 500)
axiosCreate.interceptors.response.use(
    config => {
        if (config.data.key) {
            config.data.data = decrypt(config.data.key, options.key)
        }
        if (options.successCode.includes(config.data[options.codeField])) {
            return config.data
        } else {
            return Promise.reject(config.data)
        }
    },
    error => {
        const response = error.response;
        const data = response?.data || {};
        const status = response?.status;
        const messageKey = options.messageField.find(key => data[key]);
        const message = messageKey ? data[messageKey] : options.defaultMessage;

        // 401：未登录 / token 过期 / 被踢下线，清理登录态并跳转登录页
        if (status === 401 || data[options.codeField] === 401) {
            $store.piniaToken.reset()
            const currentRoute = router.currentRoute.value
            if (currentRoute.name !== 'login') {
                const query = currentRoute.fullPath && currentRoute.fullPath !== '/'
                    ? { redirect: currentRoute.fullPath }
                    : undefined
                router.replace({ name: 'login', query }).catch(() => {})
            }
        }
        // 显示消息
        requestMsg(message);
        return Promise.reject(error)
    }
)
const request = (config: AxiosRequestConfig, Loading = true) => {
    if (Loading) {
        $store.piniaToken.setRequests(config.url)
    }
    return axiosCreate.request(config).finally(() => {
        $store.piniaToken.removeRequests()
    })
}
request.get = (url: string, params?: any, config?: AxiosRequestConfig) => {
    return request({ ...config, url, method: 'get', params })
}
request.post = (url: string, data?: any, config?: AxiosRequestConfig) => {
    return request({ ...config, url, method: 'post', data })
}
request.put = (url: string, data?: any, config?: AxiosRequestConfig) => {
    return request({ ...config, url, method: 'put', data })
}
request.delete = (url: string, data?: any, config?: AxiosRequestConfig) => {
    return request({ ...config, url, method: 'delete', data })
}
request.install = (app: App<Element>) => {
    app.config.globalProperties.request = request
    window.request = request
}

declare module 'axios' {
    interface AxiosRequestConfig {
        isFormData?: boolean
        isEncrypt?: boolean
    }
    interface AxiosResponse<T> {
        code: number
        data: T
        message?: string
        msg?: string
    }
}
declare global {
    interface Window {
        request: typeof request
    }
}
export default request

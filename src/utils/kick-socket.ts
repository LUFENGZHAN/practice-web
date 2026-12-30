import { ElMessage } from 'element-plus';
import router from '@/router';
import config from '@/config';
import { useToken } from '@/pinia/modules/pinia-token';

/**
 * 强制下线 WebSocket：
 * 登录后保持 /ws?token=xxx 长连接，被其他设备在「登录设备」中下线（或账号被禁用 / 重置密码）时，
 * 服务端推送 { type: 'KICK_OUT', message }，立即清理登录态并回到登录页
 */
let socket: WebSocket | null = null;
let currentToken = '';
let reconnectTimer: number | null = null;
let heartbeatTimer: number | null = null;
let manualClose = false;

const readCachedToken = () => {
    const store = useToken();
    if (store.information_auth) return store.information_auth;
    const storage = config.sessionStorage ? sessionStorage : localStorage;
    return storage.getItem(config.tokenField) || '';
};

const buildUrl = (token: string) => {
    // 生产环境同源部署，WebSocket 直接使用当前站点 origin 的 /ws；开发环境允许指向 .env 配置的服务地址
    const base = import.meta.env.PROD
        ? window.location.origin
        : (import.meta.env.VITE_BASE_API || window.location.origin);
    const url = new URL('/ws', base);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.searchParams.set('token', token);
    return url.toString();
};

const stopHeartbeat = () => {
    if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
};

const startHeartbeat = (ws: WebSocket) => {
    stopHeartbeat();
    heartbeatTimer = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'PING' }));
        }
    }, 25000);
};

const clearReconnect = () => {
    if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
};

const scheduleReconnect = () => {
    if (reconnectTimer !== null) return;
    reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connectKickSocket();
    }, 3000);
};

/** 主动断开并停止重连（退出登录 / 收到强制下线 / 进入登录页时调用） */
export const disconnectKickSocket = () => {
    manualClose = true;
    clearReconnect();
    stopHeartbeat();
    if (socket) {
        const ws = socket;
        socket = null;
        ws.onopen = null;
        ws.onmessage = null;
        ws.onclose = null;
        ws.onerror = null;
        try {
            ws.close();
        } catch {
            /* 忽略关闭异常 */
        }
    }
    currentToken = '';
};

const handleKickOut = (message?: string) => {
    disconnectKickSocket();
    const store = useToken();
    store.reset();
    ElMessage.warning(message || '你已被强制下线，请重新登录');
    const currentRoute = router.currentRoute.value;
    if (currentRoute.name !== 'login') {
        const query = currentRoute.fullPath && currentRoute.fullPath !== '/'
            ? { redirect: currentRoute.fullPath }
            : undefined;
        router.replace({ name: 'login', query }).catch(() => {});
    }
};

/** 建立强制下线长连接（同 token 已连接时跳过；token 变化后自动重连） */
export const connectKickSocket = () => {
    const token = readCachedToken();
    if (!token) {
        return;
    }
    if (socket && currentToken === token
        && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        return;
    }
    clearReconnect();
    manualClose = false;
    stopHeartbeat();
    if (socket) {
        const old = socket;
        socket = null;
        old.onopen = null;
        old.onmessage = null;
        old.onclose = null;
        old.onerror = null;
        try {
            old.close();
        } catch {
            /* 忽略关闭异常 */
        }
    }
    currentToken = token;
    let ws: WebSocket;
    try {
        ws = new WebSocket(buildUrl(token));
    } catch {
        scheduleReconnect();
        return;
    }
    socket = ws;
    ws.onopen = () => {
        if (socket === ws) startHeartbeat(ws);
    };
    ws.onmessage = (event) => {
        if (socket !== ws) return;
        try {
            const data = JSON.parse(String(event.data || '{}'));
            if (data?.type === 'KICK_OUT') {
                handleKickOut(data.message);
            }
        } catch {
            /* 忽略非 JSON 消息 */
        }
    };
    ws.onclose = () => {
        if (socket !== ws) return;
        socket = null;
        stopHeartbeat();
        // 非主动关闭且本地仍有登录态时延迟重连（断网 / 服务重启场景）
        if (!manualClose && readCachedToken()) {
            scheduleReconnect();
        }
    };
    ws.onerror = () => {
        /* 连接异常由 onclose 统一重连 */
    };
};

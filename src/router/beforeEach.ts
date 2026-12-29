import router from './index';
import config from '@/config';
import { setRouters, state } from './setRouters';
import { recordQuickEntry } from '@/utils/quick-entry';
import { connectKickSocket, disconnectKickSocket } from '@/utils/kick-socket';

const toLogin = (next: any, to: any) => {
    const query = to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : undefined;
    next({ name: 'login', query });
};

// 全局前置守卫：校验登录态（Token）、拉取用户信息、首次登录时动态注册路由
router.beforeEach(async (to, _from, next) => {
    try {
        if (to.meta?.title) document.title = to.meta.title;
        $store.piniaRouters.setActive(to.path as string || '');

        const is_login = config.loginRoute.includes(to.name as string || '');
        // 刷新页面后从本地缓存恢复 token
        $store.piniaToken.restoreToken();

        // 已登录：保持强制下线 WebSocket 连接（同 token 幂等）；未登录进入登录页时断开残留连接
        if ($store.piniaToken.information_auth) {
            connectKickSocket();
        } else if (to.name === 'login') {
            disconnectKickSocket();
        }

        // 回到登录页时重置路由状态，保证换账号登录后按新账号权限重新注册路由
        if (to.name === 'login') {
            state.First_login = true;
        }

        if (config.needLogin && !is_login) {
            if (!$store.piniaToken.information_auth) {
                return toLogin(next, to);
            }
            if (!$store.piniaToken.userInfo) {
                try {
                    await $store.piniaToken.getInformation();
                } catch {
                    return toLogin(next, to);
                }
            }
        }

        // 已登录时访问登录页，直接进入后台
        if (to.name === 'login' && $store.piniaToken.information_auth) {
            try {
                await $store.piniaToken.getInformation();
                if ($store.piniaToken.information_auth) {
                    return next('/');
                }
            } catch {
                /* token 失效时停留在登录页 */
            }
        }

        if (state.First_login && !is_login) {
            await setRouters(config.remote);
            return next({ ...to, replace: true });
        }
        next();
    } catch (error) {
        // 守卫异常时只回登录页（静态路由），避免重定向到未注册路由形成循环请求
        next({ name: 'login' });
    }
});

// 记录用户访问行为，用于工作台动态快捷入口（排除登录页、404、工作台本身与全屏页）
router.afterEach((to) => {
    const name = String(to.name || '');
    if (!name || ['login', 'NotFound', 'home'].includes(name)) return;
    if (to.meta?.isFullPage) return;
    const userId = $store.piniaToken.userInfo?.id;
    if (!userId) return;
    recordQuickEntry(userId, {
        path: to.path,
        name,
        title: to.meta?.title || name,
    });
});

import router from './index';
import config from '@/config';
import { setRouters, state } from './setRouters';
// 添加beforeEach钩子，用于打印路径和来源路径
router.beforeEach(async (to, from, next) => {
    try {
        if (to.meta?.title) document.title = to.meta.title;
        $store.piniaRouters.setActive(to.path as string || '');
        const is_login = config.loginRoute.includes(to.name as string || '');

        if (config.needLogin && !is_login) {
            if (!$store.piniaToken.userInfo) {
                await $store.piniaToken.getInformation();
            }
            if (!$store.piniaToken.information_auth) {
                return next({ name: 'login' });
            }
        }
        if (state.First_login && !is_login) {
            await setRouters(config.remote);
            return next({ ...to, replace: true });
        }
        next();
    } catch (error) {
        // 获取用户信息失败时回登录页，避免重定向到不存在的路由导致循环请求
        next({ name: 'login' });
    }
});

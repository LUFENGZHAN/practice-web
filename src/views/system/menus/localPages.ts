import type { RouteRecordRaw } from 'vue-router';

/** 本地已注册的页面（来自 src/router/modules/*.ts） */
export interface LocalPage {
    /** 路由名称，对应菜单的路由名称 name */
    name: string;
    /** 页面标题（route.meta.title） */
    title: string;
    /** 完整访问路径，如 /system/user */
    path: string;
    /** 是否隐藏页面（仅不在侧边栏展示，仍可作为菜单路由） */
    hidden: boolean;
}

const routeModules = import.meta.glob('/src/router/modules/*.ts', { eager: true }) as Record<
    string,
    { default?: RouteRecordRaw[] }
>;

const normalizePath = (parentPath: string, routePath: string): string => {
    const raw = String(routePath || '').trim();
    if (!raw) return parentPath || '/';
    if (raw.startsWith('/')) return raw;
    const base = parentPath === '/' ? '' : parentPath.replace(/\/+$/, '');
    return `${base}/${raw}`.replace(/\/{2,}/g, '/');
};

const collectPages = (routes: RouteRecordRaw[], parentPath: string, result: LocalPage[]) => {
    routes.forEach((route: any) => {
        const fullPath = normalizePath(parentPath, route?.path);
        if (route?.component && route?.name) {
            result.push({
                name: String(route.name),
                title: String(route?.meta?.title || route?.meta?.tagTitle || route.name),
                path: fullPath,
                hidden: !!route?.meta?.hidden,
            });
        }
        if (Array.isArray(route?.children) && route.children.length) {
            collectPages(route.children, fullPath, result);
        }
    });
};

let cachedPages: LocalPage[] | null = null;

/** 扫描本地路由模块，列出所有可选择的页面（仅含带组件与路由名称的叶子/页面路由） */
export const getLocalPages = (): LocalPage[] => {
    if (cachedPages) return cachedPages;
    const pages: LocalPage[] = [];
    Object.keys(routeModules)
        .sort()
        .forEach((key) => {
            const routes = routeModules[key]?.default;
            if (Array.isArray(routes)) {
                collectPages(routes, '', pages);
            }
        });
    // 隐藏页面（如个人中心）排在后面，但同样可选择
    cachedPages = pages
        .map((page, index) => ({ page, index }))
        .sort((a, b) => Number(a.page.hidden) - Number(b.page.hidden) || a.index - b.index)
        .map(({ page }) => page);
    return cachedPages;
};

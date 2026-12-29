import router, { asyncRoutes, routesPathMatch } from './index';
import { RouteRecordSingleViewWithChildren,RouteRecordRaw } from 'vue-router';
import useRouters from '@/pinia/modules/pinia-router';
import { useToken } from '@/pinia/modules/pinia-token';
export let state = {
	First_login: true,
};
export const filterTree = (routes:RouteRecordRaw[]) =>{
    return routes.filter(v => v.meta && !v.meta.hidden ).map(v => {
        if (v.children) {
            v.children = filterTree(v.children);
        }
        return v;
    })
}
export const flatten = (arr: RouteRecordRaw[]) =>{
    let result:RouteRecordRaw[] = [];
    function flat(arr: RouteRecordRaw[],path?:string,breadcrumb = '') {
        arr.forEach((e:any) => {
            e.path = e.path.includes('/') ? e.path : '/' + e.path;
            const label = e.meta?.title || e.meta?.tagTitle || '' as string
            const newbreadcrumb = breadcrumb ? breadcrumb +'/' + label : label
            if (path) {
                e.path = path + e.path;
            }
            e.breadcrumb = newbreadcrumb;
            if (e.children) {
                flat(e.children,e.path,newbreadcrumb);
            } else {
                result.push(e);
            }
        });
    }
    flat(arr)
    return result;
};

/**
 * 按用户权限标识过滤路由：
 * - 路由未声明 meta.permissions 视为无需授权；
 * - 用户权限包含 '*'（超级管理员）时全部可见；
 * - 父级路由的子路由全部被过滤时，父级一并隐藏，避免出现空目录。
 * 返回浅拷贝后的节点，避免每次登录重复修改原始 asyncRoutes
 */
export const filterByPermission = (routes: RouteRecordRaw[], owned: string[]): RouteRecordRaw[] => {
	const result: RouteRecordRaw[] = [];
	routes.forEach((route) => {
		const required = route.meta?.permissions;
		if (required && required.length > 0 && !owned.includes('*')) {
			const allowed = required.some((p) => owned.includes(p));
			if (!allowed) return;
		}
		const copy: RouteRecordRaw = { ...route };
		if (route.children) {
			copy.children = filterByPermission(route.children, owned);
			if (copy.children.length === 0) return;
		}
		result.push(copy);
	});
	return result;
};

export const setRouters = async (is_login = false) => {
	const setRouter = useRouters();
	const tokenStore = useToken();
	// 按当前用户权限过滤可访问路由（无权限的路由不会注册，直接访问会落到 404）
	const owned: string[] = Array.isArray(tokenStore.userInfo?.permissions) ? tokenStore.userInfo.permissions : [];
	const allowedRoutes = filterByPermission(asyncRoutes, owned);
	// 先扁平化全部可访问路由（包含 meta.hidden 的页面，如个人中心）用于注册；
	// 左侧菜单树再过滤掉 hidden 路由，保证隐藏页面可访问但不进入菜单
	const ArrFlatten = flatten(allowedRoutes);
	setRouter.setRoutes(filterTree(allowedRoutes));
	const rootconfig: RouteRecordSingleViewWithChildren = {
		// 路径
		path: '/',
		// 路由名称
		name: 'index',
		redirect: () => ({ name: ArrFlatten[0]?.name as string }),
		// 组件
		component: () => import('@/components/Layout/index.vue'),
		children: [],
	};
	setRouter.setFlatten(ArrFlatten);
	router.addRoute(rootconfig);
	ArrFlatten.forEach((route:RouteRecordRaw) => {
		if (router.hasRoute(route.name || '')) {
			router.removeRoute(route.name || '');
		}
        if (route.meta?.isFullPage) {
		    router.addRoute( route);
            return
        }
		router.addRoute('index', route);
	});
	routesPathMatch.forEach(e => router.addRoute(e));
	state.First_login = false;
};

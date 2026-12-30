import router, { asyncRoutes, routesPathMatch } from './index';
import { RouteRecordSingleViewWithChildren,RouteRecordRaw } from 'vue-router';
import useRouters from '@/pinia/modules/pinia-router';
import { useToken } from '@/pinia/modules/pinia-token';
import api from '@/api/auth';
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

interface RemoteMenuNode {
	name?: string;
	path?: string | null;
	title?: string;
	children?: RemoteMenuNode[];
}

/**
 * 按后端菜单树（sort 升序）对本地路由排序：同层路由按菜单中出现的先后顺序排列，
 * 未在菜单中出现的路由保持原有相对顺序排在后面
 */
export const sortByRemoteMenus = (routes: RouteRecordRaw[], menus: RemoteMenuNode[]): RouteRecordRaw[] => {
	const ranks = new Map<string, number>();
	let cursor = 0;
	const walk = (nodes: RemoteMenuNode[]) => {
		nodes.forEach((node) => {
			const rank = cursor++;
			const name = String(node?.name || '').trim();
			const path = String(node?.path || '').trim();
			if (name && !ranks.has(name)) ranks.set(name, rank);
			if (path && path !== '/' && !ranks.has(path)) ranks.set(path, rank);
			if (Array.isArray(node?.children) && node.children.length) walk(node.children);
		});
	};
	walk(menus || []);
	if (ranks.size === 0) return routes;
	const rankOf = (route: RouteRecordRaw): number => {
		const name = String(route.name || '').trim();
		if (name && ranks.has(name)) return ranks.get(name)!;
		const path = '/' + String(route.path || '').replace(/^\/+/, '');
		if (path !== '/' && ranks.has(path)) return ranks.get(path)!;
		return Number.MAX_SAFE_INTEGER;
	};
	return routes
		.map((route, index) => ({ route, index, rank: rankOf(route) }))
		.sort((a, b) => a.rank - b.rank || a.index - b.index)
		.map(({ route }) => {
			if (route.children?.length) {
				return { ...route, children: sortByRemoteMenus(route.children, menus) };
			}
			return route;
		});
};

/**
 * 将后端菜单标题覆盖到本地路由 meta.title（按路由名称优先、其次按完整路径匹配），
 * 仅替换标题，组件、权限、隐藏等本地路由配置保持不变
 */
export const applyRemoteTitles = (
	routes: RouteRecordRaw[],
	byName: Map<string, string>,
	byPath: Map<string, string>,
	parentPath = '',
): RouteRecordRaw[] =>
	routes.map((route) => {
		const rawPath = String(route.path || '');
		const fullPath = rawPath.startsWith('/')
			? rawPath
			: `${parentPath}/${rawPath}`.replace(/\/+/g, '/');
		const name = String(route.name || '').trim();
		const title = (name && byName.get(name)) || byPath.get(fullPath);
		const copy: RouteRecordRaw = { ...route };
		if (title) {
			copy.meta = { ...(route.meta || {}), title };
		}
		if (route.children?.length) {
			copy.children = applyRemoteTitles(route.children, byName, byPath, fullPath);
		}
		return copy;
	});

const collectRemoteTitles = (menus: RemoteMenuNode[]) => {
	const byName = new Map<string, string>();
	const byPath = new Map<string, string>();
	const walk = (nodes: RemoteMenuNode[]) => {
		nodes.forEach((node) => {
			const title = String(node?.title || '').trim();
			if (title) {
				const name = String(node?.name || '').trim();
				const path = String(node?.path || '').trim();
				if (name && !byName.has(name)) byName.set(name, title);
				if (path && !byPath.has(path)) byPath.set(path, title);
			}
			if (Array.isArray(node?.children) && node.children.length) walk(node.children);
		});
	};
	walk(menus || []);
	return { byName, byPath };
};

/** 远程路由模式：拉取后端菜单树并同步标题、调整顺序，失败时回退本地配置，不影响页面访问 */
const applyRemote = async (routes: RouteRecordRaw[], remote: boolean): Promise<RouteRecordRaw[]> => {
	if (!remote) return routes;
	try {
		const res: any = await api.menus();
		const menus: RemoteMenuNode[] = Array.isArray(res?.data) ? res.data : [];
		if (!menus.length) return routes;
		const { byName, byPath } = collectRemoteTitles(menus);
		const titled = applyRemoteTitles(routes, byName, byPath);
		return sortByRemoteMenus(titled, menus);
	} catch {
		return routes;
	}
};

export const setRouters = async (remote = false) => {
	const setRouter = useRouters();
	const tokenStore = useToken();
	// 按当前用户权限过滤可访问路由（无权限的路由不会注册，直接访问会落到 404）
	const owned: string[] = Array.isArray(tokenStore.userInfo?.permissions) ? tokenStore.userInfo.permissions : [];
	const allowedRoutes = filterByPermission(asyncRoutes, owned);
	// 开启远程路由时同步后端菜单标题，并按菜单管理中的排序调整路由与左侧菜单顺序
	const orderedRoutes = await applyRemote(allowedRoutes, remote);
	// 先扁平化全部可访问路由（包含 meta.hidden 的页面，如个人中心）用于注册；
	// 左侧菜单树再过滤掉 hidden 路由，保证隐藏页面可访问但不进入菜单
	const ArrFlatten = flatten(orderedRoutes);
	setRouter.setRoutes(filterTree(orderedRoutes));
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

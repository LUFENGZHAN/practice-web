import { RouteRecordRaw } from 'vue-router';
const routes: Array<RouteRecordRaw> = [
	{
		path: 'system',
		name: 'system',
		meta: {
			title: '系统管理',
		},
        redirect: '/system/menu',
		children: [
			{
				path: 'menu',
				name: 'menu',
				meta: {
					title: '菜单管理',
                    keepAlive:true,
                    // 角色被授予「菜单管理」菜单（权限标识 system:menu）后才可见可访问
                    permissions:['system:menu']

				},
				component: () => import('@/views/system/menus/index.vue'),
			},
			{
				path: 'role',
				name: 'role',
				meta: {
					title: '角色管理',
                    permissions:['system:role']

				},
				component: () => import('@/views/system/roles/index.vue'),
			},
			{
				path: 'user',
				name: 'user',
				meta: {
					title: '用户管理',
                    permissions:['system:user']
				},
				component: () => import('@/views/system/users/index.vue'),
			},
		],
	},
];
export default routes;

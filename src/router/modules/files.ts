import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
    {
        path: 'files',
        name: 'files',
        meta: {
            title: '文件上传',
            keepAlive: true,
            // 角色被授予「文件上传」菜单（权限标识 files）后才可见可访问
            permissions: ['files'],
        },
        component: () => import('@/views/files/index.vue'),
    },
];

export default routes;

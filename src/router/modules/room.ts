import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
    {
        path: 'room',
        name: 'room',
        meta: {
            title: '房间管理',
        },
        redirect: '/room/workbench',
        children: [
            {
                path: 'workbench',
                name: 'roomWorkbench',
                meta: {
                    title: '房间工作台',
                    keepAlive: true,
                    permissions: ['room:workbench'],
                },
                component: () => import('@/views/room/workbench/index.vue'),
            },
            {
                path: 'list',
                name: 'roomList',
                meta: {
                    title: '房间列表',
                    keepAlive: true,
                    permissions: ['room:list'],
                },
                component: () => import('@/views/room/list/index.vue'),
            },
        ],
    },
];

export default routes;

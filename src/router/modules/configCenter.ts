import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
    {
        path: 'config',
        name: 'config',
        meta: {
            title: '配置中心',
        },
        redirect: '/config/overview',
        children: [
            {
                path: 'overview',
                name: 'configOverview',
                meta: {
                    title: '配置总览',
                    keepAlive: true,
                    permissions: ['config:overview'],
                },
                component: () => import('@/views/config/overview/index.vue'),
            },
            {
                path: 'models',
                name: 'modelList',
                meta: {
                    title: '模型管理',
                    keepAlive: true,
                    permissions: ['config:models'],
                },
                component: () => import('@/views/config/models/index.vue'),
            },
            {
                path: 'scene',
                name: 'sceneEditor',
                meta: {
                    title: '场景编排',
                    keepAlive: true,
                    permissions: ['config:scene'],
                },
                component: () => import('@/views/config/scene/index.vue'),
            },
        ],
    },
];

export default routes;

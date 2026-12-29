import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
    {
        path: 'home',
        name: 'home',
        meta: {
            title: '工作台',
        },
        component: () => import('@/views/home/index.vue'),
    },
];

export default routes;

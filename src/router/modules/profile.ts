import { RouteRecordRaw } from 'vue-router';

const routes: Array<RouteRecordRaw> = [
    {
        path: 'profile',
        name: 'profile',
        meta: {
            title: '个人中心',
            // 入口在右上角头像下拉菜单，不在左侧菜单展示
            hidden: true,
            hiddenInTag: true,
        },
        component: () => import('@/views/profile/index.vue'),
    },
];

export default routes;

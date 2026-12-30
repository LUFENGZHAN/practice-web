// 引入App.vue组件
import App from './App.vue';
// 引入createApp函数
import { createApp } from 'vue';
// 使用createApp函数创建app
const app = createApp(App);
import '@/assets/less/index.less';
import request from './request';
app.use(request);
import pinia from './pinia';
// 使用app.use函数引入pinia
app.use(pinia);

import '@/router/beforeEach';
import router from './router';
app.use(router);
import api from './api';
app.use(api);


import directive from 'vuejs-directive'
app.use(directive);


import 'element-plus/dist/index.css'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

app.use(ElementPlus, { locale: zhCn })
import elementGlobal from './plugins/element-global';
app.use(elementGlobal);
// 挂载app
app.mount('#app');

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import apiAutoImport from 'api-auto-import/vite';
import legacy from '@vitejs/plugin-legacy';

import path from 'path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));
// api-auto-import 的 import 入口实际是 CJS 文件，在原生 ESM 下 default 会指向整个 exports 对象
const apiAuto = (apiAutoImport as unknown as { default?: typeof apiAutoImport }).default ?? apiAutoImport;

export default defineConfig({
    plugins: [
        vue(),
        legacy({
            targets: ['defaults', 'not IE 11'],
            additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
            modernPolyfills: ['es.promise.finally'],
        }),
        apiAuto({
            resolveAliasName: '@/api',
            outFile: 'index',
            isdefault: false,
        }),
        AutoImport({
            imports: [
                'vue',
                'vue-router',
                'pinia',
                {
                    'element-plus': [
                        'ElMessage',
                        'ElNotification',
                        'ElMessageBox',
                        'ElLoading',
                    ],
                },
            ],
            resolvers: [ElementPlusResolver()],
        }),
        Components({
            dirs: [path.resolve(srcDir, 'components/common')],
            resolvers: [ElementPlusResolver()],
        }),
    ],
    base: './',
    resolve: {
        alias: {
            '@': srcDir,
        },
    },
    optimizeDeps: {
        exclude: ['electron'],
    },
    server: {
        host: true,
        port: 8888,
        hmr: {
            overlay: false,
        },
        proxy: {
            // 开发环境与生产 Nginx 保持一致：/api/** -> 后端并去掉 /api 前缀
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
                rewrite: (requestPath) => requestPath.replace(/^\/api/, ''),
            },
            '/uploads': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
            '/ws': {
                target: 'ws://localhost:8080',
                ws: true,
            },
        },
    },
    build: {
        chunkSizeWarningLimit: 2000,
    },
});

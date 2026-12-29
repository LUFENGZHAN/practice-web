import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import process from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '..');

const pkgPath = path.join(rootDir, 'package.json');
const outputPath = path.join(rootDir, 'public', 'version.json');

const packageJson = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const currentVersion = packageJson.version;

// 指定读取 .env.production
const env = dotenv.config({
    path: path.join(rootDir, '.env.production')
});
if (env.error) {
    throw env.error;
}
const baseApi = env.parsed?.VERSION_API?.trim();

if (!baseApi) {
    console.warn("⚠️ 未配置 VERSION_API，跳过版本校验。");
}

const remoteVersionUrl = baseApi ? `${baseApi.replace(/\/$/, '')}/version.json` : '';
if (baseApi) {
    console.log("远程版本地址：", remoteVersionUrl);
}

function parseVersion (version) {
    return version.split('.').map(Number);
}

function compareVersion (a, b) {

    const aa = parseVersion(a);
    const bb = parseVersion(b);

    const len = Math.max(aa.length, bb.length);

    for (let i = 0; i < len; i++) {

        const av = aa[i] || 0;
        const bv = bb[i] || 0;

        if (av > bv) return 1;
        if (av < bv) return -1;
    }

    return 0;
}

async function main () {

    let needCheck = !!baseApi;

    if (!baseApi) {
        needCheck = false;
    }

    try {

        if (!needCheck) {
            throw new Error('VERSION_API 未配置');
        }

        console.log("正在检查线上版本...");

        const response = await fetch(`${remoteVersionUrl}?t=${Date.now()}`, {
            cache: "no-store"
        });

        // 文件不存在
        if (response.status === 404) {
            console.warn("⚠️ 线上 version.json 不存在，跳过版本校验。");
            needCheck = false;
        } else if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        if (needCheck) {

            const remote = await response.json();

            console.log("线上版本：", remote.version);
            console.log("当前版本：", currentVersion);

            if (compareVersion(currentVersion, remote.version) <= 0) {

                console.error(
                    `\n❌ 版本校验失败\n当前版本：${currentVersion}\n线上版本：${remote.version}\n`
                );

                process.exit(1);
            }

            console.log("✅ 版本校验通过");
        }

    } catch (err) {

        const errorMessage = err instanceof Error ? err.message : String(err);
        console.warn("⚠️ 无法获取线上版本，跳过版本校验。");
        if (errorMessage && errorMessage !== 'VERSION_API 未配置') {
            console.warn(`原因：${errorMessage}`);
        }
    }

    // ===== 始终生成本地 version.json =====

    const versionInfo = {
        version: currentVersion,
        buildTime: new Date().toISOString(),
        timestamp: Date.now()
    };

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    fs.writeFileSync(
        outputPath,
        JSON.stringify(versionInfo, null, 2),
        "utf8"
    );

    console.log("✔ 已生成 version.json");
}

main();
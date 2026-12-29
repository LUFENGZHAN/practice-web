<template>
    <div class="login-page">
        <div class="login-bg" :style="{ backgroundImage: `url(${loginBg})` }"></div>
        <div class="login-mask"></div>
        <div class="glow glow-1"></div>
        <div class="glow glow-2"></div>

        <div class="login-wrapper">
            <section class="login-hero">
                <div class="hero-badge">ALL IN ONE · 创作与互动平台</div>
                <h1 class="hero-title">把想法搭成世界<br /><span>让互动自然发生</span></h1>
                <p class="hero-desc">
                    从 3D 场景搭建到即时聊天，从后台配置到 App 端体验，常用能力集中在一个平台，随需组合、按需扩展。
                </p>
                <ul class="hero-points">
                    <li><span class="point-label">3D 编辑器</span>拖拽摆放物品与场景，所见即所得</li>
                    <li><span class="point-label">即时互动</span>聊天消息实时送达，沟通更自然</li>
                    <li><span class="point-label">多端协同</span>后台配置与 App 端同步，随时接入新模块</li>
                </ul>

                <div class="hero-modules" aria-hidden="true">
                    <span class="module-chip chip-3d">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8Z"
                                stroke="currentColor"
                                stroke-width="1.6"
                                stroke-linejoin="round"
                            />
                            <path d="M4 7.4 12 12l8-4.6M12 12v9.2" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
                        </svg>
                    </span>
                    <span class="module-chip chip-chat">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path
                                d="M4.5 6.2A2.7 2.7 0 0 1 7.2 3.5h9.6a2.7 2.7 0 0 1 2.7 2.7v5.6a2.7 2.7 0 0 1-2.7 2.7H11l-4.3 3.3v-3.3h-.5a2.7 2.7 0 0 1-2.7-2.7V6.2Z"
                                stroke="currentColor"
                                stroke-width="1.6"
                                stroke-linejoin="round"
                            />
                            <path d="M8.2 8h7.6M8.2 11.2h4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                        </svg>
                    </span>
                    <span class="module-chip chip-app">
                        <svg viewBox="0 0 24 24" fill="none">
                            <rect x="7" y="2.8" width="10" height="18.4" rx="2.4" stroke="currentColor" stroke-width="1.6" />
                            <path d="M10.5 18h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                        </svg>
                    </span>
                </div>
            </section>

            <section class="login-card">
                <div class="card-header">
                    <h2>{{ mode === 'login' ? '欢迎回来' : '创建账号' }}</h2>
                    <p>{{ mode === 'login' ? '登录你的账号，继续今天的创作与协作' : '注册一个普通用户账号，立即开始使用平台' }}</p>
                </div>

                <template v-if="mode === 'login'">
                    <div class="login-tabs">
                        <button
                            type="button"
                            class="tab-btn"
                            :class="{ active: activeTab === 'account' }"
                            @click="activeTab = 'account'"
                        >
                            账号登录
                        </button>
                        <button
                            type="button"
                            class="tab-btn"
                            :class="{ active: activeTab === 'qr' }"
                            @click="activeTab = 'qr'"
                        >
                            扫码登录
                        </button>
                    </div>

                    <el-form
                        v-if="activeTab === 'account'"
                        ref="formRef"
                        :model="form"
                        :rules="rules"
                        class="login-form"
                        size="large"
                        @keyup.enter="handleSubmit"
                    >
                        <el-form-item prop="username">
                            <el-input
                                v-model.trim="form.username"
                                placeholder="请输入账号"
                                clearable
                                autocomplete="username"
                            >
                                <template #prefix>
                                    <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.42 0-8 2.24-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.76-3.58-5-8-5Z"
                                            stroke="currentColor"
                                            stroke-width="1.8"
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                        />
                                    </svg>
                                </template>
                            </el-input>
                        </el-form-item>

                        <el-form-item prop="password">
                            <el-input
                                v-model="form.password"
                                type="password"
                                placeholder="请输入密码"
                                show-password
                                autocomplete="current-password"
                            >
                                <template #prefix>
                                    <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M7 10V8a5 5 0 0 1 10 0v2m-11 0h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm6 4v2"
                                            stroke="currentColor"
                                            stroke-width="1.8"
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                        />
                                    </svg>
                                </template>
                            </el-input>
                        </el-form-item>

                        <div class="form-extra">
                            <el-checkbox v-model="form.remember">记住账号</el-checkbox>
                            <span class="link" @click="onForgot">忘记密码？</span>
                        </div>

                        <el-button
                            class="submit-btn"
                            type="primary"
                            :loading="loading"
                            @click="handleSubmit"
                        >
                            {{ loading ? '登录中...' : '登 录' }}
                        </el-button>
                    </el-form>

                    <div v-else class="qr-panel">
                        <div class="qr-box" :class="{ 'is-dim': qrStatus === 'EXPIRED' || qrStatus === 'ERROR' || qrStatus === 'CONFIRMED' || qrStatus === 'CANCELED' }">
                            <img v-if="qrImage" :src="qrImage" alt="登录二维码" class="qr-image" />
                            <div v-if="qrStatus === 'loading'" class="qr-cover">正在生成二维码…</div>
                            <div v-else-if="qrStatus === 'SCANNED'" class="qr-cover is-scanned">
                                <span class="cover-title">已扫描</span>
                                <span class="cover-desc">请在 App 上点击「确认登录」</span>
                            </div>
                            <div v-else-if="qrStatus === 'CONFIRMED'" class="qr-cover">
                                <span class="cover-title">已确认登录</span>
                            </div>
                            <div v-else-if="qrStatus === 'CANCELED'" class="qr-cover">
                                <span class="cover-title">已取消登录</span>
                                <span class="cover-desc">你在 App 上取消了本次登录</span>
                                <el-button size="small" type="primary" @click="startQr">刷新二维码</el-button>
                            </div>
                            <div v-else-if="qrStatus === 'EXPIRED'" class="qr-cover">
                                <span class="cover-title">二维码已过期</span>
                                <el-button size="small" type="primary" @click="startQr">刷新二维码</el-button>
                            </div>
                            <div v-else-if="qrStatus === 'ERROR'" class="qr-cover">
                                <span class="cover-title">二维码获取失败</span>
                                <el-button size="small" type="primary" @click="startQr">重新获取</el-button>
                            </div>
                        </div>
                        <p class="qr-tip">
                            <template v-if="qrStatus === 'WAITING'">请使用 App 扫描二维码，并在 App 端确认登录</template>
                            <template v-else-if="qrStatus === 'SCANNED'">已扫描，请在手机上确认登录</template>
                            <template v-else-if="qrStatus === 'CONFIRMED'">已确认，正在登录…</template>
                            <template v-else-if="qrStatus === 'CANCELED'">已取消登录，请点击刷新二维码后重试</template>
                            <template v-else-if="qrStatus === 'EXPIRED'">二维码有效期为 2 分钟，过期后请点击刷新</template>
                            <template v-else-if="qrStatus === 'ERROR'">网络异常或服务不可用，请稍后重试</template>
                            <template v-else>二维码生成中，请稍候…</template>
                        </p>
                    </div>
                </template>

                <el-form
                    v-else
                    ref="registerFormRef"
                    :model="registerForm"
                    :rules="registerRules"
                    class="login-form register-form"
                    size="large"
                    @keyup.enter="handleRegister"
                >
                    <el-form-item prop="username">
                        <el-input
                            v-model.trim="registerForm.username"
                            placeholder="请输入账号（3-32 位字母、数字或下划线）"
                            clearable
                            autocomplete="username"
                        >
                            <template #prefix>
                                <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.42 0-8 2.24-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.76-3.58-5-8-5Z"
                                        stroke="currentColor"
                                        stroke-width="1.8"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    />
                                </svg>
                            </template>
                        </el-input>
                    </el-form-item>

                    <el-form-item prop="nickname">
                        <el-input
                            v-model.trim="registerForm.nickname"
                            placeholder="请输入昵称（可选，默认同账号）"
                            clearable
                            maxlength="64"
                        >
                            <template #prefix>
                                <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M5 19c.5-3 3.4-4.6 7-4.6s6.5 1.6 7 4.6M12 11a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z"
                                        stroke="currentColor"
                                        stroke-width="1.8"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    />
                                </svg>
                            </template>
                        </el-input>
                    </el-form-item>

                    <el-form-item prop="password">
                        <el-input
                            v-model="registerForm.password"
                            type="password"
                            placeholder="请输入密码（6-32 位）"
                            show-password
                            autocomplete="new-password"
                        >
                            <template #prefix>
                                <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M7 10V8a5 5 0 0 1 10 0v2m-11 0h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm6 4v2"
                                        stroke="currentColor"
                                        stroke-width="1.8"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    />
                                </svg>
                            </template>
                        </el-input>
                    </el-form-item>

                    <el-form-item prop="confirmPassword">
                        <el-input
                            v-model="registerForm.confirmPassword"
                            type="password"
                            placeholder="请再次输入密码"
                            show-password
                            autocomplete="new-password"
                        >
                            <template #prefix>
                                <svg class="field-icon" viewBox="0 0 24 24" fill="none">
                                    <path
                                        d="M7 10V8a5 5 0 0 1 10 0v2m-11 0h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm6 4v2"
                                        stroke="currentColor"
                                        stroke-width="1.8"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    />
                                </svg>
                            </template>
                        </el-input>
                    </el-form-item>

                    <el-button
                        class="submit-btn"
                        type="primary"
                        :loading="registerLoading"
                        @click="handleRegister"
                    >
                        {{ registerLoading ? '注册中...' : '注 册' }}
                    </el-button>
                </el-form>

                <div class="switch-line">
                    <template v-if="mode === 'login'">
                        还没有账号？<span class="link" @click="toRegister">立即注册</span>
                    </template>
                    <template v-else>
                        已有账号？<span class="link" @click="toLoginMode">返回登录</span>
                    </template>
                </div>

                <div class="card-footer">© {{ year }} {{ appInfo.name }} · 一个平台，多种可能</div>
            </section>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { toDataURL } from 'qrcode';
import auth from '@/api/auth';
import config from '@/config';
import { useToken } from '@/pinia/modules/pinia-token';
import loginBg from '@/assets/images/login.jpeg';

const appInfo = config.app;

const REMEMBER_KEY = 'practice_web_remember_username';

const router = useRouter();
const route = useRoute();
const tokenStore = useToken();

const formRef = ref<FormInstance>();
const registerFormRef = ref<FormInstance>();
const loading = ref(false);
const registerLoading = ref(false);
const year = new Date().getFullYear();

// 登录 / 注册模式与登录方式（账号密码 / 扫码）
const mode = ref<'login' | 'register'>('login');
const activeTab = ref<'account' | 'qr'>('account');

const form = reactive({
    username: '',
    password: '',
    remember: true,
});

const rules: FormRules = {
    username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
    password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于 6 位', trigger: 'blur' },
    ],
};

const registerForm = reactive({
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
});

const registerRules: FormRules = {
    username: [
        { required: true, message: '请输入账号', trigger: 'blur' },
        { pattern: /^[a-zA-Z0-9_]{3,32}$/, message: '账号需为 3-32 位字母、数字或下划线', trigger: 'blur' },
    ],
    nickname: [{ max: 64, message: '昵称不能超过 64 个字符', trigger: 'blur' }],
    password: [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, max: 32, message: '密码长度需为 6-32 位', trigger: 'blur' },
    ],
    confirmPassword: [
        { required: true, message: '请再次输入密码', trigger: 'blur' },
        {
            validator: (_rule, value, callback) => {
                if (value !== registerForm.password) {
                    callback(new Error('两次输入的密码不一致'));
                } else {
                    callback();
                }
            },
            trigger: 'blur',
        },
    ],
};

onMounted(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
        form.username = saved;
        form.remember = true;
    }
});

/** 登录成功后统一处理：存 token / 用户信息、记住账号、跳转 */
const completeLogin = async (payload: any, rememberUsername?: string) => {
    const token = payload?.tokenValue || payload?.token || '';
    if (!token) throw new Error('登录响应异常，未获取到登录凭证');
    tokenStore.setToken(token);
    if (payload?.user) tokenStore.userInfo = payload.user;

    if (rememberUsername !== undefined) {
        if (form.remember) {
            localStorage.setItem(REMEMBER_KEY, rememberUsername);
        } else {
            localStorage.removeItem(REMEMBER_KEY);
        }
    }

    ElMessage.success('登录成功');
    const redirect =
        typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
            ? route.query.redirect
            : '/';
    router.replace(redirect);
};

const handleSubmit = async () => {
    if (!formRef.value || loading.value) return;

    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    loading.value = true;
    try {
        const res = await auth.login({ username: form.username, password: form.password });
        // 后端返回 { tokenName, tokenValue, expiresIn, user }
        await completeLogin(res?.data, form.username);
    } catch (error: any) {
        // HTTP 错误已由响应拦截器统一提示，这里只处理非 HTTP 错误
        if (!error?.isAxiosError) {
            const msg = error?.message || error?.msg || error?.errorMsg || '登录失败，请检查账号或密码';
            ElMessage.error(msg);
        }
    } finally {
        loading.value = false;
    }
};

const handleRegister = async () => {
    if (!registerFormRef.value || registerLoading.value) return;
    const valid = await registerFormRef.value.validate().catch(() => false);
    if (!valid) return;

    registerLoading.value = true;
    try {
        await auth.register({
            username: registerForm.username,
            password: registerForm.password,
            nickname: registerForm.nickname || undefined,
        });
        ElMessage.success('注册成功，请使用新账号登录');
        // 注册后回到账号登录并带上刚注册的账号
        mode.value = 'login';
        activeTab.value = 'account';
        form.username = registerForm.username;
        form.password = '';
        registerForm.password = '';
        registerForm.confirmPassword = '';
    } catch (error: any) {
        if (!error?.isAxiosError) {
            ElMessage.error(error?.msg || error?.message || '注册失败，请稍后重试');
        }
    } finally {
        registerLoading.value = false;
    }
};

// ---------------- 扫码登录 ----------------
// 流程：create 拿 ticket 与二维码内容 -> 本地渲染二维码 -> 每 2 秒轮询 status；
// App 扫码上报 /qr/scan 后为 SCANNED（已扫描待确认），App 确认 /qr/confirm 后为 CONFIRMED（携带登录 token），
// App 取消 /qr/cancel 后为 CANCELED；SCANNED 阶段继续轮询等待确认或取消
const qrLoading = ref(false);
const qrImage = ref('');
const qrTicket = ref('');
const qrStatus = ref<'loading' | 'WAITING' | 'SCANNED' | 'CONFIRMED' | 'CANCELED' | 'EXPIRED' | 'ERROR'>('loading');
let qrPollTimer: ReturnType<typeof setInterval> | null = null;
let qrExpireTimer: ReturnType<typeof setTimeout> | null = null;

const stopQrTimers = () => {
    if (qrPollTimer) {
        clearInterval(qrPollTimer);
        qrPollTimer = null;
    }
    if (qrExpireTimer) {
        clearTimeout(qrExpireTimer);
        qrExpireTimer = null;
    }
};

const pollQr = async () => {
    if (!qrTicket.value || (qrStatus.value !== 'WAITING' && qrStatus.value !== 'SCANNED')) return;
    try {
        const res = await auth.qrStatus({ ticket: qrTicket.value });
        const data = res?.data || {};
        if (data.status === 'CONFIRMED') {
            stopQrTimers();
            qrStatus.value = 'CONFIRMED';
            try {
                await completeLogin(data);
            } catch (error: any) {
                qrStatus.value = 'ERROR';
                ElMessage.error(error?.message || '扫码登录失败，请重试');
            }
        } else if (data.status === 'SCANNED') {
            qrStatus.value = 'SCANNED';
        } else if (data.status === 'WAITING') {
            qrStatus.value = 'WAITING';
        } else if (data.status === 'CANCELED') {
            stopQrTimers();
            qrStatus.value = 'CANCELED';
        } else if (data.status === 'EXPIRED') {
            stopQrTimers();
            qrStatus.value = 'EXPIRED';
        }
    } catch {
        /* 网络抖动时等待下次轮询，二维码过期由定时器兑底 */
    }
};

const startQr = async () => {
    stopQrTimers();
    qrStatus.value = 'loading';
    qrImage.value = '';
    qrTicket.value = '';
    qrLoading.value = true;
    try {
        const res = await auth.qrCreate();
        const data = res?.data || {};
        if (!data.ticket || !data.content) throw new Error('获取二维码失败');
        qrTicket.value = data.ticket;
        qrImage.value = await toDataURL(String(data.content), {
            width: 220,
            margin: 1,
            color: { dark: '#0d1229', light: '#ffffff' },
        });
        qrStatus.value = 'WAITING';
        const expiresIn = Number(data.expiresIn) > 0 ? Number(data.expiresIn) : 120;
        qrExpireTimer = setTimeout(() => {
            if (qrStatus.value === 'WAITING' || qrStatus.value === 'SCANNED') {
                stopQrTimers();
                qrStatus.value = 'EXPIRED';
            }
        }, expiresIn * 1000);
        qrPollTimer = setInterval(pollQr, 2000);
    } catch (error: any) {
        qrStatus.value = 'ERROR';
        if (!error?.isAxiosError) {
            ElMessage.error(error?.msg || error?.message || '获取二维码失败');
        }
    } finally {
        qrLoading.value = false;
    }
};

watch(activeTab, (tab) => {
    if (mode.value === 'login' && tab === 'qr') {
        startQr();
    } else {
        stopQrTimers();
    }
});

watch(mode, (next) => {
    stopQrTimers();
    if (next === 'register') {
        activeTab.value = 'account';
    }
});

const toRegister = () => {
    mode.value = 'register';
};

const toLoginMode = () => {
    mode.value = 'login';
};

onBeforeUnmount(() => {
    stopQrTimers();
});

const onForgot = () => {
    ElMessage.info('请联系系统管理员重置密码');
};
</script>

<style lang="less" scoped>
.login-page {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #0b1026;
}

.login-bg {
    position: absolute;
    inset: -4%;
    background-size: cover;
    background-position: center;
    transform: scale(1.04);
    animation: bg-zoom 18s ease-in-out infinite alternate;
}

.login-mask {
    position: absolute;
    inset: 0;
    background: linear-gradient(
        135deg,
        rgba(10, 14, 40, 0.86) 0%,
        rgba(45, 25, 90, 0.68) 45%,
        rgba(0, 120, 140, 0.45) 100%
    );
}

.glow {
    position: absolute;
    border-radius: 50%;
    filter: blur(90px);
    opacity: 0.55;
    pointer-events: none;

    &.glow-1 {
        width: 380px;
        height: 380px;
        top: -120px;
        left: -80px;
        background: #6c5ce7;
    }

    &.glow-2 {
        width: 420px;
        height: 420px;
        right: -140px;
        bottom: -160px;
        background: #00c8d4;
        opacity: 0.4;
    }
}

.login-wrapper {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 80px;
    width: min(1120px, 100%);
    padding: 0 48px;
    box-sizing: border-box;
}

.login-hero {
    position: relative;
    flex: 1;
    max-width: 520px;
    color: #fff;
    animation: fade-up 0.7s ease both;

    .hero-badge {
        display: inline-flex;
        align-items: center;
        padding: 6px 14px;
        margin-bottom: 24px;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 2px;
        color: #9df3fb;
        background: rgba(0, 200, 212, 0.14);
        border: 1px solid rgba(157, 243, 251, 0.35);
        border-radius: 999px;
        backdrop-filter: blur(6px);
    }

    .hero-title {
        font-size: 46px;
        font-weight: 700;
        line-height: 1.25;
        letter-spacing: 1px;
        margin-bottom: 20px;
        background: linear-gradient(120deg, #ffffff 20%, #a5f3fc 80%);
        -webkit-background-clip: text;
        background-clip: text;
        -webkit-text-fill-color: transparent;

        span {
            background: linear-gradient(120deg, #7de8f5 0%, #8b9cff 100%);
            -webkit-background-clip: text;
            background-clip: text;
            -webkit-text-fill-color: transparent;
        }
    }

    .hero-desc {
        font-size: 15px;
        line-height: 1.8;
        color: rgba(255, 255, 255, 0.78);
        margin-bottom: 32px;
    }

    .hero-points {
        margin: 0;
        padding: 0;
        list-style: none;

        li {
            position: relative;
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
            padding-left: 26px;
            margin-bottom: 14px;
            font-size: 14px;
            color: rgba(255, 255, 255, 0.88);

            &::before {
                content: '';
                position: absolute;
                left: 0;
                top: 50%;
                width: 14px;
                height: 14px;
                transform: translateY(-50%);
                border-radius: 50%;
                background: rgba(0, 200, 212, 0.25);
                box-shadow: inset 0 0 0 4px rgba(0, 200, 212, 0.85);
            }
        }

        .point-label {
            display: inline-flex;
            align-items: center;
            padding: 2px 10px;
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.5px;
            color: #9df3fb;
            background: rgba(0, 200, 212, 0.16);
            border: 1px solid rgba(0, 200, 212, 0.35);
            border-radius: 6px;
        }
    }

    .hero-modules {
        position: absolute;
        right: -36px;
        bottom: -74px;
        width: 200px;
        height: 150px;
        pointer-events: none;
    }

    .module-chip {
        position: absolute;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 62px;
        height: 62px;
        color: #d6fbff;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.28);
        border-radius: 18px;
        box-shadow: 0 14px 30px rgba(10, 25, 80, 0.35);
        backdrop-filter: blur(10px);
        animation: cube-float 5.5s ease-in-out infinite;

        svg {
            width: 30px;
            height: 30px;
        }

        &.chip-3d {
            left: 18px;
            bottom: 26px;
            color: #9df3fb;
            background: linear-gradient(135deg, rgba(0, 200, 212, 0.32), rgba(59, 130, 246, 0.28));
        }

        &.chip-chat {
            right: 16px;
            bottom: 46px;
            color: #cdd6ff;
            background: linear-gradient(135deg, rgba(99, 102, 241, 0.34), rgba(139, 92, 246, 0.24));
            animation-delay: 1.2s;
        }

        &.chip-app {
            right: 58px;
            top: 4px;
            width: 54px;
            height: 54px;
            color: #e0fbff;
            animation-delay: 2.3s;

            svg {
                width: 26px;
                height: 26px;
            }
        }
    }
}

.login-card {
    width: 420px;
    flex-shrink: 0;
    padding: 44px 40px 32px;
    box-sizing: border-box;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid rgba(255, 255, 255, 0.7);
    border-radius: 24px;
    box-shadow: 0 24px 60px rgba(8, 12, 38, 0.35);
    backdrop-filter: blur(18px);
    animation: fade-up 0.7s 0.12s ease both;

    .card-header {
        margin-bottom: 32px;

        h2 {
            font-size: 26px;
            font-weight: 700;
            color: #1f2430;
            margin-bottom: 8px;
        }

        p {
            font-size: 14px;
            color: #8a90a2;
        }
    }
}

.login-form {
    .field-icon {
        width: 18px;
        height: 18px;
        color: #9aa1b2;
    }

    :deep(.el-form-item) {
        margin-bottom: 24px;
    }

    :deep(.el-form-item__error) {
        padding-top: 4px;
        font-size: 12px;
    }

    :deep(.el-input__wrapper) {
        padding: 1px 14px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.85);
        box-shadow: inset 0 0 0 1px #e3e7f0;
        transition: box-shadow 0.2s ease, background 0.2s ease;

        &:hover {
            box-shadow: inset 0 0 0 1px #b9c2d6;
        }

        &.is-focus {
            background: #fff;
            box-shadow: inset 0 0 0 1px #00c8d4, 0 0 0 3px rgba(0, 200, 212, 0.15);
        }
    }

    :deep(.el-input__inner) {
        height: 44px;
        font-size: 15px;
        color: #1f2430;

        &::placeholder {
            color: #b0b6c5;
        }
    }
}

.form-extra {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: -6px 0 22px;

    :deep(.el-checkbox__label) {
        font-size: 13px;
        color: #6b7280;
    }

    :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
        border-color: #00c8d4;
        background-color: #00c8d4;
    }

    :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
        color: #4b5563;
    }

    .link {
        font-size: 13px;
        color: #00a8b5;
        cursor: pointer;
        transition: color 0.2s ease;

        &:hover {
            color: #007f8a;
        }
    }
}

.submit-btn {
    width: 100%;
    height: 46px;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 2px;
    border: none;
    border-radius: 12px;
    background: linear-gradient(135deg, #00c8d4 0%, #3b82f6 100%);
    box-shadow: 0 10px 24px rgba(0, 168, 185, 0.35);
    transition: transform 0.15s ease, box-shadow 0.2s ease, opacity 0.2s ease;

    &:hover,
    &:focus {
        background: linear-gradient(135deg, #0ad3df 0%, #4c8ef8 100%);
        box-shadow: 0 14px 28px rgba(0, 168, 185, 0.45);
        transform: translateY(-1px);
    }

    &:active {
        transform: translateY(0);
    }
}

.card-footer {
    margin-top: 28px;
    text-align: center;
    font-size: 12px;
    color: #a3a9b8;
}

.login-tabs {
    display: flex;
    gap: 8px;
    padding: 4px;
    margin-bottom: 24px;
    background: #f1f4f9;
    border-radius: 12px;

    .tab-btn {
        flex: 1;
        height: 38px;
        font-size: 14px;
        font-weight: 500;
        color: #6b7280;
        background: transparent;
        border: none;
        border-radius: 9px;
        cursor: pointer;
        transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;

        &:hover {
            color: #008e9b;
        }

        &.active {
            color: #008e9b;
            font-weight: 600;
            background: #fff;
            box-shadow: 0 2px 8px rgba(31, 36, 48, 0.08);
        }
    }
}

.register-form {
    :deep(.el-form-item) {
        margin-bottom: 18px;
    }
}

.qr-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 6px 0 4px;

    .qr-box {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 240px;
        height: 240px;
        background: #fff;
        border: 1px solid #e3e7f0;
        border-radius: 16px;
        box-shadow: 0 8px 22px rgba(31, 36, 48, 0.06);
        overflow: hidden;

        .qr-image {
            width: 220px;
            height: 220px;
            display: block;
        }

        .qr-cover {
            position: absolute;
            inset: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 10px;
            padding: 16px;
            font-size: 14px;
            color: #4b5563;
            background: rgba(255, 255, 255, 0.92);
            text-align: center;

            .cover-title {
                font-size: 16px;
                font-weight: 600;
                color: #1f2430;
            }

            .cover-desc {
                font-size: 12px;
                color: #8a90a2;
                line-height: 1.5;
            }

            &.is-scanned {
                background: rgba(255, 255, 255, 0.94);

                .cover-title {
                    color: #008e9b;
                }
            }
        }

        &.is-dim .qr-image {
            filter: blur(2px);
            opacity: 0.4;
        }
    }

    .qr-tip {
        margin: 16px 0 0;
        font-size: 13px;
        color: #8a90a2;
        text-align: center;
        line-height: 1.6;
    }
}

.switch-line {
    margin-top: 22px;
    text-align: center;
    font-size: 13px;
    color: #6b7280;

    .link {
        color: #00a8b5;
        cursor: pointer;
        transition: color 0.2s ease;

        &:hover {
            color: #007f8a;
        }
    }
}

@keyframes fade-up {
    from {
        opacity: 0;
        transform: translateY(18px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes bg-zoom {
    from {
        transform: scale(1.04);
    }

    to {
        transform: scale(1.1);
    }
}

@keyframes cube-float {
    0%,
    100% {
        transform: translateY(0) rotate(-2deg);
    }

    50% {
        transform: translateY(-14px) rotate(3deg);
    }
}

@media (max-width: 960px) {
    .login-wrapper {
        justify-content: center;
        padding: 0 20px;
    }

    .login-hero {
        display: none;
    }

    .login-card {
        width: min(420px, 100%);
        padding: 36px 28px 26px;
    }
}
</style>

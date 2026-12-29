<template>
    <div class="login-page">
        <div class="login-bg" :style="{ backgroundImage: `url(${loginBg})` }"></div>
        <div class="login-mask"></div>
        <div class="glow glow-1"></div>
        <div class="glow glow-2"></div>

        <div class="login-wrapper">
            <section class="login-hero">
                <div class="hero-badge">PRACTICE ADMIN</div>
                <h1 class="hero-title">让管理<br />更简单、更高效</h1>
                <p class="hero-desc">
                    统一的后台管理平台，清晰的数据视图与流畅的操作体验，助你专注于真正重要的工作。
                </p>
                <ul class="hero-points">
                    <li>统一账号体系，一次登录畅行全站</li>
                    <li>模块化路由与精细的权限管理</li>
                    <li>清爽的可视化操作界面</li>
                </ul>
            </section>

            <section class="login-card">
                <div class="card-header">
                    <h2>欢迎回来</h2>
                    <p>登录你的账号，继续今天的工作</p>
                </div>

                <el-form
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

                <div class="card-footer">© {{ year }} Practice Web · 后台管理系统</div>
            </section>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import auth from '@/api/auth';
import { useToken } from '@/pinia/modules/pinia-token';
import loginBg from '@/assets/images/login.jpeg';

const REMEMBER_KEY = 'practice_web_remember_username';

const router = useRouter();
const route = useRoute();
const tokenStore = useToken();

const formRef = ref<FormInstance>();
const loading = ref(false);
const year = new Date().getFullYear();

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

onMounted(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
        form.username = saved;
        form.remember = true;
    }
});

const extractToken = (data: any): string => {
    if (!data) return '';
    if (typeof data === 'string') return data;
    return data.token || data.access_token || data.session_id || data.id || '';
};

const handleSubmit = async () => {
    if (!formRef.value || loading.value) return;

    const valid = await formRef.value.validate().catch(() => false);
    if (!valid) return;

    loading.value = true;
    try {
        const res = await auth.login({ username: form.username, password: form.password });
        const token = extractToken(res?.data);
        if (token) tokenStore.setToken(token);

        if (form.remember) {
            localStorage.setItem(REMEMBER_KEY, form.username);
        } else {
            localStorage.removeItem(REMEMBER_KEY);
        }

        ElMessage.success('登录成功');
        const redirect =
            typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
                ? route.query.redirect
                : '/';
        router.replace(redirect);
    } catch (error: any) {
        // HTTP 错误已由响应拦截器统一提示，这里只处理业务错误
        if (!error?.isAxiosError) {
            const msg = error?.message || error?.msg || error?.errorMsg || '登录失败，请检查账号或密码';
            ElMessage.error(msg);
        }
    } finally {
        loading.value = false;
    }
};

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
            padding-left: 26px;
            margin-bottom: 14px;
            font-size: 14px;
            color: rgba(255, 255, 255, 0.9);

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
        margin-bottom: 22px;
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

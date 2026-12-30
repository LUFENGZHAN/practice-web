<template>
    <header class="page-header">
        <div class="page-header__title">
            <span class="page-header__accent" aria-hidden="true" />
            <div class="page-header__text">
                <h2>{{ title }}</h2>
                <p v-if="description">{{ description }}</p>
            </div>
        </div>
        <div v-if="$slots.actions" class="page-header__actions">
            <slot name="actions" />
        </div>
    </header>
</template>

<script lang="ts" setup>
defineProps<{
    title: string;
    description?: string;
}>();
</script>

<style lang="less" scoped>
.page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 2px 4px;

    &__title {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
    }

    &__accent {
        width: 4px;
        height: 34px;
        flex-shrink: 0;
        border-radius: 2px;
        background: linear-gradient(180deg, #00c8d4, #3b82f6);
    }

    &__text {
        min-width: 0;

        h2 {
            margin: 0;
            font-size: 19px;
            font-weight: 600;
            line-height: 1.3;
            letter-spacing: 0.2px;
            color: #1f2430;
        }

        p {
            margin: 4px 0 0;
            font-size: 13px;
            line-height: 1.5;
            color: #8a90a2;
        }
    }

    &__actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
    }
}

@media (max-width: 720px) {
    .page-header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;

        &__actions {
            flex-wrap: wrap;
        }
    }
}
</style>

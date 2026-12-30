<template>
    <svg class="menu-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <template v-if="name === 'home'">
            <path
                d="M4 10.6 12 4l8 6.6V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.4Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
            />
            <path d="M9.5 20.5v-6h5v6" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
        </template>
        <template v-else-if="name === 'online'">
            <rect x="3.5" y="4.5" width="17" height="11.5" rx="1.8" stroke="currentColor" stroke-width="1.7" />
            <path d="M9 20h6M12 16v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <circle cx="8" cy="10.2" r="1.4" fill="currentColor" />
        </template>
        <template v-else-if="name === 'system'">
            <path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <circle cx="16" cy="7" r="2" stroke="currentColor" stroke-width="1.7" />
            <circle cx="8" cy="17" r="2" stroke="currentColor" stroke-width="1.7" />
        </template>
        <template v-else-if="name === 'menu'">
            <path d="M5 7h14M5 12h14M5 17h9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </template>
        <template v-else-if="name === 'user'">
            <path
                d="M9.5 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 7.5c0-2.8 2.7-5 6-5s6 2.2 6 5M16.5 4.8a3 3 0 0 1 0 5.9M18.5 19c0-2.1-.9-3.9-2.4-4.8"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        </template>
        <template v-else-if="name === 'role'">
            <path
                d="M12 3.5 19 6v5.4c0 4.3-2.8 7.5-7 9.1-4.2-1.6-7-4.8-7-9.1V6l7-2.5Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
            />
            <path d="m9.2 11.8 2 2 3.8-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        </template>
        <template v-else-if="name === 'room'">
            <rect x="4" y="5" width="16" height="14" rx="1.8" stroke="currentColor" stroke-width="1.7" />
            <path d="M4 10h16M10 10v9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
        </template>
        <template v-else-if="name === 'config'">
            <path d="M5 6v12M12 4v16M19 8v8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <circle cx="5" cy="10" r="2" stroke="currentColor" stroke-width="1.7" />
            <circle cx="12" cy="14" r="2" stroke="currentColor" stroke-width="1.7" />
            <circle cx="19" cy="12" r="2" stroke="currentColor" stroke-width="1.7" />
        </template>
        <template v-else-if="name === 'cube'">
            <path
                d="M12 3.5 19.5 7.5v9L12 20.5 4.5 16.5v-9L12 3.5Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
            />
            <path d="M4.8 7.6 12 11.7l7.2-4.1M12 11.7v8.5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
        </template>
        <template v-else>
            <path
                d="M4 7a2 2 0 0 1 2-2h3.2l1.8 2H18a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
            />
        </template>
    </svg>
</template>

<script lang="ts" setup>
defineProps<{
    name?: string;
}>();
</script>

<style lang="less" scoped>
.menu-icon {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
}
</style>

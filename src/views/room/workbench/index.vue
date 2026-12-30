<template>
    <div class="placeholder-page">
        <PageHeader title="房间工作台" description="房间运行状态与实时数据的总览工作区" />
        <div class="panel">
            <div class="empty-tip">页面功能开发中，敬请期待</div>
        </div>
    </div>
</template>

<style lang="less" scoped>
.placeholder-page {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.panel {
    padding: 48px 20px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgba(31, 36, 48, 0.04);
}

.empty-tip {
    color: #a3a9b8;
    text-align: center;
    font-size: 13px;
}
</style>

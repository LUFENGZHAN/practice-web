/** 工作台快捷入口：按用户访问行为（访问次数 + 最近访问时间）动态生成，存 localStorage，按账号隔离 */
export interface QuickEntryRecord {
    path: string;
    name: string;
    title: string;
    visits: number;
    lastAt: number;
}

const KEY_PREFIX = 'practice_quick_entries_';

const storageKey = (userId: string | number) => `${KEY_PREFIX}${userId}`;

const read = (userId: string | number): QuickEntryRecord[] => {
    try {
        const raw = localStorage.getItem(storageKey(userId));
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
};

const write = (userId: string | number, list: QuickEntryRecord[]) => {
    try {
        localStorage.setItem(storageKey(userId), JSON.stringify(list.slice(0, 30)));
    } catch {
        /* 存储不可用时忽略 */
    }
};

/** 读取某个用户的快捷入口，按访问次数降序、最近访问时间降序排列 */
export const getQuickEntries = (userId: string | number): QuickEntryRecord[] => {
    if (userId === undefined || userId === null || userId === '') return [];
    return read(userId).sort((a, b) => {
        if (b.visits !== a.visits) return b.visits - a.visits;
        return b.lastAt - a.lastAt;
    });
};

/** 记录一次页面访问 */
export const recordQuickEntry = (
    userId: string | number,
    entry: { path: string; name: string; title: string },
) => {
    if (userId === undefined || userId === null || userId === '' || !entry.path) return;
    const list = read(userId);
    const existing = list.find((item) => item.path === entry.path);
    if (existing) {
        existing.visits += 1;
        existing.lastAt = Date.now();
        existing.name = entry.name;
        existing.title = entry.title;
    } else {
        list.push({
            path: entry.path,
            name: entry.name,
            title: entry.title,
            visits: 1,
            lastAt: Date.now(),
        });
    }
    write(userId, list);
};

/** 清除某个用户的快捷入口（如账号被删除后清理） */
export const clearQuickEntries = (userId: string | number) => {
    try {
        localStorage.removeItem(storageKey(userId));
    } catch {
        /* ignore */
    }
};

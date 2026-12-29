/**
 * 将后端返回的相对文件地址（如 /uploads/2026/12/xxx.png）拼接为可直接访问的完整地址。
 * 已带协议（http/https）、data: 或 blob: 的地址原样返回；VITE_BASE_API 为空（同源代理）时保持相对路径。
 */
export const resolveFileUrl = (url?: string | null): string => {
    if (!url) return '';
    if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
        return url;
    }
    const base = (import.meta.env.VITE_BASE_API || '').replace(/\/$/, '');
    return `${base}${url.startsWith('/') ? url : `/${url}`}`;
};

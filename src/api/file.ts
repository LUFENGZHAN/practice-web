export default {
    /** 通用文件上传（需登录且具备 files 权限）：data 为 FormData，字段名 file；返回 { url, name, size, contentType } */
    upload(data: FormData, config?: Record<string, any>) {
        return window.request({
            ...config,
            url: '/api/admin/files/upload',
            method: 'post',
            data
        })
    },
}

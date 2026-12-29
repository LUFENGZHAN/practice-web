import pkg from '../../package.json';

export default {
	/** 应用信息（品牌名可通过 .env 的 VITE_APP_TITLE 覆盖，版本号取自 package.json） */
	app: {
		name: import.meta.env.VITE_APP_TITLE || 'Practice Web',
		subtitle: 'Admin Console',
		version: pkg.version,
	},
	/** 是否使用远程路由 */
	remote: false,
	/**
	 * 系统是否需要登录
	 */
	needLogin: true,
    /**
     * 本地缓存中保存登录 token 的 key
     */
    tokenField: 'practice_access_token',
	// 免登路由
	loginRoute: ['login', 'NotFound'],
	/**
	 * 本地缓存方式
	 */
	sessionStorage: true,
};

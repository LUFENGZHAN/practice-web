export type MenuType = 'DIR' | 'PAGE' | 'BUTTON';

export interface MenuNode {
    id: string;
    parentId: string | null;
    menuType: MenuType;
    title: string;
    name: string;
    path: string | null;
    icon: string | null;
    permission: string | null;
    /** 页面权限列表：查（基础权限）+ 增/改/删，如 system:user,system:user:add */
    permissions: string[];
    sort: number;
    status: number;
    children: MenuNode[];
}

/** 菜单分页列表行（扁平结构，带上级菜单名称） */
export interface MenuRow extends Omit<MenuNode, 'children'> {
    parentTitle: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface TreeOption {
    value: string;
    label: string;
    children?: TreeOption[];
}

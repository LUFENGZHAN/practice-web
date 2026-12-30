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
    sort: number;
    status: number;
    children: MenuNode[];
}

export interface TreeOption {
    value: string;
    label: string;
    children?: TreeOption[];
}

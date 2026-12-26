type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    props: Record<string, string | boolean | number | undefined> = {},
    children: Child[] = [],
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (value === undefined || value === false) {
            continue;
        }
        if (key === 'className') {
            node.className = String(value);
            continue;
        }
        if (key === 'text') {
            node.textContent = String(value);
            continue;
        }
        if (typeof value === 'boolean') {
            node.toggleAttribute(key, value);
            continue;
        }
        node.setAttribute(key, String(value));
    }
    for (const child of children) {
        if (child === null || child === undefined || child === false) {
            continue;
        }
        node.append(child);
    }
    return node;
}

export function clear(node: HTMLElement): void {
    node.replaceChildren();
}

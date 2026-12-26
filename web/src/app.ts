import './index.css';
import { loadConfig } from './dataprovider';
import { el } from './dom';
import type { BoxConfig } from './types';
import { renderAlarms } from './views/alarms';
import { renderConfig } from './views/config';
import { renderHome } from './views/home';

type Page = 'home' | 'config' | 'alarms';

function currentPath(): string {
    return window.location.pathname.replace(/\/+$/, '') || '/';
}

function pageFor(path: string): Page {
    if (path.endsWith('/config')) {
        return 'config';
    }
    if (path.endsWith('/alarms')) {
        return 'alarms';
    }
    return 'home';
}

function navigate(path: string): void {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
}

function mount(root: HTMLElement): void {
    let open = true;
    let path = currentPath();
    let config: BoxConfig | null = null;
    let error: string | null = null;
    let timer = 0;

    const content = el('main', { className: 'content' });

    const refreshHome = () => {
        if (pageFor(path) !== 'home') {
            return Promise.resolve();
        }
        return loadConfig()
            .then((next) => {
                config = next;
                error = null;
                if (!document.querySelector('.dialog-backdrop')) {
                    renderHome(content, config, error, refreshHome);
                }
            })
            .catch((err: unknown) => {
                error = err instanceof Error ? err.message : 'Unable to load configuration';
                if (!config) {
                    renderHome(content, config, error, refreshHome);
                }
            });
    };

    const render = () => {
        path = currentPath();
        const page = pageFor(path);
        const homePath = path.startsWith('/ui') ? '/ui/' : '/';
        window.clearInterval(timer);

        const drawerToggle = el('button', {
            type: 'button',
            className: 'icon-button',
            'aria-label': 'Réduire le menu',
            text: open ? '‹' : '›',
        });
        drawerToggle.addEventListener('click', () => {
            open = !open;
            render();
        });

        const nav = (label: string, icon: string, target: string, active: boolean) => {
            const link = el('a', {
                className: active ? 'nav-link active' : 'nav-link',
                href: target,
                title: label,
            }, [
                el('span', { className: 'nav-icon', text: icon }),
                open ? el('span', { text: label }) : null,
            ]);
            link.addEventListener('click', (event) => {
                event.preventDefault();
                navigate(target);
            });
            return link;
        };

        const shell = el('div', { className: 'shell' }, [
            el('header', { className: 'topbar' }, [
                open ? null : openButton(() => {
                    open = true;
                    render();
                }),
                el('div', { className: 'shell-brand' }, [
                    el('strong', { text: 'Domopool' }),
                    el('span', { text: 'Contrôle du bassin' }),
                ]),
            ]),
            el('aside', { className: open ? 'drawer' : 'drawer is-closed' }, [
                el('div', { className: 'drawer-head' }, [
                    open ? el('span', { className: 'drawer-mark', 'aria-hidden': 'true', text: '●' }) : null,
                    drawerToggle,
                ]),
                el('nav', {}, [
                    nav('Home', '⌂', homePath, page === 'home'),
                    nav('Config', '⚙', homePath === '/' ? '/config' : '/ui/config', page === 'config'),
                    nav('Alarms', '!', homePath === '/' ? '/alarms' : '/ui/alarms', page === 'alarms'),
                ]),
            ]),
            content,
        ]);

        root.replaceChildren(shell);

        if (page === 'config') {
            renderConfig(content);
            return;
        }
        if (page === 'alarms') {
            renderAlarms(content);
            return;
        }
        renderHome(content, config, error, refreshHome);
        refreshHome();
        timer = window.setInterval(refreshHome, 10000);
    };

    window.addEventListener('popstate', render);
    render();
}

function openButton(onClick: () => void): HTMLButtonElement {
    const button = el('button', {
        type: 'button',
        className: 'icon-button',
        'aria-label': 'open drawer',
        text: '☰',
    });
    button.addEventListener('click', onClick);
    return button;
}

const root = document.getElementById('root');
if (root) {
    mount(root);
}

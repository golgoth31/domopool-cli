import './index.css';
import { loadConfig } from './dataprovider';
import { el } from './dom';
import { createHomeStore } from './homeStore';
import { renderAlarms } from './views/alarms';
import { renderConfig } from './views/config';
import { renderHome } from './views/home';

type Page = 'home' | 'config' | 'alarms';

const POLL_MS = 10000;
const SETTLE_MS = 2000;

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

// The shell is built once, so toggling the drawer keeps what is typed in a page.
function mount(root: HTMLElement): void {
    let open = true;
    let page: Page = 'home';
    let timer = 0;
    let content = el('main', { className: 'content' });

    const store = createHomeStore({
        load: loadConfig,
        settle: () => new Promise((resolve) => window.setTimeout(resolve, SETTLE_MS)),
        onChange: () => {
            if (page === 'home') {
                renderHome(content, store);
            }
        },
    });

    const prefix = currentPath().startsWith('/ui') ? '/ui' : '';
    const links = ([
        ['home', 'Home', '⌂', prefix + '/'],
        ['config', 'Config', '⚙', prefix + '/config'],
        ['alarms', 'Alarms', '!', prefix + '/alarms'],
    ] as const).map(([name, label, icon, target]) => {
        const link = el('a', { className: 'nav-link', href: target, title: label }, [
            el('span', { className: 'nav-icon', text: icon }),
            el('span', { className: 'nav-label', text: label }),
        ]);
        link.addEventListener('click', (event) => {
            event.preventDefault();
            navigate(target);
        });
        return { name, link };
    });

    const openButton = el('button', { type: 'button', className: 'icon-button', 'aria-label': 'open drawer', text: '☰' });
    const toggle = el('button', { type: 'button', className: 'icon-button', 'aria-label': 'Réduire le menu' });
    const drawer = el('aside', { className: 'drawer' }, [
        el('div', { className: 'drawer-head' }, [
            el('span', { className: 'drawer-mark', 'aria-hidden': 'true', text: '●' }),
            toggle,
        ]),
        el('nav', {}, links.map(({ link }) => link)),
    ]);
    const syncDrawer = () => {
        drawer.classList.toggle('is-closed', !open);
        toggle.textContent = open ? '‹' : '›';
        openButton.hidden = open;
    };
    openButton.addEventListener('click', () => {
        open = true;
        syncDrawer();
    });
    toggle.addEventListener('click', () => {
        open = !open;
        syncDrawer();
    });
    syncDrawer();

    root.replaceChildren(el('div', { className: 'shell' }, [
        el('header', { className: 'topbar' }, [
            openButton,
            el('div', { className: 'shell-brand' }, [
                el('strong', { text: 'Domopool' }),
                el('span', { text: 'Contrôle du bassin' }),
            ]),
        ]),
        drawer,
        content,
    ]));

    const showPage = () => {
        page = pageFor(currentPath());
        window.clearInterval(timer);
        document.querySelectorAll('dialog').forEach((dialog) => dialog.close());
        for (const { name, link } of links) {
            link.classList.toggle('active', name === page);
        }

        // A fresh node per page: a late response writes into the detached one.
        const next = el('main', { className: 'content' });
        content.replaceWith(next);
        content = next;

        if (page === 'config') {
            renderConfig(content);
            return;
        }
        if (page === 'alarms') {
            renderAlarms(content);
            return;
        }
        renderHome(content, store);
        void store.refresh();
        timer = window.setInterval(() => void store.poll(), POLL_MS);
    };

    window.addEventListener('popstate', showPage);
    showPage();
}

const root = document.getElementById('root');
if (root) {
    mount(root);
}

'use strict';
'require baseclass';
'require ui';

/* luci-theme-nova: sidebar / tab / mode menu renderer. Apache-2.0 */

const ICONS = {
	status:   '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
	system:   '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
	services: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
	network:  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
	vpn:      '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/><path d="M9 12l2 2 4-4"/>',
	nas:      '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>',
	control:  '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
	statistics:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
	docker:   '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
	logout:   '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
	_default: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9"/>'
};

function icon(name) {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('class', 'nx-ic');
	svg.innerHTML = ICONS[name] || ICONS._default;
	return svg;
}

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => this.render(tree));
		this.bindDrawer();
	},

	render(tree) {
		let node = tree, url = '';

		this.renderModeMenu(tree);

		if (L.env.dispatchpath.length >= 3) {
			for (let i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}
			if (node)
				this.renderTabMenu(node, url);
		}

		this.renderPath(tree);
	},

	renderPath(tree) {
		const el = document.querySelector('#nx-path');
		if (!el) return;
		const parts = [];
		let node = tree;
		for (let i = 0; i < L.env.dispatchpath.length && node; i++) {
			node = node.children?.[L.env.dispatchpath[i]];
			if (i > 0 && node?.title) parts.push(_(node.title));
		}
		el.textContent = parts.slice(0, -1).join(' / ') || (parts[0] ?? '');
		const h = document.querySelector('.nx-title');
		if (h && !h.textContent.trim() && parts.length) {
			h.textContent = parts[parts.length - 1];
			h.setAttribute('data-text', h.textContent);
		}
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length ? child.name === L.env.requestpath[0] : index === 0;
			ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
				E('a', { 'href': L.url(child.name) }, [ _(child.title) ])
			]));
			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		if (ul.children.length > 1)
			ul.style.display = '';
	},

	renderMainMenu(tree, url) {
		const nav = document.querySelector('#nx-menu');
		const list = E('ul', { 'class': 'nx-l1' });
		const cats = ui.menu.getChildren(tree);

		cats.forEach((cat) => {
			const subs = ui.menu.getChildren(cat);
			const active = L.env.dispatchpath[1] === cat.name;
			const li = E('li', { 'class': 'nx-cat' + (active ? ' active open' : ''), 'data-name': cat.name });
			const a = E('a', {
				'class': 'nx-cat-a',
				'href': subs.length ? '#' : L.url(url, cat.name)
			}, [ icon(cat.name), E('span', {}, [ _(cat.title) ]) ]);

			li.appendChild(a);

			if (subs.length) {
				a.appendChild(E('i', { 'class': 'nx-caret' }));
				const sl = E('ul', { 'class': 'nx-l2' });
				subs.forEach((sub) => {
					const sa = (active && L.env.dispatchpath[2] === sub.name);
					sl.appendChild(E('li', { 'class': sa ? 'active' : '' }, [
						E('a', { 'href': L.url(url, cat.name, sub.name) }, [ _(sub.title) ])
					]));
				});
				li.appendChild(sl);
				a.addEventListener('click', (ev) => {
					ev.preventDefault();
					const open = !li.classList.contains('open');
					list.querySelectorAll('.nx-cat.open').forEach((o) => { if (o !== li) o.classList.remove('open'); });
					li.classList.toggle('open', open);
				});
			}

			list.appendChild(li);
		});

		nav.appendChild(list);
		nav.classList.add('ready');

		const act = nav.querySelector('.nx-l2 li.active');
		if (act && act.scrollIntoView)
			requestAnimationFrame(() => act.scrollIntoView({ block: 'nearest' }));
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach((child) => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			ul.appendChild(E('li', { 'class': 'tabmenu-item-%s %s'.format(child.name, isActive ? 'active' : '') }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ])
			]));
			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	bindDrawer() {
		const root = document.documentElement;
		const burger = document.querySelector('#nx-burger');
		const mask = document.querySelector('#nx-mask');
		const toggle = (force) => root.classList.toggle('nx-drawer', force);

		if (burger) burger.addEventListener('click', () => toggle());
		if (mask) mask.addEventListener('click', () => toggle(false));
		document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') toggle(false); });

		/* swipe-to-close on touch devices */
		const side = document.querySelector('#nx-side');
		let sx = null;
		if (side) {
			side.addEventListener('touchstart', (ev) => { sx = ev.touches[0].clientX; }, { passive: true });
			side.addEventListener('touchend', (ev) => {
				if (sx !== null && sx - ev.changedTouches[0].clientX > 60) toggle(false);
				sx = null;
			}, { passive: true });
		}
	}
});

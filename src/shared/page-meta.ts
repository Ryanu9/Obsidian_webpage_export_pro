import type { InsertedFeatureOptionsWithTitle } from "./features/feature-options-base";
import type { TagsOptions } from "./features/tags";

/**
 * 文档属性栏、创建/更新时间栏、标签和别名。
 * 导出时直接生成到页面 HTML 里：首屏就有，前端初始化时不会再把正文往下推。
 * 前端只负责交互（事件委托）和按访客时区刷新时间文字；旧版本导出的页面仍由前端生成。
 * 这里的函数不绑定事件、只用传入的 document 创建元素，导出端（惰性文档）和浏览器端都能用。
 */

export const YAML_PROPERTIES_STYLE_ID = "yaml-properties-styles";

export interface PropertiesDisplayOptions {
	showYamlProperties: boolean;
	hideProperties?: string[];
	yamlPropertiesDefaultExpanded: boolean;
}

/** 页面上别处已经显示的信息，属性栏里不再重复 */
export interface DisplayedPageMeta {
	tags?: string[];
	aliases?: string[];
	createdTime?: number;
	modifiedTime?: number;
}

const SENSITIVE_PROPERTY_KEYS = ["password"];

/** 只给 Obsidian 和本插件用的属性，对读者没有意义 */
const TECHNICAL_PROPERTY_KEYS = ["locked", "cssclass", "cssclasses", "icon", "sticker"];

/** 封面图属性：值是图片地址时不显示 */
const COVER_PROPERTY_KEYS = ["image", "cover", "banner"];

const icon = (paths: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon">${paths}</svg>`;
export const yamlPropertiesExpandIcon = icon(`<path d="m9 18 6-6-6-6"/>`);
export const yamlPropertiesCollapseIcon = icon(`<path d="m6 9 6 6 6-6"/>`);

/** 属性名前面的小图标，和 Obsidian 的属性栏一样按值的类型区分 */
const PROPERTY_ICONS = {
	date: icon(`<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>`),
	datetime: icon(`<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>`),
	number: icon(`<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="m16 3-2 18"/>`),
	checkbox: icon(`<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>`),
	list: icon(`<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>`),
	link: icon(`<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`),
	text: icon(`<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>`),
};
const checkIcon = icon(`<path d="M20 6 9 17l-5-5"/>`);
const crossIcon = icon(`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`);

//#region 文档属性

/** 生成属性栏（不含事件）。没有可显示的属性时返回 undefined */
export function createYamlProperties(doc: Document, documentEl: ParentNode, options: PropertiesDisplayOptions | undefined, displayed: DisplayedPageMeta = {}): HTMLElement | undefined {
	if (!options?.showYamlProperties) return undefined;

	const frontmatter = extractFrontmatter(documentEl);
	if (!frontmatter || Object.keys(frontmatter).length === 0) return undefined;

	// Custom filter based on hideProperties
	const hiddenProps = new Set([...(options.hideProperties || []), ...SENSITIVE_PROPERTY_KEYS, ...TECHNICAL_PROPERTY_KEYS].map((key) => key.toLowerCase()));
	const pageTitle = documentEl.querySelector("h1.page-title")?.textContent?.trim();
	const filteredFrontmatter: Record<string, any> = {};
	for (const key in frontmatter) {
		const lowerKey = key.toLowerCase();
		const value = frontmatter[key];
		if (hiddenProps.has(lowerKey) || isEmptyValue(value) || isCoverImage(lowerKey, value)) continue;
		if (isAlreadyDisplayed(lowerKey, value, pageTitle, displayed)) continue;
		filteredFrontmatter[key] = value;
	}
	if (Object.keys(filteredFrontmatter).length === 0) return undefined;

	return createYamlPropertiesContainer(doc, filteredFrontmatter, options.yamlPropertiesDefaultExpanded);
}

function toList(value: any): string[] {
	return (Array.isArray(value) ? value : String(value).split(/[\s,]+/)).map((item) => String(item).trim()).filter((item) => item.length > 0);
}

function isEmptyValue(value: any): boolean {
	if (Array.isArray(value)) return value.every(isEmptyValue);
	return value === undefined || value === null || ["", "null", "~"].includes(String(value).trim());
}

function isCoverImage(lowerKey: string, value: any): boolean {
	return COVER_PROPERTY_KEYS.includes(lowerKey) && /\.(png|jpe?g|gif|webp|avif|svg|bmp)(\]\])?([?#].*)?$/i.test(String(value).trim());
}

/** 标题、标签、别名和日期与页面上显示的一致时才算重复；内容不同就保留 */
function isAlreadyDisplayed(lowerKey: string, value: any, pageTitle: string | undefined, displayed: DisplayedPageMeta): boolean {
	const includesAll = (shown: string[] | undefined, items: string[]) => {
		const normalize = (item: string) => item.replace(/^#/, "").toLowerCase();
		const shownSet = new Set((shown ?? []).map(normalize));
		return items.every((item) => shownSet.has(normalize(item)));
	};
	const isSameDay = (time: number | undefined) => !!time && String(value).startsWith(formatTime(time, "created"));

	switch (lowerKey) {
		case "title": return !!pageTitle && pageTitle.endsWith(String(value).trim());
		case "tag":
		case "tags": return includesAll(displayed.tags, toList(value));
		case "alias":
		case "aliases": return includesAll(displayed.aliases, Array.isArray(value) ? toList(value) : [String(value).trim()]);
		case "created": return isSameDay(displayed.createdTime);
		case "updated":
		case "modified": return isSameDay(displayed.modifiedTime);
		default: return false;
	}
}

/** 插入到页眉的 data-bar 之前（没有 data-bar 时放在第一个 h1 后面） */
export function insertYamlProperties(documentEl: ParentNode, yamlContainer: HTMLElement): void {
	const dataBar = documentEl.querySelector('.data-bar') as HTMLElement | null;
	if (dataBar) {
		dataBar.parentNode?.insertBefore(yamlContainer, dataBar);
	} else {
		const h1 = documentEl.querySelector('h1');
		if (h1) h1.parentNode?.insertBefore(yamlContainer, h1.nextSibling);
	}
}

function extractFrontmatter(container: ParentNode): Record<string, any> | null {
	try {
		const frontmatterEl = container.querySelector('.frontmatter, .yaml-frontmatter, pre[data-frontmatter]');
		if (!frontmatterEl) return null;

		// Clone the element to avoid modifying the original
		const clone = frontmatterEl.cloneNode(true) as HTMLElement;

		// Remove line number elements if they exist
		clone.querySelectorAll('.line-numbers-wrapper, .line-number').forEach(el => el.remove());

		// Get text content without line numbers
		const textContent = clone.textContent;
		if (!textContent) return null;

		return parseFrontmatterYaml(textContent);
	} catch (error) {
		console.warn('解析YAML前置属性失败:', error);
		return null;
	}
}

export function parseFrontmatterYaml(yamlText: string): Record<string, any> {
	const result: Record<string, any> = {};
	const lines = yamlText.split('\n');

	let currentKey: string | null = null;

	for (let line of lines) {
		line = line.trim();
		if (!line || line === '---') continue;

		if (line.startsWith('- ')) {
			if (currentKey) {
				if (!Array.isArray(result[currentKey])) {
					result[currentKey] = [];
				}
				result[currentKey].push(line.substring(2).trim().replace(/^['"](.*)['"]$/, '$1'));
			}
			continue;
		}

		const colonIndex = line.indexOf(':');
		if (colonIndex !== -1) {
			const key = line.substring(0, colonIndex).trim();
			let value: any = line.substring(colonIndex + 1).trim();

			if (value === '') {
				currentKey = key;
				result[key] = [];
			} else {
				currentKey = key;
				// Basic type conversion
				if (value.startsWith('[') && value.endsWith(']')) {
					value = value.substring(1, value.length - 1).split(',').map((v: string) => v.trim().replace(/^['"](.*)['"]$/, '$1'));
				} else {
					value = value.replace(/^['"](.*)['"]$/, '$1');
					if (value === 'true') value = true;
					else if (value === 'false') value = false;
					else if (!isNaN(Number(value)) && value !== '') value = Number(value);
				}
				result[key] = value;
			}
		}
	}
	return result;
}

function createYamlPropertiesContainer(doc: Document, frontmatter: Record<string, any>, defaultExpanded: boolean): HTMLElement {
	const container = doc.createElement('div');
	container.className = 'yaml-properties-container';

	const header = doc.createElement('div');
	header.className = 'yaml-properties-header';

	const title = doc.createElement('div');
	title.className = 'yaml-properties-title';
	title.textContent = '文档属性';

	const toggleButton = doc.createElement('button');
	toggleButton.className = 'yaml-properties-toggle';
	toggleButton.innerHTML = defaultExpanded ? yamlPropertiesCollapseIcon : yamlPropertiesExpandIcon;

	header.appendChild(toggleButton);
	header.appendChild(title);

	const content = doc.createElement('div');
	content.className = 'yaml-properties-content';
	content.style.display = defaultExpanded ? 'block' : 'none';
	content.appendChild(createPropertiesList(doc, frontmatter));

	container.appendChild(header);
	container.appendChild(content);
	return container;
}

function createPropertiesList(doc: Document, frontmatter: Record<string, any>): HTMLElement {
	const list = doc.createElement('dl');
	list.className = 'yaml-properties-list';

	const isUrl = (val: string) => /^(https?:\/\/[^\s]+)$/.test(val);
	const typeOf = (val: any): keyof typeof PROPERTY_ICONS => {
		if (Array.isArray(val)) return 'list';
		if (typeof val === 'boolean') return 'checkbox';
		if (typeof val === 'number') return 'number';
		if (isUrl(val)) return 'link';
		return /^\d{4}-\d{2}-\d{2}$/.test(val) ? 'date' : /^\d{4}-\d{2}-\d{2}[T ]\d/.test(val) ? 'datetime' : 'text';
	};
	const append = (parent: HTMLElement, tag: string, className: string, text: string) => {
		const el = doc.createElement(tag);
		el.className = className;
		el.textContent = text;
		parent.appendChild(el);
		return el;
	};

	for (const key in frontmatter) {
		const row = doc.createElement('div');
		row.className = 'yaml-property';
		const val = frontmatter[key];
		const keyEl = append(row, 'dt', 'yaml-property-key', '');
		keyEl.innerHTML = PROPERTY_ICONS[typeOf(val)];
		// authUserInUserOwns 这样的长属性名放不下时，在大写字母前换行
		const nameEl = append(keyEl, 'span', 'yaml-property-name', '');
		key.replace(/([a-z])([A-Z])/g, '$1\n$2').split('\n').forEach((part, index) => {
			if (index > 0) nameEl.appendChild(doc.createElement('wbr'));
			nameEl.appendChild(doc.createTextNode(part));
		});
		const valueEl = append(row, 'dd', 'yaml-property-value', '');

		const lowerKey = key.toLowerCase();

		if (lowerKey === 'tags' || lowerKey === 'tag') {
			for (const tag of toList(val)) {
				const tagName = tag.replace(/^#/, '');
				append(valueEl, 'a', 'tag', '#' + tagName).setAttribute('href', `?query=tags:${encodeURIComponent(tagName)}`);
			}
		} else if (Array.isArray(val)) {
			// 点击列表项搜索该值，由前端的事件委托处理
			val.filter((item) => !isEmptyValue(item)).forEach((item) => append(valueEl, 'span', 'property-list-item', String(item)));
		} else if (typeof val === 'string' && isUrl(val)) {
			const link = append(valueEl, 'a', 'external-link', val);
			link.setAttribute('href', val);
			link.setAttribute('target', '_blank');
			link.setAttribute('rel', 'noopener');
		} else if (typeof val === 'boolean') {
			const checkbox = append(valueEl, 'span', 'property-checkbox', '');
			checkbox.setAttribute('role', 'img');
			checkbox.setAttribute('aria-label', String(val));
			checkbox.setAttribute('data-checked', String(val));
			checkbox.innerHTML = val ? checkIcon : crossIcon;
		} else {
			valueEl.textContent = String(val);
		}

		// 内容较长的单独占一行（中文按两个字符宽算）
		const width = (valueEl.textContent ?? '').replace(/[^\x00-\xff]/g, '  ').length;
		if (width > 32) row.classList.add('is-wide');

		list.appendChild(row);
	}

	return list;
}

//#endregion

//#region 创建/更新时间

const createdIcon = `<svg width="1.2em" height="1.2em" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
	<path d="M20 10V7C20 5.89543 19.1046 5 18 5H6C4.89543 5 4 5.89543 4 7V10M20 10V19C20 20.1046 19.1046 21 18 21H6C4.89543 21 4 20.1046 4 19V10M20 10H4M8 3V7M16 3V7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
	<rect x="6" y="12" width="3" height="3" rx="0.5" fill="currentColor"/>
	<rect x="10.5" y="12" width="3" height="3" rx="0.5" fill="currentColor"/>
	<rect x="15" y="12" width="3" height="3" rx="0.5" fill="currentColor"/>
</svg>`;

const updatedIcon = `<svg width="1.2em" height="1.2em" viewBox="0 0 1024 1024" fill="currentColor">
	<path d="M512 192c179.2 0 320 140.8 320 320s-140.8 320-320 320-320-140.8-320-320S332.8 192 512 192M512 128C300.8 128 128 300.8 128 512s172.8 384 384 384 384-172.8 384-384S723.2 128 512 128L512 128z"/>
	<path d="M640 672c-6.4 0-19.2 0-25.6-6.4l-128-128C486.4 531.2 480 518.4 480 512L480 288C480 268.8 492.8 256 512 256s32 12.8 32 32l0 211.2 121.6 121.6c12.8 12.8 12.8 32 0 44.8C659.2 672 646.4 672 640 672z"/>
</svg>`;

/** created 只显示 yyyy-mm-dd；updated 显示 yyyy-mm-dd hh:mm（按当前环境的时区） */
function formatTime(time: number, type: 'created' | 'updated'): string {
	const date = new Date(time);
	const pad = (n: number) => String(n).padStart(2, '0');
	const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	return type === 'created' ? day : `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 生成创建/更新时间栏（不含事件）。两个时间都没有时返回 undefined */
export function createCreatedUpdatedBar(doc: Document, createdTime?: number, modifiedTime?: number): HTMLElement | undefined {
	if (!createdTime && !modifiedTime) return undefined;

	const bar = doc.createElement('div');
	bar.className = 'created-updated-bar';

	const createTimeEntry = (time: number, type: 'created' | 'updated') => {
		const el = doc.createElement('span');
		el.className = `${type}-time`;

		const icon = doc.createElement('span');
		icon.className = `${type}-icon`;
		icon.innerHTML = type === 'created' ? createdIcon : updatedIcon;

		// 时间文本（无背景高亮，加粗）。data-time 用于前端按访客时区刷新
		const timeSpan = doc.createElement('span');
		timeSpan.className = `${type}-time-value`;
		timeSpan.setAttribute('data-time', String(time));
		timeSpan.setAttribute('data-time-type', type);
		timeSpan.textContent = formatTime(time, type);

		el.appendChild(icon);
		el.appendChild(timeSpan);
		return el;
	};

	if (createdTime) bar.appendChild(createTimeEntry(createdTime, 'created'));
	if (modifiedTime) bar.appendChild(createTimeEntry(modifiedTime, 'updated'));
	return bar;
}

/** 插入到 page-title 下方（没有标题时放在页眉开头） */
export function insertCreatedUpdatedBar(headerEl: HTMLElement, bar: HTMLElement): void {
	const pageTitle = headerEl.querySelector('h1.page-title');
	if (pageTitle?.nextSibling) {
		pageTitle.parentNode?.insertBefore(bar, pageTitle.nextSibling);
	} else if (pageTitle) {
		pageTitle.parentNode?.appendChild(bar);
	} else {
		headerEl.insertBefore(bar, headerEl.firstChild);
	}
}

/** 导出时按导出者的时区格式化；在浏览器里按访客时区重新格式化（文字长度不变，不会引起布局变化） */
export function refreshCreatedUpdatedTimes(bar: HTMLElement): void {
	bar.querySelectorAll<HTMLElement>('[data-time]').forEach((el) => {
		const time = Number(el.getAttribute('data-time'));
		const type = el.getAttribute('data-time-type') === 'created' ? 'created' : 'updated';
		if (time > 0) el.textContent = formatTime(time, type);
	});
}

//#endregion

//#region 标签与别名

/** 页面标题栏要显示的标签 */
export function getDisplayedTags(options: TagsOptions, inlineTags: string[] | undefined, frontmatterTags: string[] | undefined): string[] {
	return [
		...(options.showInlineTags ? inlineTags ?? [] : []),
		...(options.showFrontmatterTags ? frontmatterTags ?? [] : []),
	];
}

export function fillTags(container: HTMLElement, tags: string[]): void {
	const doc = container.ownerDocument;
	const iconEl = doc.createElement("span");
	iconEl.className = "tags-icon";
	iconEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>`;
	container.appendChild(iconEl);

	for (const tagName of tags) {
		const tagEl = doc.createElement("a");
		tagEl.className = "tag";
		tagEl.setAttribute("href", `?query=tags:${tagName.replace("#", "")}`);
		tagEl.textContent = tagName;
		container.appendChild(tagEl);
	}
}

export function fillAliases(container: HTMLElement, aliases: string[]): void {
	for (const aliasName of aliases) {
		const aliasEl = container.ownerDocument.createElement("span");
		aliasEl.className = "alias";
		aliasEl.textContent = aliasName;
		container.appendChild(aliasEl);
	}
}

/** 结构与前端的 InsertedFeature 一致，前端初始化时直接接管这个元素 */
export function createInsertedFeature(doc: Document, options: InsertedFeatureOptionsWithTitle, fillContent: (container: HTMLElement) => void): HTMLElement {
	const createDiv = (className: string, parent?: HTMLElement) => {
		const div = doc.createElement("div");
		div.className = className;
		parent?.appendChild(div);
		return div;
	};
	const feature = createDiv("feature");
	feature.id = options.featureId;
	createDiv("feature-title", createDiv("feature-header", feature)).textContent = options.displayTitle ?? "";
	fillContent(createDiv(`${options.featureId}-content`, feature));
	return feature;
}

/** 别名放在创建/更新时间栏后面，没有时间栏时留在原处 */
export function moveAliasesAfterCreatedUpdatedBar(container: ParentNode, aliasesEl: Element | null): void {
	const bar = container.querySelector(".header .created-updated-bar");
	if (aliasesEl && bar) bar.after(aliasesEl);
}

//#endregion

export const yamlPropertiesStyles = `
    .yaml-properties-container {
        margin: 0.5em 0;
        width: 100%;
        box-sizing: border-box;
    }
    .yaml-properties-header {
        padding: 4px 0;
        display: flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
    }
    .yaml-properties-title {
        font-weight: 600;
        font-size: 0.85em;
        color: var(--text-muted);
        letter-spacing: 0.02em;
    }
    .yaml-properties-toggle {
        background: none;
        border: none;
        color: var(--text-faint);
        cursor: pointer;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.2s ease;
    }
    .yaml-properties-header:hover .yaml-properties-toggle {
        color: var(--text-normal);
    }
    .yaml-properties-toggle svg {
        width: 15px;
        height: 15px;
    }
    /* 和附件卡片同一种外框 */
    .yaml-properties-content {
        margin: 6px 0 14px;
        padding: 14px 16px;
        border: 1px solid var(--background-modifier-border);
        border-radius: 10px;
        background: var(--background-secondary-alt);
    }
    /* 属性名在上、值在下；放得下几列就排几列，较长的独占一行，后面的短属性往前补空位 */
    .yaml-properties-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(9.5em, 100%), 1fr));
        grid-auto-flow: dense;
        gap: 14px 16px;
        margin: 0;
        line-height: 1.5;
    }
    .yaml-property {
        min-width: 0;
    }
    .yaml-property.is-wide {
        grid-column: 1 / -1;
    }
    .yaml-property-key {
        display: flex;
        align-items: center;
        gap: 5px;
        margin: 0;
        font-size: 0.75em;
        font-weight: normal;
        color: var(--text-muted);
        overflow-wrap: anywhere;
    }
    .yaml-property-key svg {
        flex: none;
        width: 13px;
        height: 13px;
        color: var(--text-faint);
    }
    .yaml-property-value {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 12px;
        margin: 2px 0 0;
        min-height: 1.5em;
        font-size: 0.9em;
        color: var(--text-normal);
        overflow-wrap: anywhere;
    }
    .property-checkbox {
        display: flex;
        color: var(--text-faint);
    }
    .property-checkbox[data-checked="true"] {
        color: var(--color-green);
    }
    .theme-light .property-checkbox[data-checked="true"] {
        color: color-mix(in srgb, var(--color-green) 65%, black);
    }
    .property-checkbox svg {
        width: 16px;
        height: 16px;
    }
    .yaml-property-value > * {
        min-width: 0;
        max-width: 100%;
    }
    .yaml-property-value .tag,
    .yaml-property-value .property-list-item {
        background-color: var(--tag-background);
        color: var(--tag-color);
        border: var(--tag-border);
        border-radius: var(--tag-radius);
        padding: var(--tag-padding-y) var(--tag-padding-x);
        font-size: var(--tag-size);
        text-decoration: none;
        cursor: pointer;
    }
    .yaml-property-value .tag:hover,
    .yaml-property-value .property-list-item:hover {
        background-color: var(--tag-background-hover);
        color: var(--tag-color-hover);
    }
    .yaml-property-value .external-link {
        color: var(--link-color);
        text-decoration: underline;
    }
    .yaml-property-value .external-link:hover {
        color: var(--link-color-hover);
    }
    @media (max-width: 600px) {
        .yaml-properties-content {
            padding: 12px;
        }
        .yaml-properties-list {
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }
        .yaml-property-value {
            font-size: 0.85em;
        }
    }
`;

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

const SENSITIVE_PROPERTY_KEYS = ["password"];

export const yamlPropertiesExpandIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon"><path d="m7 15 5 5 5-5"></path><path d="m7 9 5-5 5 5"></path></svg>`;
export const yamlPropertiesCollapseIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="svg-icon"><path d="m7 20 5-5 5 5"></path><path d="m7 4 5 5 5-5"></path></svg>`;

//#region 文档属性

/** 生成属性栏（不含事件）。没有可显示的属性时返回 undefined */
export function createYamlProperties(doc: Document, documentEl: ParentNode, options: PropertiesDisplayOptions | undefined): HTMLElement | undefined {
	if (!options?.showYamlProperties) return undefined;

	const frontmatter = extractFrontmatter(documentEl);
	if (!frontmatter || Object.keys(frontmatter).length === 0) return undefined;

	// Custom filter based on hideProperties
	const hiddenProps = new Set([...(options.hideProperties || []), ...SENSITIVE_PROPERTY_KEYS].map((key) => key.toLowerCase()));
	const filteredFrontmatter: Record<string, any> = {};
	for (const key in frontmatter) {
		if (!hiddenProps.has(key.toLowerCase())) {
			filteredFrontmatter[key] = frontmatter[key];
		}
	}
	if (Object.keys(filteredFrontmatter).length === 0) return undefined;

	return createYamlPropertiesContainer(doc, filteredFrontmatter, options.yamlPropertiesDefaultExpanded);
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
	header.style.cursor = 'pointer';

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
	content.appendChild(createPropertiesTable(doc, frontmatter));

	container.appendChild(header);
	container.appendChild(content);
	return container;
}

function createPropertiesTable(doc: Document, frontmatter: Record<string, any>): HTMLElement {
	const table = doc.createElement('table');
	table.className = 'yaml-properties-table';

	const isUrl = (val: string) => /^(https?:\/\/[^\s]+)$/.test(val);

	for (const key in frontmatter) {
		const tr = doc.createElement('tr');

		const tdKey = doc.createElement('td');
		tdKey.className = 'yaml-property-key';
		tdKey.textContent = key;

		const tdValue = doc.createElement('td');
		tdValue.className = 'yaml-property-value';

		const val = frontmatter[key];
		const lowerKey = key.toLowerCase();

		if (lowerKey === 'tags' || lowerKey === 'tag') {
			const tags: string[] = Array.isArray(val) ? val : String(val).split(/[\s,]+/).filter(t => t.trim().length > 0);
			tags.forEach((tag, index) => {
				const tagClean = tag.startsWith('#') ? tag : '#' + tag;
				const tagEl = doc.createElement('a');
				tagEl.className = 'tag';
				tagEl.textContent = tagClean;
				const tagQuery = tagClean.startsWith('#') ? tagClean.substring(1) : tagClean;
				tagEl.setAttribute('href', `?query=tags:${encodeURIComponent(tagQuery)}`);
				tdValue.appendChild(tagEl);
				if (index < tags.length - 1) {
					tdValue.appendChild(doc.createTextNode(' '));
				}
			});
		} else if (typeof val === 'boolean') {
			const boolEl = doc.createElement('span');
			boolEl.className = 'property-boolean ' + (val ? 'is-true' : 'is-false');
			boolEl.textContent = val ? 'true' : 'false';
			tdValue.appendChild(boolEl);
		} else if (Array.isArray(val)) {
			// 点击列表项搜索该值，由前端的事件委托处理
			val.forEach((item, index) => {
				const itemEl = doc.createElement('span');
				itemEl.className = 'property-list-item';
				itemEl.textContent = String(item);
				itemEl.style.cursor = 'pointer';
				tdValue.appendChild(itemEl);
				if (index < val.length - 1) {
					tdValue.appendChild(doc.createTextNode(' '));
				}
			});
		} else if (typeof val === 'string' && isUrl(val)) {
			const link = doc.createElement('a');
			link.className = 'external-link';
			link.setAttribute('href', val);
			link.target = '_blank';
			link.rel = 'noopener';
			link.textContent = val;
			tdValue.appendChild(link);
		} else {
			tdValue.textContent = String(val);
		}

		tr.appendChild(tdKey);
		tr.appendChild(tdValue);
		table.appendChild(tr);
	}

	return table;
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
        border: none;
        border-radius: 0;
        margin: 0.5em 0;
        padding: 0;
        overflow: hidden;
        width: 100%;
        box-sizing: border-box;
        opacity: 0.85;
        transition: opacity 0.15s ease;
    }
    .yaml-properties-container:hover {
        opacity: 1;
    }
    .yaml-properties-header {
        background-color: transparent;
        padding: 4px 0;
        display: flex;
        justify-content: flex-start;
        align-items: center;
        border-bottom: none;
        gap: 2px;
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
        margin-right: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.2s ease;
    }
    .yaml-properties-toggle:hover {
        color: var(--text-normal);
    }
    .yaml-properties-toggle svg {
        width: 14px;
        height: 14px;
    }
    .yaml-properties-content {
        padding: 4px 0;
        width: 100%;
        box-sizing: border-box;
    }
    .yaml-properties-table {
        width: 100% !important;
        border-collapse: collapse;
        font-size: 0.82em;
        table-layout: fixed;
        margin: 0;
        display: table;
    }
    .yaml-properties-table tr {
        width: 100%;
        display: table-row;
    }
    .yaml-property-key {
        color: var(--text-faint);
        width: 25% !important;
        padding: 3px 8px 3px 0;
        vertical-align: top;
        box-sizing: border-box;
        font-size: 0.9em;
    }
    .yaml-property-value {
        padding: 3px 0;
        word-break: break-all;
        width: 75% !important;
        box-sizing: border-box;
        flex-wrap: wrap;
        gap: 4px;
        align-items: center;
        overflow-wrap: break-word;
        color: var(--text-muted);
        font-size: 0.9em;
    }
    .yaml-properties-table td {
        box-sizing: border-box;
        border-bottom: 1px solid color-mix(in srgb, var(--background-modifier-border) 40%, transparent);
    }
    .yaml-properties-table tr:last-child td {
        border-bottom: none;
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
        display: inline-block;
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
    .yaml-property-value .property-boolean.is-true {
        color: #4ade80;
        font-weight: 500;
        font-size: 0.85em;
    }
    .yaml-property-value .property-boolean.is-false {
        color: var(--text-faint);
        font-weight: 400;
        font-size: 0.85em;
    }
`;

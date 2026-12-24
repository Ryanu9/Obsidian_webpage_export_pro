import { apiVersion, getLinkpath, moment, Platform, TFile } from "obsidian";
import * as crypto from "crypto";

/** Obsidian 渲染一篇笔记的原始结果，还没有经过插件自己的处理（标题、面包屑、链接修正等） */
export interface RenderedNote {
	previewClass: string;
	sizerHtml: string;
}

/**
 * 缓存 Obsidian 渲染笔记的结果。完整导出的时间绝大部分花在这一步，而改插件代码、改导出设置都不影响它，
 * 所以笔记没变时可以直接复用，只重跑插件自己的处理。
 *
 * 存在 Obsidian 自己的 IndexedDB 里：内容包含加锁笔记的明文，不能放进导出目录，也不能放进可能被同步的 vault。
 */
export namespace RenderCache {
	const storeName = "notes";
	// app:// 地址的前缀在不同设备、不同安装之间会变，存的时候换成占位符
	const resourcePlaceholder = "app://export-render-cache/";
	// 这些代码块的结果只取决于笔记自身。其他插件代码块（dataview、tasks、query……）可能读取整个 vault，一律不缓存
	const selfContainedBlock = /^block-language-(ad-.+|ansi|a|mermaid|mindmap)$/;

	let database: Promise<IDBDatabase> | undefined;

	function request<T>(req: IDBRequest<T>): Promise<T> {
		return new Promise((resolve, reject) => {
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error);
		});
	}

	async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
		if (!database) {
			// @ts-ignore appId 是每个 vault 唯一的 id
			const open = indexedDB.open(`${app.appId}-webpage-html-export-render`, 1);
			open.onupgradeneeded = () => open.result.createObjectStore(storeName);
			database = request(open);
			database.catch(() => database = undefined);
		}
		return (await database).transaction(storeName, mode).objectStore(storeName);
	}

	/**
	 * 渲染结果依赖的一切：渲染代码本身、Obsidian 版本和设置、启用的插件，以及笔记和它（递归）嵌入的所有文件。
	 * 其他插件的内部设置无法得知，改了以后需要手动"清除缓存"。
	 */
	export function keyFor(file: TFile, renderCode: string): string {
		// @ts-ignore
		const plugins = Object.values(app.plugins.plugins).map((plugin: any) => plugin.manifest.id + "@" + plugin.manifest.version).filter((id) => !id.startsWith("webpage-html-export-pro@")).sort();
		// @ts-ignore
		const parts: unknown[] = [renderCode, apiVersion, moment.locale(), app.vault.config, document.body.classList.contains("theme-dark"), plugins];

		const visited = new Set<string>();
		const visit = (dependency: TFile) => {
			if (visited.has(dependency.path)) return;
			visited.add(dependency.path);
			parts.push(dependency.path, dependency.stat.mtime, dependency.stat.size);
			for (const embed of app.metadataCache.getFileCache(dependency)?.embeds ?? []) {
				const target = app.metadataCache.getFirstLinkpathDest(getLinkpath(embed.link), dependency.path);
				if (target) visit(target);
				else parts.push(embed.link);
			}
		};
		visit(file);

		return crypto.createHash("sha1").update(JSON.stringify(parts)).digest("hex");
	}

	export async function load(file: TFile, key: string): Promise<RenderedNote | undefined> {
		try {
			const entry = await request((await store("readonly")).get(file.path));
			if (entry?.key !== key) return undefined;
			return { previewClass: entry.previewClass, sizerHtml: entry.sizerHtml.replaceAll(resourcePlaceholder, Platform.resourcePathPrefix) };
		}
		catch (error) {
			console.warn("Render cache could not be read, rendering normally", error);
			return undefined;
		}
	}

	/** 是否可以缓存：结果只取决于笔记自身和它嵌入的文件 */
	export function isCacheable(rendered: HTMLElement): boolean {
		// 读取 vault 其他内容的动态部分
		if (rendered.querySelector(".dataview, .internal-query, .bases-embed, .block-button")) return false;
		// MathJax 只为本次运行中实际渲染过的字符生成样式，跳过渲染会导致公式缺样式
		if (rendered.querySelector("mjx-container")) return false;
		return Array.from(rendered.querySelectorAll("[class*='block-language-']")).every((block) =>
			Array.from(block.classList).every((name) => !name.startsWith("block-language-") || selfContainedBlock.test(name)));
	}

	export async function save(file: TFile, key: string, note: RenderedNote): Promise<void> {
		try {
			const sizerHtml = note.sizerHtml.replaceAll(Platform.resourcePathPrefix, resourcePlaceholder);
			await request((await store("readwrite")).put({ key, previewClass: note.previewClass, sizerHtml }, file.path));
		}
		catch (error) {
			console.warn("Render cache could not be written", error);
		}
	}

	/** 清掉已删除或改名的笔记 */
	export async function prune(): Promise<void> {
		try {
			const notes = await store("readwrite");
			for (const path of await request(notes.getAllKeys())) {
				if (!app.vault.getFileByPath(path as string)) notes.delete(path);
			}
		}
		catch (error) {
			console.warn("Render cache could not be cleaned up", error);
		}
	}

	export async function clear(): Promise<void> {
		await request((await store("readwrite")).clear());
	}
}

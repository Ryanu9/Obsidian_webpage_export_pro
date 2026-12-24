// Obsidian 里的选择器 → 导出网页里的选择器
const selectorReplacements: { [pattern: string]: string } = {
	"\\[href": "[data-href",
	"\\.search-input-": "#search-",
	"\\.workspace-leaf-content\\[data-type.+?(markdown|pdf|canvas|kanban|excalidraw).*?\\]": "",
	"\\.nav-files-container": "#file-explorer",
	"\\.workspace-leaf-content": ".leaf-content",
	"\\.leaf>.leaf-content": ".leaf .leaf-content",
	"\\.markdown-reading-view": "#center-content",
	"\\.markdown-preview-sizer|\\.markdown-preview-section": ".markdown-preview-sizer",
	"\\.horizontal-main-container|\\.workspace": "#main-horizontal",
};

/**
 * 把样式表改写成导出网页使用的形式。
 * 导出（AssetLoader）和本地预览（scripts/preview.mjs）共用，保证预览到的样式与导出结果一致。
 */
export function toExportedStyle(css: string): string {
	for (const pattern in selectorReplacements) {
		css = css.replace(new RegExp(pattern, "g"), selectorReplacements[pattern]);
	}

	// inject font-display:swap into @font-face rules that don't have it (CWV: prevent FOIT)
	return css.replace(/@font-face\s*\{(?![^}]*font-display)([^}]*)\}/g, '@font-face{$1font-display:swap;}');
}

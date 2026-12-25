import { Notice, Plugin, PluginSettingTab, SearchComponent, TAbstractFile, TFile, TFolder } from 'obsidian';
import { Path } from 'src/plugin/utils/path';
import pluginStylesBlacklist from 'src/assets/third-party-styles-blacklist.txt';
import { ExportLog } from 'src/plugin/render-api/render-api';
import { createDropdown, createFeatureSetting, createFileInput, createGroup, createPassword, createRow, createSlider, createText, createToggle, createWideRow, filterSettings, generateSettingsFromObject } from './settings-components';
import { ExportPipelineOptions } from "src/plugin/website/pipeline-options.js";
import { FlowList } from 'src/plugin/features/flow-list';
import { i18n } from '../translations/language';
import { EmojiStyle } from 'src/shared/website-data';
import { GiscusInputPosition, GiscusLoading, GiscusMapping, GiscusOptions } from 'src/shared/features/giscus';
import supportedStyleIds from "src/assets/plugin-style-ids.json";
import { SupportedPluginStyles } from '../asset-loaders/supported-plugin-styles';
import postcss from 'postcss';
import safeParser from 'postcss-safe-parser';

// #region Settings Definition

export enum ExportPreset {
	Online = "online",
	Local = "local",
	RawDocuments = "raw-documents",
}

export enum LogLevel {
	All = "all",
	Warning = "warning",
	Error = "error",
	Fatal = "fatal",
	None = "none",
}

export interface ExportConfig {
	name: string;
	filesToExport: string[];
	exportPath: string;
	exportPreset: ExportPreset;
	exportOptions: any; // Deep copy of ExportPipelineOptions
	openAfterExport: boolean;
}

export class Settings {
	public static settingsVersion: string = "0.0.0";

	public static exportOptions: ExportPipelineOptions = new ExportPipelineOptions();

	public static logLevel: LogLevel = LogLevel.Warning;
	public static titleProperty: string = "title";
	public static rssDateProperty: string = "date";
	public static onlyExportModified: boolean = true;
	public static deleteOldFiles: boolean = true;
	public static exportPreset: ExportPreset = ExportPreset.Online;
	public static openAfterExport: boolean = true;

	// Export Configurations
	public static exportConfigs: ExportConfig[] = [];

	// Graph View Settings
	public static filePickerBlacklist: string[] = ["(^|\\/)node_modules\\/", "(^|\\/)dist\\/", "(^|\\/)dist-ssr\\/", "(^|\\/)\\.vscode\\/"]; // ignore node_modules, dist, and .vscode
	public static filePickerWhitelist: string[] = ["\\.\\w+$"]; // only include files with extensions

	public static async onlinePreset() {
		Settings.exportOptions.inlineCSS = false;
		Settings.exportOptions.inlineFonts = false;
		Settings.exportOptions.inlineHTML = false;
		Settings.exportOptions.inlineJS = false;
		Settings.exportOptions.inlineMedia = false;
		Settings.exportOptions.inlineOther = false;

		Settings.exportOptions.slugifyPaths = true;
		Settings.exportOptions.graphViewOptions.setAvailable(true);
		Settings.exportOptions.fileNavigationOptions.setAvailable(true);
		Settings.exportOptions.searchOptions.setAvailable(true);
		Settings.exportOptions.rssOptions.setAvailable(true);
		Settings.exportOptions.combineAsSingleFile = false;

		await SettingsPage.saveSettings();
	}

	public static async localPreset() {
		Settings.exportOptions.inlineCSS = true;
		Settings.exportOptions.inlineFonts = true;
		Settings.exportOptions.inlineHTML = false;
		Settings.exportOptions.inlineJS = true;
		Settings.exportOptions.inlineMedia = true;
		Settings.exportOptions.inlineOther = true;
		Settings.exportOptions.slugifyPaths = true;
		Settings.exportOptions.graphViewOptions.setAvailable(true);
		Settings.exportOptions.fileNavigationOptions.setAvailable(true);
		Settings.exportOptions.searchOptions.setAvailable(false);
		Settings.exportOptions.rssOptions.setAvailable(false);
		Settings.exportOptions.combineAsSingleFile = true;

		await SettingsPage.saveSettings();
	}

	public static async rawDocumentsPreset() {
		Settings.exportOptions.inlineCSS = true;
		Settings.exportOptions.inlineFonts = true;
		Settings.exportOptions.inlineHTML = true;
		Settings.exportOptions.inlineJS = true;
		Settings.exportOptions.inlineMedia = true;
		Settings.exportOptions.inlineOther = true;
		Settings.exportOptions.slugifyPaths = false;
		Settings.exportOptions.graphViewOptions.setAvailable(false);
		Settings.exportOptions.fileNavigationOptions.setAvailable(false);
		Settings.exportOptions.searchOptions.setAvailable(false);
		Settings.exportOptions.rssOptions.setAvailable(false);
		Settings.exportOptions.combineAsSingleFile = false;

		await SettingsPage.saveSettings();
	}

	static getAllFilesFromPaths(paths: string[]): string[] {
		const files: string[] = [];

		const allFilePaths = app.vault.getFiles().map(f => f.path);
		if (!paths || paths.length == 0) return allFilePaths;

		for (const path of paths) {
			const file = app.vault.getAbstractFileByPath(path);
			if (file instanceof TFile) files.push(file.path);
			else if (file instanceof TFolder) {
				const newFiles = allFilePaths.filter((f) => f.startsWith(file?.path ?? "*"));
				files.push(...newFiles);
			}
		};

		let filteredFiles = files.filter((file) => Settings.filePickerBlacklist.every((pattern) => !file.match(new RegExp(pattern))));
		filteredFiles = filteredFiles.filter((file) => Settings.filePickerWhitelist.every((pattern) => file.match(new RegExp(pattern))));
		return filteredFiles;
	}

	static getFilesToExport(): TFile[] {
		return this.getAllFilesFromPaths(Settings.exportOptions.filesToExport).map(p => app.vault.getFileByPath(p)).filter(f => f) as TFile[];
	}

	static saveExportConfig(name: string): void {
		const config: ExportConfig = {
			name: name,
			filesToExport: [...Settings.exportOptions.filesToExport],
			exportPath: Settings.exportOptions.exportPath,
			exportPreset: Settings.exportPreset,
			exportOptions: SettingsPage.deepCopy(Settings.exportOptions),
			openAfterExport: Settings.openAfterExport
		};

		const existingIndex = Settings.exportConfigs.findIndex(c => c.name === name);
		if (existingIndex >= 0) {
			Settings.exportConfigs[existingIndex] = config;
		} else {
			Settings.exportConfigs.push(config);
		}

		SettingsPage.saveSettings();
	}

	static loadExportConfig(name: string): boolean {
		const config = Settings.exportConfigs.find(c => c.name === name);
		if (!config) return false;

		Settings.exportOptions.filesToExport = [...config.filesToExport];
		Settings.exportOptions.exportPath = config.exportPath;
		Settings.exportPreset = config.exportPreset;
		Settings.openAfterExport = config.openAfterExport;

		// Deep copy export options
		SettingsPage.deepAssign(Settings.exportOptions, config.exportOptions);
		Settings.exportOptions.reconstructFeatureOptions();

		SettingsPage.saveSettings();
		return true;
	}

	static deleteExportConfig(name: string): void {
		Settings.exportConfigs = Settings.exportConfigs.filter(c => c.name !== name);
		SettingsPage.saveSettings();
	}

	static getExportConfigNames(): string[] {
		return Settings.exportConfigs.map(c => c.name);
	}


}

// #endregion

/** 从 giscus 网站生成的脚本里读出设置。脚本里没有仓库信息时不做改动，返回 false */
function importGiscusScript(giscus: GiscusOptions, script: string): boolean {
	const read = (name: string) => script.match(new RegExp(`data-${name}=["']([^"']+)["']`))?.[1];
	if (!read("repo") && !read("repo-id")) return false;

	giscus.repo = read("repo") ?? giscus.repo;
	giscus.repoId = read("repo-id") ?? giscus.repoId;
	giscus.category = read("category") ?? giscus.category;
	giscus.categoryId = read("category-id") ?? giscus.categoryId;
	giscus.mapping = (read("mapping") as GiscusMapping) ?? giscus.mapping;
	giscus.strict = read("strict") ? read("strict") == "1" : giscus.strict;
	giscus.reactionsEnabled = read("reactions-enabled") ? read("reactions-enabled") == "1" : giscus.reactionsEnabled;
	giscus.emitMetadata = read("emit-metadata") ? read("emit-metadata") == "1" : giscus.emitMetadata;
	giscus.inputPosition = (read("input-position") as GiscusInputPosition) ?? giscus.inputPosition;
	giscus.theme = read("theme") ?? giscus.theme;
	giscus.lang = read("lang") ?? giscus.lang;
	giscus.loading = (read("loading") as GiscusLoading) ?? giscus.loading;
	return true;
}

export class SettingsPage extends PluginSettingTab {

	display() {
		const { containerEl: container } = this;
		const lang = i18n.settings;

		container.empty();
		container.addClass("webpage-html-settings");

		const search = new SearchComponent(container.createDiv({ cls: "html-export-search" }));
		search.setPlaceholder(lang.page.searchPlaceholder);
		const tabBar = container.createDiv({ cls: "html-export-tabs", attr: { role: "tablist" } });

		const tabs = [
			{ title: lang.pageFeatures.title, render: this.renderPageFeatures },
			{ title: lang.generalSettingsSection.title, render: this.renderGeneralSettings },
			{ title: lang.styleOptionsSection.title, render: this.renderStyleSettings },
			{ title: lang.pageEncryption.title, render: this.renderEncryptionSettings },
			{ title: lang.exportSettingsSection.title, render: this.renderExportSettings },
		].map(({ title, render }) => {
			const button = tabBar.createEl("button", { cls: "html-export-tab", text: title, attr: { role: "tab" } });
			const panel = container.createDiv({ cls: "html-export-panel", attr: { role: "tabpanel" } });
			panel.createDiv({ cls: "html-export-panel-title", text: title });
			render.call(this, panel);
			return { button, panel };
		});
		const panels = tabs.map(({ panel }) => panel);

		const noResults = container.createDiv({ cls: "html-export-no-results", text: lang.page.noResults });
		noResults.hide();

		// 平时只显示当前标签页；搜索时显示所有标签页里匹配的设置
		const update = () => {
			const searching = search.getValue().trim() != "";
			const found = filterSettings(panels, search.getValue());
			noResults.toggle(!found);
			container.toggleClass("is-searching", searching);

			tabs.forEach(({ button, panel }, i) => {
				const active = !searching && i == SettingsPage.activeTab;
				button.toggleClass("is-active", active);
				button.setAttribute("aria-selected", active.toString());
				if (!searching) panel.toggle(active);
			});
		};

		tabs.forEach(({ button }, i) => button.addEventListener("click", () => {
			SettingsPage.activeTab = i;
			search.setValue("");
			update();
		}));
		search.onChange(update);
		update();

		const support = createGroup(container.createDiv({ cls: "html-export-support" }));
		createRow(support, "", lang.support).addButton((button) => button
			.setButtonText("Buy me a coffee")
			.onClick(() => window.open("https://www.buymeacoffee.com/c1trus")));
	}

	private renderPageFeatures(panel: HTMLElement) {
		const lang = i18n.settings;
		const options = Settings.exportOptions;

		const layout = createGroup(panel, lang.page.layoutGroup);
		createFeatureSetting(layout, lang.sidebars.title, options.sidebarOptions, lang.sidebars.description);
		createFeatureSetting(layout, lang.fileNavigation.title, options.fileNavigationOptions, lang.fileNavigation.description);
		createFeatureSetting(layout, lang.outline.title, options.outlineOptions, lang.outline.description);
		createFeatureSetting(layout, lang.graphView.title, options.graphViewOptions, lang.graphView.description);
		createFeatureSetting(layout, lang.search.title, options.searchOptions, lang.search.description);
		createFeatureSetting(layout, lang.navbar.title, options.navbarOptions, lang.navbar.description);
		createFeatureSetting(layout, lang.themeToggle.title, options.themeToggleOptions, lang.themeToggle.description);

		const content = createGroup(panel, lang.page.contentGroup);
		createFeatureSetting(content, lang.document.title, options.documentOptions, lang.document.description, (items) => {
			generateSettingsFromObject(options.documentOptions, items);
			createToggle(items, lang.addPageIcon.title,
				() => options.addPageIcon,
				(value) => options.addPageIcon = value,
				lang.addPageIcon.description);
		});
		createFeatureSetting(content, lang.codeBlock.title, options.codeBlockOptions, lang.codeBlock.description);
		createFeatureSetting(content, lang.tags.title, options.tagOptions, lang.tags.description);
		createFeatureSetting(content, lang.aliases.title, options.aliasOptions, lang.aliases.description);
		createFeatureSetting(content, lang.properties.title, options.propertiesOptions, lang.properties.description);
		createFeatureSetting(content, lang.backlinks.title, options.backlinkOptions, lang.backlinks.description);
		createFeatureSetting(content, lang.linkPreview.title, options.linkPreviewOptions, lang.linkPreview.description);

		const homeAndFooter = createGroup(panel, lang.page.homeAndFooterGroup);
		createFeatureSetting(homeAndFooter, lang.featuredHomepage.title, options.featuredHomepageOptions, lang.featuredHomepage.description);
		createFeatureSetting(homeAndFooter, lang.footerLinks.title, options.footerLinksOptions, lang.footerLinks.description);
		createFeatureSetting(homeAndFooter, lang.copyright.title, options.copyrightOptions, lang.copyright.description);
		createFeatureSetting(homeAndFooter, lang.giscus.title, options.giscusOptions, lang.giscus.description, (items) => this.renderGiscusOptions(items));

		const other = createGroup(panel, lang.page.otherGroup);
		createFeatureSetting(other, lang.customHead.title, options.customHeadOptions, lang.customHead.description);
		createFeatureSetting(other, lang.rss.title, options.rssOptions, lang.rss.description);
		createFeatureSetting(other, lang.vercelInsights.title, options.vercelInsightsOptions, lang.vercelInsights.description);
	}

	private renderGiscusOptions(items: HTMLElement) {
		const lang = i18n.settings;
		const giscus = Settings.exportOptions.giscusOptions;
		items.empty();

		createWideRow(items, lang.optionNames?.script ?? "Giscus script", lang.giscus.info_script).addTextArea((text) => text
			.setPlaceholder("<script ...></script>")
			.onChange(async (script) => {
				if (!importGiscusScript(giscus, script)) return;
				await SettingsPage.saveSettings();
				new Notice(lang.page.giscusImported);
				this.renderGiscusOptions(items);
			}));

		generateSettingsFromObject(giscus, items);
	}

	private renderGeneralSettings(panel: HTMLElement) {
		const lang = i18n.settings;
		const options = Settings.exportOptions;

		const site = createGroup(panel);
		createText(site, lang.siteName.title,
			() => options.siteName,
			(value) => options.siteName = value,
			lang.siteName.description);

		createFileInput(site,
			() => options.faviconPath,
			(value) => options.faviconPath = value,
			{
				name: lang.favicon.title,
				description: lang.favicon.description,
				placeholder: i18n.pathInputPlaceholder,
				makeRelativeToVault: true,
				pickFolder: false,
				validation: (path) => path.validate(
					{
						allowEmpty: true,
						allowAbsolute: true,
						allowRelative: true,
						allowFiles: true,
						requireExists: true,
						requireExtentions: ["png", "ico", "jpg", "jpeg", "svg"]
					}),
				browseButton: true,
			});

		const bg = lang.backgroundImage;
		const light = createGroup(panel, `${bg.title} · ${bg.lightSectionLabel}`, bg.description);
		createText(light, bg.lightUrlLabel,
			() => options.backgroundImageLightUrl,
			(value) => options.backgroundImageLightUrl = value,
			bg.lightUrlDescription,
			"https://example.com/background-light.gif").setClass("html-export-path-row");
		createSlider(light, bg.blurLabel,
			() => options.backgroundLightBlur,
			(value) => options.backgroundLightBlur = value,
			bg.blurDescription, 0, 100, 1);
		createSlider(light, bg.opacityLabel,
			() => options.backgroundLightOpacity,
			(value) => options.backgroundLightOpacity = value,
			bg.opacityDescription, 0, 100, 1);

		const dark = createGroup(panel, `${bg.title} · ${bg.darkSectionLabel}`);
		createText(dark, bg.darkUrlLabel,
			() => options.backgroundImageDarkUrl,
			(value) => options.backgroundImageDarkUrl = value,
			bg.darkUrlDescription,
			"https://example.com/background-dark.gif").setClass("html-export-path-row");
		createSlider(dark, bg.blurLabel,
			() => options.backgroundDarkBlur,
			(value) => options.backgroundDarkBlur = value,
			bg.blurDescription, 0, 100, 1);
		createSlider(dark, bg.opacityLabel,
			() => options.backgroundDarkOpacity,
			(value) => options.backgroundDarkOpacity = value,
			bg.opacityDescription, 0, 100, 1);
	}

	private renderStyleSettings(panel: HTMLElement) {
		const lang = i18n.settings;
		const options = Settings.exportOptions;

		const theme = createGroup(panel);
		createDropdown(theme, lang.themeName.title,
			// @ts-ignore
			() => options.themeName || app.vault?.config?.cssTheme || "Default",
			(value) => options.themeName = value,
			this.getInstalledThemesRecord(),
			lang.themeName.description,
			lang.optionValues?.themeName);
		createDropdown(theme, lang.iconEmojiStyle.title,
			() => options.iconEmojiStyle,
			(value) => options.iconEmojiStyle = value,
			EmojiStyle,
			lang.iconEmojiStyle.description);

		const css = createGroup(panel);
		const plugins = this.getPluginsWithCss().map(({ id, name }) => ({ key: id, name }));
		this.createCheckList(css, lang.includePluginCSS.title, lang.includePluginCSS.description, plugins, options.includePluginCss);

		const styleIds = this.getStyleTagIds()
			.filter((id) => !supportedStyleIds.ids.contains(id) && !supportedStyleIds.ignoreIds.contains(id))
			.map((id) => ({ key: id, name: id }));
		this.createCheckList(css, lang.includeStyleCssIds.title, lang.includeStyleCssIds.description, styleIds, options.includeStyleCssIds);
	}

	/** 可以勾选多项的列表，直接修改传入的 checked。没有可选的项时不显示 */
	private createCheckList(container: HTMLElement, name: string, desc: string, items: { key: string, name: string }[], checked: string[]) {
		if (items.length == 0) return;

		const list = new FlowList();
		list.generate(createWideRow(container, name, desc).controlEl);
		for (const item of items) {
			list.addItem(item.name, checked.contains(item.key), (value) => {
				// 只增删这一项，保留已勾选、但插件目前没启用所以没列出来的项
				checked.remove(item.key);
				if (value) checked.push(item.key);
				SettingsPage.saveSettings();
			});
		}
	}

	private renderEncryptionSettings(panel: HTMLElement) {
		const lang = i18n.settings;
		const encryption = lang.pageEncryption;
		const options = Settings.exportOptions;

		createToggle(createGroup(panel), encryption.info_enablePageEncryption,
			() => options.enablePageEncryption,
			(value) => {
				options.enablePageEncryption = value;
				updateDisabled();
			},
			encryption.desc_enablePageEncryption);

		const passwords = createGroup(panel, lang.page.passwordGroup);
		const lockScreen = createGroup(panel, lang.page.lockScreenGroup);
		const dependents = [
			createPassword(passwords, encryption.info_defaultEncryptionPassword,
				() => options.defaultEncryptionPassword,
				(value) => options.defaultEncryptionPassword = value,
				encryption.desc_defaultEncryptionPassword),
			createPassword(passwords, encryption.info_masterEncryptionPassword,
				() => options.masterEncryptionPassword,
				(value) => options.masterEncryptionPassword = value),
			createText(lockScreen, encryption.info_encryptionPromptText,
				() => options.encryptionPromptText,
				(value) => options.encryptionPromptText = value,
				"",
				lang.lockScreen.title),
			createText(lockScreen, encryption.info_encryptionDescriptionText,
				() => options.encryptionDescriptionText,
				(value) => options.encryptionDescriptionText = value,
				"",
				lang.lockScreen.description),
			createToggle(lockScreen, encryption.info_enableGiscusOnEncryptedPages,
				() => options.enableGiscusOnEncryptedPages,
				(value) => options.enableGiscusOnEncryptedPages = value),
		];

		const updateDisabled = () => dependents.forEach((setting) => setting.setDisabled(!options.enablePageEncryption));
		updateDisabled();
	}

	private renderExportSettings(panel: HTMLElement) {
		const lang = i18n.settings;
		const options = Settings.exportOptions;

		const files = createGroup(panel, lang.page.linksAndFilesGroup);
		createToggle(files, lang.relativeHeaderLinks.title,
			() => options.relativeHeaderLinks,
			(value) => options.relativeHeaderLinks = value,
			lang.relativeHeaderLinks.description);
		createToggle(files, lang.slugifyPaths.title,
			() => options.slugifyPaths,
			(value) => options.slugifyPaths = value,
			lang.slugifyPaths.description);
		createToggle(files, lang.makeOfflineCompatible.title,
			() => options.offlineResources,
			(value) => options.offlineResources = value,
			lang.makeOfflineCompatible.description);
		createToggle(files, lang.deleteOldFiles.title,
			() => Settings.deleteOldFiles,
			(value) => Settings.deleteOldFiles = value,
			lang.deleteOldFiles.description);

		const properties = createGroup(panel, lang.page.propertiesGroup);
		createText(properties, lang.titleProperty.title,
			() => Settings.titleProperty,
			(value) => Settings.titleProperty = value,
			lang.titleProperty.description);
		createText(properties, lang.rssDateProperty.title,
			() => Settings.rssDateProperty,
			(value) => Settings.rssDateProperty = value,
			lang.rssDateProperty.description);

		const debug = createGroup(panel, lang.obsidianSettingsSection.title);
		createDropdown(debug, lang.logLevel.title,
			() => Settings.logLevel,
			(value) => Settings.logLevel = value,
			LogLevel,
			lang.logLevel.description,
			lang.optionValues?.logLevel);
		createRow(debug, lang.debug).addButton((button) => button
			.setButtonText(lang.page.copy)
			.onClick(async () => {
				// 设置页可能在单独的窗口里，要用按钮所在窗口的剪贴板，主窗口没有焦点时不允许写入
				await button.buttonEl.win.navigator.clipboard.writeText(ExportLog.getDebugInfo());
				new Notice(lang.page.debugCopied);
			}));
	}

	// #region Class Functions and Variables
	static plugin: Plugin;
	static loaded = false;
	/** 上次打开的标签页，重新打开设置时回到这里 */
	private static activeTab = 0;

	constructor(plugin: Plugin) {
		super(app, plugin);
		SettingsPage.plugin = plugin;
	}

	/** 已启用、有 styles.css、并且不在黑名单里的插件 */
	getPluginsWithCss(): { id: string, name: string }[] {
		const blacklist = pluginStylesBlacklist.replaceAll("\r", "").split("\n");
		// @ts-ignore
		const { manifests, enabledPlugins } = app.plugins;

		return Array.from(enabledPlugins as Set<string>)
			.map((id) => manifests[id])
			.filter((manifest) => manifest?.dir
				&& manifest.id != SettingsPage.plugin.manifest.id
				&& !blacklist.includes(manifest.id)
				&& new Path(manifest.dir).joinString("styles.css").exists);
	}

	public static nameStylesheet(stylesheet: string): string {
		const words: string[] = [];
		const commentWords: string[] = [];
		const commonWords = new Set([
			'svelte', 'wrapper', 'container', 'item', 'button', 'input', 'text', 'style',
			'color', 'background', 'margin', 'padding', 'width', 'height', 'display', 'position', 'font', "cm", "pcr", "app", "workspace"
		]);

		const root = safeParser(stylesheet);

		// Extract words from top comments
		root.nodes.forEach(node => {
			if (node.type === 'comment') {
				const commentText = node.text.toLowerCase();
				const extractedWords = commentText.match(/\b\w+\b/g) || [];
				commentWords.push(...extractedWords);
			} else {
				// Stop processing after encountering the first non-comment node
				return false;
			}
		});

		// Extract words from selectors
		root.walkRules((rule) => {
			const selectors = rule.selector.match(/[.#][\w-]+/g) || [];
			selectors.forEach(selector => {
				const parts = selector.slice(1).split('-');
				words.push(...parts);
			});
		});

		// Filter and count occurrences
		const wordCounts = words
			.filter(word => word.length > 1 && !commonWords.has(word.toLowerCase()))
			.reduce((acc, word) => {
				acc[word.toLowerCase()] = (acc[word.toLowerCase()] || 0) + 1;
				return acc;
			}, {} as Record<string, number>);

		// Add comment words that appear in styles
		commentWords.forEach(word => {
			if (wordCounts.hasOwnProperty(word)) {
				wordCounts[word] += 1;
			}
		});

		// Sort words by frequency
		const sortedWords = Object.entries(wordCounts)
			.sort((a, b) => b[1] - a[1]);

		if (sortedWords.length === 0) {
			return "generic-stylesheet";
		}

		if (sortedWords.length > 1 && sortedWords[0][1] === sortedWords[1][1]) {
			return `${sortedWords[0][0]}-${sortedWords[1][0]}-stylesheet`;
		} else {
			return `${sortedWords[0][0]}-stylesheet`;
		}
	}

	public static nameStyles() {
		// name all stylesheets and add the name as their id
		const stylesheets = document.styleSheets;
		for (let i = 1; i < stylesheets.length; i++) {
			// @ts-ignore
			const styleID = stylesheets[i].ownerNode?.id;

			if (!styleID || styleID == "") {
				// first check if it has any non-statandard attributes that can be used to uniquely identify it
				// @ts-ignore
				const attributes = stylesheets[i].ownerNode?.attributes;
				if (attributes) {
					const attrList = Array.from(attributes) as Attr[];

					// First try to find most meaningful data attribute
					const priorityPrefixes = ['source-plugin', 'type', 'name', 'source'];
					let foundPriorityAttr = false;

					for (const prefix of priorityPrefixes) {
						const attr = attrList.find((a) => a.name === `data-${prefix}`);
						if (attr) {
							// @ts-ignore
							stylesheets[i].ownerNode.id = `${prefix}-${attr.value}-stylesheet`;
							foundPriorityAttr = true;
							break;
						}
					}

					if (!foundPriorityAttr) {
						// Collect all data attributes
						const dataAttrs = attrList
							.filter((attr) => attr.name.startsWith('data-'))
							.map((attr) => ({
								name: attr.name.substring(5),
								value: attr.value
							}));

						if (dataAttrs.length > 0) {
							// Combine all data attributes into ID
							const id = dataAttrs
								.map(attr => `${attr.name}${attr.value ? `-${attr.value}` : ''}`)
								.join('-');
							// @ts-ignore
							stylesheets[i].ownerNode.id = `${id}-stylesheet`;
							continue;
						}
					} else {
						continue;
					}
				}

				// Check for other unique attributes if no data- attributes found
				let hasUniqueAttr = false;
				if (attributes) {
					for (const attr of attributes) {
						if (!["type", "id"].contains(attr.name) && !attr.name.startsWith("data-")) {
							// check if the attribute is unique
							const elements = document.querySelectorAll(`[${attr.name}]`);
							if (elements.length == 1) {
								// @ts-ignore
								stylesheets[i].ownerNode.id = `${attr.name}-stylesheet`;
								hasUniqueAttr = true;
								break;
							}
						}
					}
				}

				if (hasUniqueAttr) continue;

				if (!stylesheets[i].ownerNode?.textContent?.contains("svelte-"))
					continue;

				// @ts-ignore
				stylesheets[i].ownerNode.id = this.nameStylesheet(stylesheets[i].ownerNode.textContent);
			}
		}
	}

	getStyleTagIds(): string[] {
		SettingsPage.nameStyles();
		let ids: string[] = [];
		document.querySelectorAll('style').forEach((style) => {
			if (style.id) ids.push(style.id);
		});
		return ids;
	}

	getInstalledThemesRecord(): Record<string, string> {
		// @ts-ignore
		const themes = Object.values(app.customCss.themes) as { name: string, author: string }[];

		const themeRecord: Record<string, string> =
		{
			// @ts-ignore
			"Current": "obsidian-current-theme",
			"Default": "Default",
		};

		for (const theme of themes) {
			themeRecord[theme.name] = theme.name;
		}

		return themeRecord;
	}
	static deepAssign(truth: any, source: any) {
		if (!source) return;
		let objects = Object.values(truth);
		let keys = Object.keys(truth);
		for (let i = 0; i < objects.length; i++) {
			let key = keys[i];
			let type = typeof objects[i];
			if (type == "object" && source[key] != undefined) {
				if (Array.isArray(objects[i])) {
					truth[key] = source[key];
				}
				else {
					SettingsPage.deepAssign(objects[i], source[key]);
				}
			}
			else if (source[key] != undefined) {
				truth[key] = source[key];
			}
		}

		return truth;
	}

	static deepCopy(truth: any): any {
		return JSON.parse(JSON.stringify(truth));
	}

	static deepRemoveStartingWith(truth: any, prefix: string): any {
		const keys = Object.keys(truth);
		for (let i = 0; i < keys.length; i++) {
			if (keys[i].startsWith(prefix)) {
				delete truth[keys[i]];
			}

			let type = typeof truth[keys[i]];
			if (type == "object") {
				SettingsPage.deepRemoveStartingWith(truth[keys[i]], prefix);
			}
		}
		return truth;
	}

	static async loadSettings() {
		const loadedSettings = await SettingsPage.plugin.loadData();
		// do a deep object assign so any non exisant values anywhere in the default settings are preserved
		SettingsPage.deepAssign(Settings, loadedSettings);
		// Reconstruct feature option instances to preserve constructor-set properties
		Settings.exportOptions.reconstructFeatureOptions();
		SettingsPage.saveSettings();
		SettingsPage.loaded = true;
	}

	static async saveSettings() {
		let copy = SettingsPage.deepCopy({ ...Settings });
		copy = SettingsPage.deepRemoveStartingWith(copy, "info_");
		await SettingsPage.plugin.saveData(copy);
	}

	static renameFile(file: TAbstractFile, oldPath: string) {
		const oldPathParsed = new Path(oldPath).path;
		let fileList = Settings.exportOptions.filesToExport;
		const index = fileList.indexOf(oldPathParsed);
		if (index >= 0) {
			fileList[index] = file.path;
		}

		SettingsPage.saveSettings();
	}

	// #endregion
}

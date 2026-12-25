import { FrontMatterCache, TFile } from "obsidian";
import { Path } from "src/plugin/utils/path";
import { Attachment } from "src/plugin/utils/downloadable";
import { OutlineTree } from "src/plugin/features/outline-tree";
import { Website } from "./website";
import { _MarkdownRendererInternal, ExportLog } from "src/plugin/render-api/render-api";
import { MarkdownRendererAPI } from "src/plugin/render-api/render-api";
import { ExportPipelineOptions } from "src/plugin/website/pipeline-options.js";
import { DocumentType } from "src/shared/website-data";
import { Settings } from "src/plugin/settings/settings";
import { AssetHandler } from "src/plugin/asset-loaders/asset-handler";
import { Shared } from "src/shared/shared";
import { moment } from "obsidian";
import { encryptContent } from "src/plugin/utils/encryption-utils";
import { LockScreen } from "src/plugin/features/lock-screen";
import { FeaturedHomepage } from "src/plugin/features/featured-homepage";
import { CODE_BLOCK_STYLE_ID, codeBlockStyles } from "src/shared/code-block-styles";
import { getImageSize, NATURAL_SIZE_ATTRIBUTE } from "src/plugin/utils/image-size";
import { createCreatedUpdatedBar, createInsertedFeature, createYamlProperties, fillAliases, fillTags, getDisplayedTags, insertCreatedUpdatedBar, insertYamlProperties, moveAliasesAfterCreatedUpdatedBar, yamlPropertiesStyles, YAML_PROPERTIES_STYLE_ID } from "src/shared/page-meta";
import { insertFileCard } from "src/shared/file-card";
import * as crypto from "crypto";

export class WebpageOutputData {
	public html: string = "";
	public title: string = "";
	public icon: string = "";
	public encrypted: boolean = false;
	public description: string = "";
	public author: string = "";
	public fullURL: string = "";
	public rssDate: string = "";
	public pathToRoot: string = "";
	public coverImageURL: string = "";
	public allTags: string[] = [];
	public inlineTags: string[] = [];
	public frontmatterTags: string[] = [];
	public aliases: string[] = [];
	public backlinks: Webpage[] = [];
	public headings: { heading: string, level: number, id: string, headingEl: HTMLElement }[] = [];
	public renderedHeadings: { heading: string, level: number, id: string }[] = [];
	public descriptionOrShortenedContent: string = "";
	public searchContent: string = "";
	public srcLinks: string[] = [];
	public hrefLinks: string[] = [];
	public linksToOtherFiles: string[] = [];
}

/** 属性栏里的值不一定是字符串（例如 author 可以是列表），所以先转成文字 */
function escapeHtml(value: unknown): string {
	return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export class Webpage extends Attachment {
	public get source(): TFile {
		return super.source as TFile;
	}

	public set source(file: TFile) {
		super.source = file;
	}

	public website: Website;
	public pageDocument: Document = document.implementation.createHTMLDocument();
	public attachments: Attachment[] = [];
	public type: DocumentType = DocumentType.Markdown;
	public title: string = "";
	public icon: string = "";

	/**
	 * @param file The original markdown file to export
	 * @param destination The absolute path to the FOLDER we are exporting to
	 * @param name The name of the file being exported without the extension
	 * @param website The website this file is part of
	 * @param options The options for exporting this file
	 */
	constructor(file: TFile, filename: string, website: Website, options?: ExportPipelineOptions) {
		if (!MarkdownRendererAPI.isConvertable(file.extension)) throw new Error("File type not supported: " + file.extension);

		const targetPath = website.getTargetPathForFile(file, filename);
		options = Object.assign(Settings.exportOptions, options);

		super("", targetPath, file, options);
		this.targetPath.setExtension("html");
		this.exportOptions = options;
		this.source = file;
		this.website = website;

		if (this.exportOptions.flattenExportPaths)
			this.targetPath.parent = Path.emptyPath;
	}

	public outputData: WebpageOutputData = new WebpageOutputData();

	public get isEncryptedPage(): boolean {
		return this.encryptionPasswords.length > 0;
	}

	/** 要求加密却没有任何可用密码：既无法加密，也不能当作普通页面明文导出 */
	public get isLockedWithoutPassword(): boolean {
		return this.isLocked && this.encryptionPasswords.length === 0;
	}

	private get isLocked(): boolean {
		return this.exportOptions.enablePageEncryption && this.frontmatter["locked"] === true;
	}

	public get encryptionCacheKey(): string | undefined {
		const encryptionPasswords = this.encryptionPasswords;
		if (encryptionPasswords.length === 0) return undefined;

		const secret = this.exportOptions.encryptionCacheSecret;
		if (!secret) return undefined;

		const giscusOptions = this.exportOptions.giscusOptions;
		const payload = JSON.stringify({
			version: 5,
			passwords: encryptionPasswords,
			prompt: this.exportOptions.encryptionPromptText,
			description: this.exportOptions.encryptionDescriptionText,
			enableGiscusOnEncryptedPages: this.exportOptions.enableGiscusOnEncryptedPages,
			giscus: this.exportOptions.enableGiscusOnEncryptedPages && giscusOptions.enabled
				? {
					repo: giscusOptions.repo,
					repoId: giscusOptions.repoId,
					category: giscusOptions.category,
					categoryId: giscusOptions.categoryId,
					mapping: giscusOptions.mapping,
					strict: giscusOptions.strict,
					reactionsEnabled: giscusOptions.reactionsEnabled,
					emitMetadata: giscusOptions.emitMetadata,
					inputPosition: giscusOptions.inputPosition,
					lang: giscusOptions.lang,
					loading: giscusOptions.loading,
				}
				: undefined,
		});

		return crypto.createHmac("sha256", secret).update(payload).digest("hex");
	}

	/**
	 * @returns 页面要求加密但没有加密成功时返回 false，此时不会产生任何输出，调用方不能写盘
	 */
	public async generateOutput(): Promise<boolean> {
		const output = new WebpageOutputData();
		const encryptionPasswords = this.encryptionPasswords;
		const isEncryptedPage = encryptionPasswords.length > 0;
		const publicDescription = isEncryptedPage ? "" : this.descriptionOrShortenedContent;

		output.title = this.title;
		output.icon = this.icon;
		output.encrypted = isEncryptedPage;
		output.description = publicDescription;
		output.author = this.author;
		output.fullURL = this.fullURL;
		output.rssDate = this.rssDate;
		output.pathToRoot = this.pathToRoot.path;
		output.coverImageURL = isEncryptedPage ? "" : this.coverImageURL ?? "";
		output.frontmatterTags = this.frontmatterTags;
		output.allTags = isEncryptedPage ? output.frontmatterTags : this.allTags;
		output.aliases = this.aliases;
		output.backlinks = this.backlinks;
		output.inlineTags = isEncryptedPage ? [] : this.inlineTags;
		output.headings = isEncryptedPage ? [] : this.headings;
		output.renderedHeadings = isEncryptedPage ? [] : await this.getRenderedHeadings();
		output.descriptionOrShortenedContent = publicDescription;
		output.searchContent = isEncryptedPage ? "" : this.searchContent;
		output.srcLinks = isEncryptedPage ? [] : this.srcLinks;
		output.hrefLinks = isEncryptedPage ? [] : this.hrefLinks;
		output.linksToOtherFiles = this.linksToOtherFiles;

		// --------------------------------------------------------------------------------
		// Page Encryption Logic (在生成安全的公开 metadata 之后执行)
		// --------------------------------------------------------------------------------
		let encryptionSucceeded = false;
		if (this.exportOptions.enablePageEncryption) {
			if (this.isLocked) {
				if (encryptionPasswords.length > 0) {
					const centerContent = this.pageDocument.querySelector("#center-content");
					if (centerContent) {
						// 大纲位于 #center-content 之外，需一并放进加密内容，否则标题会以明文留在页面中。
						// 放在 .obsidian-document 内，SPA 切换页面时会随文档一起被替换，不会残留到下一页。
						const outlineEl = this.pageDocument.querySelector("#outline") as HTMLElement | null;
						const outsideOutline = outlineEl && !centerContent.contains(outlineEl) ? outlineEl : null;
						let outlineTemplate: HTMLTemplateElement | null = null;
						if (outsideOutline) {
							outlineTemplate = this.pageDocument.createElement("template");
							outlineTemplate.setAttribute("data-encrypted-outline", "true");
							outlineTemplate.innerHTML = outsideOutline.outerHTML;
							(centerContent.querySelector(".obsidian-document") ?? centerContent).appendChild(outlineTemplate);
						}
						const originalHtml = centerContent.innerHTML;
						outlineTemplate?.remove();

						// Encrypt content
						try {
							const encryptedData = encryptionPasswords.map(password => encryptContent(originalHtml, password));

							// 用只保留标题栏的空大纲占位，解锁后由前端换回解密出的大纲
							if (outsideOutline) {
								const placeholder = outsideOutline.cloneNode(false) as HTMLElement;
								const header = outsideOutline.querySelector(":scope > .feature-header");
								if (header) placeholder.appendChild(header.cloneNode(true));
								placeholder.setAttribute("data-encrypted-outline-placeholder", "true");
								outsideOutline.replaceWith(placeholder);
							}

							// Generate lock screen HTML
							centerContent.innerHTML = LockScreen.generateLockScreenHtml(
								this.exportOptions.encryptionPromptText,
								this.exportOptions.encryptionDescriptionText
							);

							// Static injection for Giscus on encrypted pages
							if (this.exportOptions.enableGiscusOnEncryptedPages && this.exportOptions.giscusOptions.enabled) {
								const lockContainer = centerContent.querySelector("#password-lock-container");
								if (lockContainer) {
									const giscusWrapper = lockContainer.createDiv({ cls: "password-lock__giscus" });
									giscusWrapper.style.marginTop = "3rem";
									giscusWrapper.style.width = "100%";
									giscusWrapper.style.maxWidth = "var(--file-line-width)";
									giscusWrapper.createDiv({ cls: "giscus" }); // Container for Giscus to inject into
									const script = giscusWrapper.createEl("script");
									script.src = "https://giscus.app/client.js";
									script.setAttribute("data-repo", this.exportOptions.giscusOptions.repo);
									script.setAttribute("data-repo-id", this.exportOptions.giscusOptions.repoId);
									script.setAttribute("data-category", this.exportOptions.giscusOptions.category);
									script.setAttribute("data-category-id", this.exportOptions.giscusOptions.categoryId);
									script.setAttribute("data-mapping", this.exportOptions.giscusOptions.mapping);
									script.setAttribute("data-strict", this.exportOptions.giscusOptions.strict ? "1" : "0");
									script.setAttribute("data-reactions-enabled", this.exportOptions.giscusOptions.reactionsEnabled ? "1" : "0");
									script.setAttribute("data-emit-metadata", this.exportOptions.giscusOptions.emitMetadata ? "1" : "0");
									script.setAttribute("data-input-position", this.exportOptions.giscusOptions.inputPosition);
									script.setAttribute("data-theme", "preferred_color_scheme"); // Default, will be synced
									script.setAttribute("data-lang", this.exportOptions.giscusOptions.lang);
									script.setAttribute("data-loading", this.exportOptions.giscusOptions.loading);
									script.crossOrigin = "anonymous";
									script.async = true;
								}
							}

							// Generate and inject decryption script
							const scriptEl = this.pageDocument.createElement("script");
							scriptEl.textContent = LockScreen.generateDecryptionScript(encryptedData);
							scriptEl.setAttribute("data-unlock-script", "true"); // Mark for SPA handling
							this.pageDocument.body.appendChild(scriptEl);
							encryptionSucceeded = true;

							ExportLog.log(`Encrypted page: ${this.source.path} (${encryptionPasswords.length} password${encryptionPasswords.length === 1 ? "" : "s"})`, "Encryption");
						}
						catch (e) {
							ExportLog.error(e, `Failed to encrypt page: ${this.source.path}`);
						}
					}
				}
				else {
					ExportLog.warning(`Page marked as locked but no password provided: ${this.source.path}`);
				}
			}
		}

		// 只有确认加密成功的加锁页面才允许输出，任何一步没走通都不能退回明文
		if (this.isLocked && !encryptionSucceeded) return false;

		// 获取最终的 HTML（可能已加密）
		output.html = this.html;
		this.data = output.html;

		this.outputData = output;
		return true;
	}

	private get encryptionPasswords(): string[] {
		if (!this.isLocked) return [];

		const frontmatterPassword = this.frontmatter?.["password"]?.toString().trim();
		const defaultPassword = this.exportOptions.defaultEncryptionPassword?.trim();
		const pagePassword = frontmatterPassword || defaultPassword;
		const masterPassword = this.exportOptions.masterEncryptionPassword?.trim();
		const passwords = [pagePassword, masterPassword].filter((password): password is string => !!password);

		return [...new Set(passwords)];
	}

	private get searchContent(): string {
		const contentElement = this.sizerElement ?? this.viewElement ?? this.pageDocument?.body;
		if (!contentElement) {
			return "";
		}

		const skipSelector = ".featured-homepage, .math, svg, img, .frontmatter, .metadata-container, .yaml-properties-container, .created-updated-bar, #tags, #aliases, .file-card-meta, .heading-after, style, script, .heading-collapse-indicator, .heading-anchor-copy-button, .list-bullet, .copy-code-button, .code-lang-label";
		const blockTags = new Set(['DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TR', 'BLOCKQUOTE', 'PRE', 'HR', 'BR', 'UL', 'OL', 'TABLE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER']);

		function extractText(element: Element): string {
			if (element.matches && element.matches(skipSelector)) return '';

			let result = '';
			for (const child of Array.from(element.childNodes)) {
				if (child.nodeType === 3) { // TEXT_NODE
					if (child.parentElement?.closest(skipSelector)) continue;
					const text = child.textContent?.trim() || '';
					if (text) result += text + ' ';
				} else if (child.nodeType === 1) { // ELEMENT_NODE
					const el = child as Element;
					const tagName = el.tagName;
					const childText = extractText(el);
					if (childText.trim()) {
						if (blockTags.has(tagName)) {
							result += '\n' + childText.trim() + '\n';
						} else {
							result += childText;
						}
					}
				}
			}
			return result;
		}

		let content = extractText(contentElement);

		content += '\n' + this.hrefLinks.join(" ");
		content += '\n' + this.srcLinks.join(" ");

		// Collapse multiple newlines but preserve single ones
		content = content.replace(/[ \t]+/g, ' ');
		content = content.replace(/\n\s*\n+/g, '\n');
		content = content.trim();

		return content;
	}

	/**
	 * The HTML string for the file
	 */
	private get html(): string {
		const htmlString = "<!DOCTYPE html> " + this.pageDocument.documentElement.outerHTML;
		return htmlString;
	}

	/**
	 * The element that contains the content of the document, aka the markdown-preview-view or view-content
	 */
	private get viewElement(): HTMLElement | undefined {
		return this.pageDocument.querySelector(".obsidian-document") as HTMLElement;
	}

	/**
	 * The element that determines the size of the document, aka the markdown-preview-sizer
	 */
	private get sizerElement(): HTMLElement | undefined {
		return (this.pageDocument.querySelector(".canvas-wrapper") ?? this.pageDocument.querySelector(".markdown-preview-sizer") ?? this.pageDocument.querySelector(".obsidian-document")) as HTMLElement | undefined;
	}

	/**
	 * The header eleent which holds the title and various other non-body text info
	 */
	private get headerElement(): HTMLElement | undefined {
		return this.pageDocument.querySelector(".header") as HTMLElement | undefined;
	}

	/**
	 * The footer element which holds the footer text
	 */
	private get footerElement(): HTMLElement | undefined {
		return this.pageDocument.querySelector(".footer") as HTMLElement | undefined;
	}

	/**
	 * The relative path from exportPath to rootFolder
	 */
	private get pathToRoot(): Path {
		const ptr = Path.getRelativePath(this.targetPath, new Path(this.targetPath.workingDirectory), true);
		return ptr;
	}

	private get allTags(): string[] {
		const tags = this.frontmatterTags.concat(this.inlineTags);

		// remove duplicates
		const uniqueTags = tags.filter((tag, index) => tags.indexOf(tag) == index);

		return uniqueTags;
	}

	private get frontmatterTags(): string[] {
		let tags: string[] = [];
		const frontmatterTags = this.frontmatter?.tags || [];

		// if frontmatter.tags is not an array, make it an array
		if (!Array.isArray(frontmatterTags)) {
			tags = [String(frontmatterTags)];
		} else {
			tags = frontmatterTags.map((tag) => String(tag));
		}

		// if a tag doesn't start with a #, add it
		tags = tags.map(tag => tag.startsWith("#") ? tag : "#" + tag);

		return tags;
	}

	private get inlineTags(): string[] {
		const tagCaches = app.metadataCache.getFileCache(this.source)?.tags?.values();
		const tags: string[] = [];
		if (tagCaches) {
			tags.push(...Array.from(tagCaches).map((tag) => tag.tag));
		}

		return tags;
	}

	public get headings(): { heading: string, level: number, id: string, headingEl: HTMLElement }[] {
		const headers: { heading: string, level: number, id: string, headingEl: HTMLElement }[] = [];
		if (this.pageDocument) {
			this.pageDocument.querySelectorAll<HTMLElement>(".heading").forEach((headerEl) => {
				let level = parseInt(headerEl.tagName[1]);
				if (headerEl.closest("[class^='block-language-']") || headerEl.closest(".markdown-embed.inline-embed")) level += 6;
				const heading = headerEl.getAttribute("data-heading") ?? headerEl.innerText ?? "";
				headers.push({ heading, level, id: headerEl.id, headingEl: headerEl });
			});
		}

		return headers;
	}

	private async getRenderedHeadings(): Promise<{ heading: string; level: number; id: string; }[]> {
		const headings = this.headings.map((header) => { return { heading: header.heading, level: header.level, id: header.id } });

		for (const header of headings) {
			const h = await MarkdownRendererAPI.renderMarkdownSimple(header.heading) ?? header.heading;
			header.heading = h;
		}

		return headings;
	}

	private get aliases(): string[] {
		const aliases = this.frontmatter?.aliases ?? [];
		return aliases;
	}

	private get description(): string {
		return this.frontmatter["description"] || this.frontmatter["summary"] || "";
	}

	private get descriptionOrShortenedContent(): string {
		let description = this.description;

		if (!description) {
			if (!this.viewElement) return "";
			const content = this.viewElement.cloneNode(true) as HTMLElement;
			content.querySelectorAll(`h1, h2, h3, h4, h5, h6, .mermaid, table, mjx-container, style, script, 
.breadcrumb-container, .mod-header, .mod-footer, .metadata-container, .frontmatter, .yaml-properties-container, .created-updated-bar, #tags, #aliases, .file-card-meta, img[src^="data:"]`).forEach((heading) => heading.remove());

			description = content.innerText || content.textContent || "";
			content.remove();
		}

		// remove all remaining html tags, replace newlines with spaces and multiple whitespace characters with single space
		description = description.replace(/<[^>]*>?/gm, "");
		description = description.replace(/\s+/g, " ").trim();

		// truncate to 200 characters to prevent various issues like URI_TOO_LONG in Giscus and for SEO
		if (description.length > 200) {
			description = description.substring(0, 197) + "...";
		}

		return description ?? "";
	}

	private get author(): string {
		return this.frontmatter["author"] || this.exportOptions.rssOptions.authorName || "";
	}

	private get fullURL(): string {
		const url = Path.joinStrings(this.exportOptions.rssOptions.siteUrl ?? "", this.targetPath.path).path;
		return url;
	}

	private get rssDate(): string {
		// if it has a date in the frontmatter, use that
		const date = this.frontmatter[Settings.rssDateProperty];
		console.log(date);
		if (date) return date;

		// if it doesn't, use the file's modified date
		const mtimeMs = this.source.stat.mtime;
		const rssDate = new Date(mtimeMs).toISOString();
		return rssDate;
	}

	private get backlinks(): Webpage[] {
		// @ts-ignore Obsidian exposes this at runtime, but the bundled type definition omits it.
		const backlinks = Array.from((app.metadataCache.getBacklinksForFile(this.source)?.data?.keys?.() ?? []) as Iterable<string>);
		let linkedWebpages = backlinks.map((path) => this.website.index.getWebpage(path)) as Webpage[];
		linkedWebpages = linkedWebpages.filter((page) => page != undefined);
		return linkedWebpages;
	}

	private get coverImageURL(): string | undefined {
		const frontmatterImage = this.frontmatterImageSrc;
		if (frontmatterImage)
		{
			if (frontmatterImage.startsWith("http") || frontmatterImage.startsWith("data:")) return frontmatterImage;

			const resolvedPath = this.website.getFilePathFromSrc(frontmatterImage, this.source.path);
			const attachment = this.website.index.getFile(resolvedPath.pathname, true);
			if (attachment) return attachment.targetPath.path;

			return resolvedPath.slugify(this.exportOptions.slugifyPaths).path;
		}

		if (!this.viewElement) return undefined;
		let mediaPathStr = this.viewElement.querySelector("img")?.getAttribute("src") ?? "";
		if (mediaPathStr.startsWith("data:")) return undefined;
		const hasMedia = mediaPathStr.length > 0;
		if (!hasMedia) return undefined;

		if (!mediaPathStr.startsWith("http") && !mediaPathStr.startsWith("data:")) {
			// Use getFilePathFromSrc to properly resolve app:// URLs and other paths
			const resolvedPath = this.website.getFilePathFromSrc(mediaPathStr, this.source.path);
			const attachment = this.website.index.getFile(resolvedPath.pathname, true);

			if (attachment) {
				mediaPathStr = attachment.targetPath.path;
			} else {
				// Fallback to resolved path if attachment not found
				mediaPathStr = resolvedPath.path;
			}

			const mediaPath = Path.joinStrings(this.exportOptions.rssOptions.siteUrl ?? "", mediaPathStr);
			mediaPathStr = mediaPath.path;
		}

		return mediaPathStr;
	}

	/** 分享到社交平台时的配图。平台只认完整网址，设置了站点网址时补全 */
	private get shareImageURL(): string {
		const image = this.coverImageURL ?? "";
		if (!image || image.startsWith("data:")) return "";
		if (/^https?:/.test(image)) return image;
		return Path.joinStrings(this.exportOptions.rssOptions.siteUrl ?? "", image).path;
	}

	private get frontmatter(): FrontMatterCache {
		const frontmatter = app.metadataCache.getFileCache(this.source)?.frontmatter ?? {};
		return frontmatter;
	}

	private get frontmatterImageSrc(): string {
		const property = this.exportOptions.featuredHomepageOptions?.imageProperty ?? "image";
		return FeaturedHomepage.normalizeImageSource(this.frontmatter[property] ?? this.frontmatter["image"]);
	}

	private get srcLinks(): string[] {
		const srcEls = this.srcLinkElements.map((item) => item.getAttribute("src")) as string[];
		return srcEls;
	}
	private get hrefLinks(): string[] {
		const hrefEls = this.hrefLinkElements.map((item) => item.getAttribute("href")) as string[];
		return hrefEls;
	}
	private get srcLinkElements(): HTMLImageElement[] {
		const srcEls = (Array.from(this.pageDocument.querySelectorAll(".obsidian-document [src]:not(head *)")) as HTMLImageElement[]);
		return srcEls;
	}
	/** 面包屑的首页链接、附件卡片本来就是导出后的地址，不是笔记链接：不参与链接修正，也不计入页面之间的链接（关系图等） */
	private get hrefLinkElements(): HTMLAnchorElement[] {
		const hrefEls = (Array.from(this.pageDocument.querySelectorAll(".obsidian-document [href]:not(head *, .breadcrumb-container *, #tags *, .file-card, .file-link[href^='data:'])")) as HTMLAnchorElement[]);
		return hrefEls;
	}
	private get linksToOtherFiles(): string[] {
		const links = this.hrefLinks;
		// "?query=..." 是标签搜索链接（正文行内标签、属性栏标签），不是文件
		const otherFiles = links.filter((link) => !link.startsWith("#") && !link.startsWith("?") && !link.startsWith(Shared.libFolderName + "/") && !link.startsWith("http") && !link.startsWith("data:"));
		return otherFiles;
	}

	public async build(): Promise<Webpage | undefined> {
		let isMedia = MarkdownRendererAPI.viewableMediaExtensions.contains(this.source.extension);
		if (isMedia) this.type = DocumentType.Attachment;

		this.viewElement?.setAttribute("data-type", this.type);

		// get title and icon
		const titleInfo = await _MarkdownRendererInternal.getTitleForFile(this.source);
		const iconInfo = await _MarkdownRendererInternal.getIconForFile(this.source);
		this.title = titleInfo.title;
		this.icon = iconInfo.icon;
		this.icon = await MarkdownRendererAPI.renderMarkdownSimple(this.icon) ?? this.icon;


		if (this.exportOptions.inlineMedia)
			await this.inlineMedia();

		if (this.exportOptions.addHeadTag)
			await this.addHead();

		if (this.exportOptions.fixLinks) {
			this.remapLinks();
			this.remapEmbedLinks();
		}

		if (this.exportOptions.addHeadTag) this.preloadFirstImage();

		// 放在链接修正之后，属性栏里的 ?query= 标签链接和外部链接不需要再解析
		this.insertPageMeta();

		// add math styles to the document. They are here and not in <head> because they are unique to each document
		if (this.exportOptions.addMathjaxStyles && this.viewElement?.querySelector("mjx-container")) {
			const mathStyleEl = document.createElement("style");
			mathStyleEl.id = "MJX-CHTML-styles";
			await AssetHandler.mathjaxStyles.load();
			mathStyleEl.innerHTML = AssetHandler.mathjaxStyles.data as string;
			this.viewElement?.prepend(mathStyleEl);
		}

		// inject outline
		if (this.exportOptions.outlineOptions.enabled) {
			const headerTree = new OutlineTree(this, 1);
			headerTree.id = "outline";
			headerTree.showNestingIndicator = true;
			headerTree.minCollapsableDepth = 1;
			this.exportOptions.outlineOptions.insertFeature(this.pageDocument.documentElement, await headerTree.generate());
		}

		// if html will be inlined, un-collapse the tree containing this file
		const fileExplorer = this.pageDocument.querySelector("#file-explorer");
		if (fileExplorer && this.exportOptions.fileNavigationOptions.exposeStartingPath && this.exportOptions.inlineHTML) {
			const unixPath = this.targetPath.path;
			let fileElement: HTMLElement = fileExplorer?.querySelector(`[href="${unixPath}"]`) as HTMLElement;
			fileElement = fileElement?.closest(".tree-item") as HTMLElement;
			while (fileElement) {
				fileElement?.classList.remove("is-collapsed");
				const children = fileElement?.querySelector(".tree-item-children") as HTMLElement;
				if (children) children.style.display = "block";
				fileElement = fileElement?.parentElement?.closest(".tree-item") as HTMLElement;
			}
		}

		if (this.exportOptions.includeJS) {
			const bodyScript = this.pageDocument.body.createEl("script");
			bodyScript.setAttribute("defer", "");
			bodyScript.innerText = AssetHandler.themeLoadJS.data.toString();
			this.pageDocument.body.prepend(bodyScript);
		}

		this.pageDocument.documentElement.lang = moment.locale();

		if (!await this.generateOutput()) return undefined;

		return this;
	}

	public async renderDocument(): Promise<Webpage | undefined> {
		this.pageDocument.documentElement.innerHTML = this.website.webpageTemplate.getDocElementInner();

		// render the file
		const centerContent = this.pageDocument.querySelector("#center-content") as HTMLElement;
		if (!centerContent) return undefined;

		const options = { ...this.exportOptions, container: centerContent };
		const renderInfo = await MarkdownRendererAPI.renderFile(this.source, options);

		const contentEl = renderInfo?.contentEl;
		if (!contentEl) return undefined;
		if (MarkdownRendererAPI.checkCancelled()) return undefined;

		// set the document's type
		this.type = (renderInfo?.viewType as DocumentType) ?? DocumentType.Markdown;

		if (this.type == "markdown") {
			contentEl.classList.toggle("allow-fold-headings", this.exportOptions.documentOptions.allowFoldingHeadings);
			contentEl.classList.toggle("allow-fold-lists", this.exportOptions.documentOptions.allowFoldingLists);
			contentEl.classList.add("is-readable-line-width");

			const cssclasses = this.frontmatter['cssclasses'];
			if (cssclasses && cssclasses.length > 0) contentEl.classList.add(...cssclasses);
		}

		if (this.sizerElement) this.sizerElement.style.paddingBottom = "";

		return this;
	}

	public async getAttachments(): Promise<Attachment[]> {
		// 普通链接 [[工具.zip]] 指向的文件也要一起导出，否则点开是 404
		const linkedFiles = this.hrefLinkElements.map((link) => this.getLinkedFile(link)?.path ?? "");
		const sources = [this.frontmatterImageSrc, ...this.srcLinks, ...linkedFiles].filter((src) => src && src.trim().length > 0);
		for (const src of sources) {
			// data URL 可能有几 MB，要先排除：下面的正则遇到很长的连续字符会卡死
			if (src.startsWith("data:")) continue;
			if (!src.startsWith("app://") && /\w+:(\/\/|\\\\)/.exec(src)) continue; // link is a URL except for app://

			const sourcePath = this.website.getFilePathFromSrc(src, this.source.path).pathname;
			let attachment = this.attachments.find((attachment) => attachment.sourcePath == sourcePath);
			attachment ??= this.website.index.getFile(sourcePath);
			attachment ??= await this.website.createAttachmentFromSrc(src, this.source);

			if (!sourcePath || !attachment) {
				ExportLog.log("Attachment source not found: " + src);
				continue;
			}

			if (!this.attachments.includes(attachment))
				this.attachments.push(attachment);
		}

		return this.attachments;
	}

	/** 普通链接 [[工具.zip]] 指向的附件。指向笔记、白板等时返回 undefined */
	private getLinkedFile(link: HTMLElement): TFile | undefined {
		const href = link.getAttribute("href")?.split("#")[0];
		if (!href || !link.classList.contains("internal-link") || /^\w+:/.test(href)) return undefined;

		const file = app.vault.getFileByPath(this.website.getFilePathFromSrc(href, this.source.path).pathname);
		const isNote = !file || (MarkdownRendererAPI.isConvertable(file.extension) && !MarkdownRendererAPI.viewableMediaExtensions.contains(file.extension));
		return isNote ? undefined : file;
	}

	/** 图片、音视频和 PDF 在新标签页打开，其他附件下载，文件名用原来的 */
	private setFileLink(link: HTMLElement, file: TFile) {
		// 选中导出的图片等有自己的页面，按普通页面处理
		const attachment = this.website.index.getFile(file.path);
		if (!attachment || attachment instanceof Webpage) return;

		link.classList.add("file-link");
		if (MarkdownRendererAPI.extentionToTag(file.extension) != "iframe") link.setAttribute("target", "_blank");
		else link.setAttribute("download", file.name);

		// 单文件导出没有单独的附件文件
		if (this.exportOptions.inlineMedia && attachment.data instanceof Buffer)
			link.setAttribute("href", `data:application/octet-stream;base64,${attachment.data.toString("base64")}`);
	}

	public resolveLink(link: string | null, linkEl: HTMLElement, preferAttachment: boolean = false): string | undefined {
		if (!link) return "";
		// 要在正则之前，见 getAttachments
		if (link.startsWith("data:"))
			return;
		if ((!link.startsWith("app://") && /\w+:(\/\/|\\\\)/.exec(link)))
			return;
		if (link?.startsWith("?"))
			return;
		if (link.startsWith("mailto:"))
			return;

		if (link.startsWith("#")) {
			let headerText = (linkEl?.getAttribute("data-href") ?? link).replaceAll(" ", "_").replaceAll(":", "").replaceAll("__", "_").substring(1);

			// Only apply numbering if this header is in the headerMap (i.e., it's an actual header)
			if (this.headerMap.has(headerText)) {
				let hrefValue = `#${headerText}_${this.headerMap.get(headerText)}`;
				if (!this.exportOptions.relativeHeaderLinks)
					hrefValue = this.targetPath + hrefValue;
				return hrefValue;
			}

			// For non-header links (like footnotes), return the link unchanged
			return link;
		}

		const linkSplit = link.split("#")[0].split("?")[0];
		const attachmentPath = this.website.getFilePathFromSrc(linkSplit, this.source.path);
		const attachment = this.website.index.getFile(attachmentPath.pathname, preferAttachment);
		if (!attachment) {
			// otherwise resolve it as best as possible
			const resolved = attachmentPath.slugify(this.exportOptions.slugifyPaths).setExtension("html");
			return resolved.path;
		}

		if (attachment.sourceStat?.size) {
			linkEl.setAttribute("data-file-size", attachment.sourceStat.size.toString());
		}

		let hash = (linkEl?.getAttribute("data-href") ?? link).split("#")[1] ?? "";
		if (hash != "") hash = "#" + hash;

		if (attachment.targetPath.extensionName == "html") {
			const headerText = hash.replaceAll(" ", "_").replaceAll(":", "").replaceAll("__", "_").substring(1);
			// Only apply numbering if this header is in the headerMap
			if (this.headerMap.has(headerText)) {
				const headerId = this.headerMap.get(headerText);
				hash = `#${headerText}_${headerId}`;
			}
			// Otherwise keep the hash unchanged (for footnotes, etc.)
		}

		return attachment.targetPath.path + hash;
	}

	readonly headerMap = new Map();
	private remapLinks() {
		// convert the data-heading to the id
		this.pageDocument
			.querySelectorAll("h1, h2, h3, h4, h5, h6")
			.forEach((headerEl) => {
				let headerText = (headerEl.getAttribute("data-heading") ?? headerEl.textContent ?? "").replaceAll(" ", "_").replaceAll(":", "").replaceAll("__", "_");
				let headerId = this.headerMap.get(headerText);
				if (headerId) {
					headerId = `${+headerId + 1}`;
				} else {
					headerId = "0";
				}

				this.headerMap.set(headerText, headerId);

				headerEl.setAttribute(
					"id",
					`${headerText}_${headerId}`
				);
			});

		const links = this.hrefLinkElements;
		for (const link of links) {
			const href = link.getAttribute("href");
			const linkedFile = this.getLinkedFile(link);
			const newHref = this.resolveLink(href, link);
			link.setAttribute("href", newHref ?? href ?? "");
			link.setAttribute("target", "_self");
			link.classList.toggle("is-unresolved", !newHref);
			if (linkedFile) this.setFileLink(link, linkedFile);
		}
	}

	/**
	 * CWV CLS: 写上图片的真实宽高，浏览器在图片加载前就能按比例预留空间，懒加载时下方内容不会被推开；
	 * 前端的长图折叠也能据此在初始化时直接判断，不必等图片加载。
	 * pageDocument 是惰性文档，图片不会真正加载（naturalWidth 恒为 0），所以从附件数据的文件头读取尺寸；
	 * 外链图片用渲染笔记时记下的尺寸。
	 * 用户在 Obsidian 里指定了宽度（![[img|300]]）时，只按比例补上高度。
	 */
	private setIntrinsicImageSize(img: HTMLImageElement, originalSrc: string | null) {
		const recordedSize = img.getAttribute(NATURAL_SIZE_ATTRIBUTE)?.split("x").map(Number);
		img.removeAttribute(NATURAL_SIZE_ATTRIBUTE);
		const hasWidth = img.hasAttribute("width");
		const hasHeight = img.hasAttribute("height");
		if ((hasWidth && hasHeight) || !originalSrc) return;

		let data: Buffer | undefined;
		if (originalSrc.startsWith("data:")) {
			const base64 = originalSrc.match(/^data:image\/[^;,]+;base64,(.*)$/)?.[1];
			if (base64) data = Buffer.from(base64, "base64");
		}
		else if (originalSrc.startsWith("app://") || !/\w+:(\/\/|\\\\)/.exec(originalSrc)) {
			const sourcePath = this.website.getFilePathFromSrc(originalSrc, this.source.path).pathname;
			const attachmentData = this.attachments.find((attachment) => attachment.sourcePath == sourcePath)?.data;
			if (attachmentData instanceof Buffer) data = attachmentData;
		}

		const size = data ? getImageSize(data) : recordedSize ? { width: recordedSize[0], height: recordedSize[1] } : undefined;
		if (!size) return;

		if (!hasWidth && !hasHeight) {
			img.setAttribute("width", String(size.width));
			img.setAttribute("height", String(size.height));
		}
		else if (hasWidth) {
			const width = parseFloat(img.getAttribute("width") ?? "");
			if (width > 0) img.setAttribute("height", String(Math.round(width * size.height / size.width)));
		}
		else {
			const height = parseFloat(img.getAttribute("height") ?? "");
			if (height > 0) img.setAttribute("width", String(Math.round(height * size.width / size.height)));
		}
	}

	private remapEmbedLinks() {
		const links = this.srcLinkElements;
		let imgIndex = 0;

		for (const link of links) {
			const src = link.getAttribute("src");
			const newSrc = this.resolveLink(src, link, true);
			link.setAttribute("src", newSrc ?? src ?? "");
			link.setAttribute("target", "_self");
			link.classList.toggle("is-unresolved", !newSrc);

			if (link.matches(".file-embed.mod-generic")) {
				const fileName = src && !src.startsWith("data:") ? this.website.getFilePathFromSrc(src, this.source.path).fullName : undefined;
				insertFileCard(link, fileName, moment.locale());
				continue;
			}

			const tag = link.tagName.toLowerCase();
			switch (tag) {
				case "img":
					this.setIntrinsicImageSize(link as HTMLImageElement, src);

					if (imgIndex++ < 2) {
						link.setAttribute("loading", "eager");
						link.setAttribute("fetchpriority", "high");
					} else {
						link.setAttribute("loading", "lazy");
						link.setAttribute("decoding", "async");
					}
					break;
				case "iframe":
					link.setAttribute("loading", "lazy");
					break;
				case "video":
				case "audio":
					link.setAttribute("preload", "metadata");
					break;
			}
		}
	}

	private async addHead() {
		let rootPath = this.pathToRoot.slugified(this.exportOptions.slugifyPaths).path;
		if (rootPath == "") rootPath = ".";

		// 加密页的摘要和配图来自正文，而 <head> 不在加密范围内，不能写进来
		const summary = this.isEncryptedPage ? "" : this.descriptionOrShortenedContent;
		const image = this.isEncryptedPage ? "" : this.shareImageURL;
		const title = escapeHtml(this.title);
		const description = escapeHtml(summary || (this.exportOptions.siteName + " - " + this.title));
		let head =
			`
<title>${title}</title>
<base href="${rootPath}">
<meta name="pathname" content="${this.targetPath}">
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${this.fullURL}">
`;
		if (image) head += `<meta property="og:image" content="${escapeHtml(image)}">`;
		if (this.author) head += `<meta name="author" content="${escapeHtml(this.author)}">`;

		this.pageDocument.head.innerHTML = head + this.pageDocument.head.innerHTML;

		// 代码块、属性栏的样式内联到 <head> 末尾（与前端运行时注入的位置、先后顺序一致，层叠顺序不变），首屏就是最终外观。
		// 前端发现同 id 的样式已存在就不会再注入。
		const minifyCss = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();
		this.pageDocument.head.insertAdjacentHTML("beforeend", `<style id="${CODE_BLOCK_STYLE_ID}">${minifyCss(codeBlockStyles)}</style>`);
		if (this.exportOptions.propertiesOptions.showYamlProperties) {
			this.pageDocument.head.insertAdjacentHTML("beforeend", `<style id="${YAML_PROPERTIES_STYLE_ID}">${minifyCss(yamlPropertiesStyles)}</style>`);
		}
	}

	/**
	 * CWV LCP: preload the first image (likely LCP element) to start loading it earlier
	 * 必须在链接修正之后调用：修正之前的地址是 app://…/本机绝对路径，写进页面既加载不了，又会暴露本地目录。
	 * 加密页跳过：<head> 不在加密范围内，预加载链接会以明文暴露正文里的图片地址
	 */
	private preloadFirstImage() {
		if (this.isEncryptedPage) return;
		const src = this.viewElement?.querySelector("img")?.getAttribute("src");
		if (!src || /^(data|app):/.test(src)) return;

		const link = this.pageDocument.createElement("link");
		link.rel = "preload";
		link.setAttribute("as", "image");
		link.setAttribute("href", src);
		link.setAttribute("fetchpriority", "high");
		// 相对地址以 <base> 为准，必须放在它后面
		this.pageDocument.head.querySelector("base")?.after(link);
	}

	/**
	 * 属性栏、创建/更新时间栏、标签和别名直接写进页面：首屏就在，前端初始化时不会再把正文往下推。
	 * 插入位置和顺序与前端一致（先属性栏、后时间栏、再标签和别名），最终都在标题与 data-bar 之间。
	 */
	private insertPageMeta() {
		const documentEl = this.viewElement;
		if (!documentEl) return;

		// 前端只在笔记页面显示标签和别名，数据来自 metadata.json；加密页的正文标签不会写进去，这里也要一致
		const { tagOptions, aliasOptions } = this.exportOptions;
		const isNote = this.source.extension == "md";
		const showTimes = this.exportOptions.documentOptions.showCreatedUpdatedTime;
		const tags = getDisplayedTags(tagOptions, this.isEncryptedPage ? [] : this.inlineTags, this.frontmatterTags);
		const aliases = this.aliases;

		const properties = createYamlProperties(this.pageDocument, documentEl, this.exportOptions.propertiesOptions, {
			tags: isNote && tagOptions.enabled ? tags : undefined,
			aliases: isNote && aliasOptions.enabled ? aliases : undefined,
			createdTime: showTimes ? this.source.stat.ctime : undefined,
			modifiedTime: showTimes ? this.source.stat.mtime : undefined,
		});
		if (properties) insertYamlProperties(documentEl, properties);

		const headerEl = documentEl.querySelector(".header") as HTMLElement | null;
		if (headerEl && showTimes) {
			const bar = createCreatedUpdatedBar(this.pageDocument, this.source.stat.ctime, this.source.stat.mtime);
			if (bar) insertCreatedUpdatedBar(headerEl, bar);
		}

		if (!isNote) return;
		if (tagOptions.enabled) {
			const tagsEl = createInsertedFeature(this.pageDocument, tagOptions, (el) => fillTags(el, tags));
			// 没有标签时前端也会放一个隐藏的标签栏，data-bar 因此有分隔线，高度要一致
			if (tags.length == 0) tagsEl.style.display = "none";
			tagOptions.insertFeature(this.pageDocument.documentElement, tagsEl);
		}

		if (aliasOptions.enabled && aliases.length > 0) {
			const aliasesEl = createInsertedFeature(this.pageDocument, aliasOptions, (el) => fillAliases(el, aliases));
			if (aliasOptions.insertFeature(this.pageDocument.documentElement, aliasesEl)) moveAliasesAfterCreatedUpdatedBar(this.pageDocument, aliasesEl);
		}
	}

	private async inlineMedia() {
		const elements = Array.from(this.pageDocument.querySelectorAll("[src]:not(head [src])"))
		for (const mediaEl of elements) {
			const rawSrc = mediaEl.getAttribute("src") ?? "";
			const filePath = this.website.getFilePathFromSrc(rawSrc, this.source.path);
			if (filePath.isEmpty || filePath.isDirectory || filePath.isAbsolute) continue;

			const base64 = await filePath.readAsString("base64");
			if (!base64) continue; // 找不到的附件

			let ext = filePath.extensionName;

			//@ts-ignore
			const type = app.viewRegistry.typeByExtension[ext] ?? "audio";

			if (ext === "svg") ext += "+xml";

			mediaEl.setAttribute("src", `data:${type}/${ext};base64,${base64}`);
		};
	}

	public dispose() {
		this.viewElement?.remove();
		// @ts-ignore
		this.pageDocument = undefined;
	}
}

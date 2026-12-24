import { Attachment } from "src/plugin/utils/downloadable";
import { FileTree } from "src/plugin/features/file-tree";
import {  TAbstractFile, TFile, TFolder } from "obsidian";
import {  Settings } from "src/plugin/settings/settings";
import { Path } from "src/plugin/utils/path";
import { ExportLog, MarkdownRendererAPI } from "src/plugin/render-api/render-api";
import { RenderCache } from "src/plugin/render-api/render-cache";
import { AssetLoader } from "src/plugin/asset-loaders/base-asset";
import { AssetType, InlinePolicy, Mutability } from "src/plugin/asset-loaders/asset-types.js";
import { ExportPipelineOptions } from "src/plugin/website/pipeline-options.js";
import { RelationType } from "src/shared/features/feature-options-base";
import { Index as WebsiteIndex } from "src/plugin/website/index";
import { WebpageTemplate } from "./webpage-template";
import { AssetHandler } from "src/plugin/asset-loaders/asset-handler";
import { Webpage } from "./webpage";
import { GraphView } from "src/plugin/features/graph-view";
import { ThemeToggle } from "src/plugin/features/theme-toggle";
import { SearchInput } from "src/plugin/features/search-input";
import { Utils } from "src/plugin/utils/utils";
import { FeaturedHomepage } from "src/plugin/features/featured-homepage";


export class Website
{
	public destination: Path;
	public index: WebsiteIndex;
	
	private sourceFiles: TFile[] = [];
	public get filesToExport(): TFile[]
	{
		return [...this.sourceFiles];
	}

	public fileTree: FileTree;
	public fileTreeAsset: AssetLoader;
	public webpageTemplate: WebpageTemplate;
	public exportOptions: ExportPipelineOptions;
	// load() 先按全部源文件数为构建阶段预留进度；build() 确定实际要构建的页面后再修正
	private reservedBuildProgress = 0;

	constructor(destination: Path | string, options?: ExportPipelineOptions)
	{
		if (typeof destination == "string") destination = new Path(destination);
		this.exportOptions = Object.assign(Settings.exportOptions, options);
		if (!destination.isDirectoryFS) throw new Error("Website destination must be a folder: " + destination.path);
		this.destination = destination;
	}

	private async buildTemplate(): Promise<void>
	{
		const template = this.webpageTemplate;
		await template.loadLayout();
			
		// inject graph view
		if (this.exportOptions.graphViewOptions.enabled)
		{
			template.insertFeature(await new GraphView().generate(), this.exportOptions.graphViewOptions);
		}

		// inject darkmode toggle
		if (this.exportOptions.themeToggleOptions.enabled)
		{
			const themeToggleEl = await new ThemeToggle().generate();

			// 根据是否启用顶部导航栏 + 用户选项，动态决定插入位置：
			// - 启用 navbar 且 moveThemeToggleToNavbar 为 true: 放到 .website-navbar 右侧
			// - 其他情况：保持 ThemeToggleOptions 中的默认插入位置（右侧边栏）
			const placement = this.exportOptions.themeToggleOptions.featurePlacement;
			const originalSelector = placement.selector;
			const originalType = placement.type;

			if (this.exportOptions.navbarOptions?.enabled && this.exportOptions.navbarOptions.moveThemeToggleToNavbar)
			{
				placement.selector = ".website-navbar";
				placement.type = RelationType.End;
			}

			template.insertFeature(themeToggleEl, this.exportOptions.themeToggleOptions);

			// 还原为用户 / 默认设置
			placement.selector = originalSelector;
			placement.type = originalType;
		}

		// Search bar is now created directly in loadLayout() to avoid cross-document issues

		// inject file tree
		if (this.exportOptions.fileNavigationOptions.enabled)
		{
			const fileTreeElContainer = document.body.createDiv();
			fileTreeElContainer.innerHTML = this.fileTreeAsset.getHTML(this.exportOptions);
			const fileTreeEl = fileTreeElContainer.firstElementChild as HTMLElement;

			template.insertFeature(fileTreeEl, this.exportOptions.fileNavigationOptions);
			fileTreeElContainer.remove();
		}

		// inject custom head content
		if (this.exportOptions.customHeadOptions.enabled)
		{
			let string = AssetHandler.customHeadContent.getHTML(this.exportOptions);
			template.insertFeatureString(string, this.exportOptions.customHeadOptions);
		}
	}

	private findCommonRootPath(files: { path: string }[]): string {
		if (!files || files.length === 0) {
			return '';
		}
	
		if (files.length === 1) {
			return new Path(files[0].path).parent?.path ?? '';
		}
	
		const paths = files.map(file => new Path(file.path).split());
		let commonPath: string[] = [];
		const shortestPathLength = Math.min(...paths.map(p => p.length));
	
		for (let i = 0; i < shortestPathLength; i++) {
			const segment = paths[0][i];
			if (paths.every(path => path[i] === segment)) {
				commonPath.push(segment);
			} else {
				break;
			}
		}
	
		// If the common path is just the root, return an empty string
		if (commonPath.length <= 1) {
			return '';
		}
	
		// Remove the last segment if it's not a common parent for all files
		const lastCommonSegment = commonPath[commonPath.length - 1];
		if (!paths.every(path => path.length > commonPath.length || path[commonPath.length - 1] !== lastCommonSegment)) {
			commonPath.pop();
		}
	
		return commonPath.length > 0 ? new Path(commonPath.join("/")).path : '';
	}

	public async load(files?: TFile[]): Promise<this>
	{
		ExportLog.resetProgress();
		this.reservedBuildProgress = files?.length ?? 0;
		ExportLog.addToProgressCap(this.reservedBuildProgress);
		ExportLog.addToProgressCap((files?.length ?? 0) * 0.1);

		this.sourceFiles = files?.filter((file) => file) ?? [];

		let rootPath = this.findCommonRootPath(this.sourceFiles);
		this.exportOptions.exportRoot = rootPath;
		this.includeFeaturedHomepageSourceFile();
		console.log("Root path: " + rootPath);

		await AssetHandler.reloadAssets(this.exportOptions);
		this.index = new WebsiteIndex();
		try
		{
			await this.index.load(this, this.exportOptions);
		}
		catch (error)
		{
			ExportLog.error(error, "Problem loading index");
		}

		try
		{
			this.webpageTemplate = new WebpageTemplate(this.exportOptions, this.index.rssURL.path);
		}
		catch (error)
		{
			ExportLog.error(error, "Problem creating webpage template");
		}

		const featuredHomepageSourceFile = this.exportOptions.featuredHomepageOptions.enabled
			? FeaturedHomepage.findHomepageSourceFile(this.sourceFiles, this.exportOptions.featuredHomepageOptions, this)
			: undefined;

		// create webpages
		const withheldFiles = new Set<TFile>();
		for (const file of this.sourceFiles)
		{
			try
			{
				const isConvertable = MarkdownRendererAPI.isConvertable(file.extension);

				// Make sure files which need to be saved directly without conversion are added to the index as attachments
				if (!isConvertable || (MarkdownRendererAPI.viewableMediaExtensions.contains(file.extension)))
				{
					const data = Buffer.from(await app.vault.readBinary(file));
					const path = this.getTargetPathForFile(file);
					let attachment = new Attachment(data, path, file, this.exportOptions);
					attachment.showInTree = true;
					await this.index.addFile(attachment);
				}

				// Create pages for normal convertable files (md, canvas, excalidraw, etc) as well as convertable media files (png, pdf, etc)
				if (isConvertable)
				{
					let webpage = new Webpage(file, file.name, this, this.exportOptions);
					if (featuredHomepageSourceFile && file.path == featuredHomepageSourceFile.path)
					{
						FeaturedHomepage.applyHomepageTargetPath(webpage, this.exportOptions.featuredHomepageOptions, this);
					}
					if (webpage.isLockedWithoutPassword)
					{
						withheldFiles.add(file);
						await this.index.withholdWebpage(webpage, "no password set");
					}
					else
					{
						webpage.showInTree = true;
						await this.index.addFile(webpage);
					}
				}

				ExportLog.progress(0.1, "Initializing Document", file.path, "var(--color-yellow)");
				await Utils.delay(0);
			}
			catch (error)
			{
				ExportLog.error(error, "Problem initializing document: " + file.path);
				continue;
			}
		}

		// 首页卡片直接从源文件列表取标题和正文摘要，不导出的页面也要从这里去掉
		this.sourceFiles = this.sourceFiles.filter((file) => !withheldFiles.has(file));

		try
		{
			// create file tree asset
			if (this.exportOptions.fileNavigationOptions.enabled)
			{
				const paths = this.index.attachmentsShownInTree.map((file) => new Path(file.sourcePathRootRelative ?? ""));
				this.fileTree = new FileTree(paths, false, true);
				this.index.attachmentsShownInTree.forEach((file) => {
					if (file.sourcePathRootRelative) this.fileTree.hrefBySourcePath.set(file.sourcePathRootRelative, file.targetPath.path);
				});
				this.fileTree.makeLinksWebStyle = this.exportOptions.slugifyPaths ?? true;
				this.fileTree.showNestingIndicator = true;
				this.fileTree.generateWithItemsClosed = true;
				this.fileTree.showFileExtentionTags = true;
				this.fileTree.hideFileExtentionTags = ["md"];
				this.fileTree.title = this.exportOptions.siteName ?? app.vault.getName();
				this.fileTree.id = "file-explorer";
				const tempContainer = document.createElement("div");
				await this.fileTree.generate(tempContainer);
				const data = tempContainer.innerHTML;
				
				// extract file order and apply to attachments
				this.index.attachmentsShownInTree.forEach((file) => 
				{
					if (!file.sourcePathRootRelative) return;
					const fileTreeItem = this.fileTree?.getItemBySourcePath(file.sourcePathRootRelative);
					file.treeOrder = fileTreeItem?.treeOrder ?? 0;
					console.log("File tree order for " + file.sourcePathRootRelative + ": " + file.treeOrder);
				});

				tempContainer.remove();
				this.fileTreeAsset = new AssetLoader("file-tree.html", data, null, AssetType.HTML, InlinePolicy.Auto, true, Mutability.Temporary);
			}
		}
		catch (error)
		{
			ExportLog.error(error, "Problem creating file tree");
		}

		return this;
	}

	private includeFeaturedHomepageSourceFile(): void
	{
		const options = this.exportOptions.featuredHomepageOptions;
		if (!options.enabled) return;

		const sourcePath = FeaturedHomepage.normalizeHomepageSourcePath(options.homepageSourcePath);
		if (!sourcePath) return;

		const file = app.vault.getFileByPath(sourcePath);
		if (!file)
		{
			ExportLog.warning("Featured Homepage source file not found: " + sourcePath);
			return;
		}

		if (!MarkdownRendererAPI.isConvertable(file.extension))
		{
			ExportLog.warning("Featured Homepage source file is not exportable: " + sourcePath);
			return;
		}

		if (!this.sourceFiles.some((sourceFile) => sourceFile.path == file.path))
		{
			this.sourceFiles.push(file);
		}
	}
	
	/**
	 * Create a new website with the given files and options.
	 * @param files The files to include in the website.
	 * @param destination The folder to export the website to.
	 * @param options The api options to use for the export.
	 * @returns The website object.
	 */
	public async build(files?: TFile[]): Promise<Website | undefined>
	{
		if (files) await this.load(files);

		console.log("Creating website with files:\n" + this.sourceFiles.map(f => f.path).join("\n"));

		await this.buildTemplate();
		
		// this.refreshUpdatedFilesList();
		
		// if body classes have changed write new body classes to existing files
		// if (this.bodyClasses != (this.index.oldWebsiteData?.bodyClasses ?? this.bodyClasses))
		// {
		// 	await this.index.applyToOldWebpages(async (document: Document, oldData: WebpageData) => 
		// 	{
		// 		document.body.className = this.bodyClasses;
		// 		ExportLog.progress(0, "Updating Body Classes", oldData.sourcePath);
		// 	});
		// }

		await MarkdownRendererAPI.beginBatch(this.exportOptions);
		this.validateSettings();

		// only render the updated and new files
		const featuredItems = this.exportOptions.featuredHomepageOptions.enabled
			? await FeaturedHomepage.collect(this)
			: [];

		let webpages = this.index.webpages;
		webpages = webpages.filter((webpage) => 
		{
			return this.index.updatedFiles.includes(webpage) || this.index.newFiles.includes(webpage)
		});

		let featuredHomepage: Webpage | undefined;

		if (this.exportOptions.featuredHomepageOptions.enabled)
		{
			const allWebpages = this.index.allFiles.filter((file) => file instanceof Webpage) as Webpage[];
			featuredHomepage = FeaturedHomepage.findHomepage(allWebpages, this.exportOptions.featuredHomepageOptions, this);
			if (featuredHomepage && !webpages.includes(featuredHomepage)) webpages.push(featuredHomepage);
			if (featuredHomepage)
			{
				webpages = webpages.filter((webpage) => webpage != featuredHomepage);
				webpages.push(featuredHomepage);
			}
		}

		// 实际只构建新增/有改动的页面（附件也不需要构建），按真实页数修正进度总量。
		// 否则增量导出时进度条会长时间停在百分之十几，最后一下跳到结束
		ExportLog.addToProgressCap(webpages.length - this.reservedBuildProgress);
		this.reservedBuildProgress = webpages.length;

		const downloads = AssetHandler.getDownloads(this.destination, this.exportOptions);
		this.index.addFiles(downloads);

		
		let progress = 0;
		for (const webpage of webpages)
		{
			if (ExportLog.isCancelled()) return;

			ExportLog.progress(1, "Building Webpages", webpage.source.path);

			let rendered = await webpage.renderDocument();
			// 打开笔记等步骤偶尔会失败，重试一次，不必让整页缺失
			if (!rendered && !ExportLog.isCancelled()) rendered = await webpage.renderDocument();
			if (!rendered)
			{
				// 页面在加载阶段就登记进了索引。渲染失败时如果不移除，metadata.json 会把它记成"已导出"：
				// 前端以为页面存在、跳转后 404，下次增量导出又因为源文件没改动而永远不再重试
				ExportLog.warning(`Skipped ${webpage.source.path}: rendering failed, it will be retried on the next export.`);
				await this.index.removeFile(webpage);
				continue;
			}
			await Utils.delay(0);
			
			const attachments = await webpage.getAttachments();
			await Utils.delay(0);
			this.index.addFiles(attachments);
			await Utils.delay(0);
			let built = await webpage.build() != undefined;
			await Utils.delay(0);
			if (built && this.exportOptions.featuredHomepageOptions.enabled && featuredHomepage == webpage)
			{
				FeaturedHomepage.inject(
					webpage,
					featuredItems,
					this.exportOptions.featuredHomepageOptions,
					FeaturedHomepage.isExplicitHomepageSource(webpage, this.exportOptions.featuredHomepageOptions)
				);
				built = await webpage.generateOutput();
			}
			if (!built)
			{
				// 只有加锁页面加密失败才会走到这里，绝不能继续往下写盘
				await this.index.withholdWebpage(webpage, "encryption failed, see the export log");
				continue;
			}
			await this.index.addFile(webpage);
			// save the file and then dispose of the webpage
			if (!this.exportOptions.combineAsSingleFile)
				await webpage.download();
			
			if (this.exportOptions.autoDisposeWebpages)
				webpage.dispose();

			progress += 1;

			await Utils.delay(0);
		}

		// 公式样式要等 MathJax 渲染过公式才存在，它引用的字体不在前面的下载清单里，这里补上。
		// 否则 Obsidian 启动后的第一次导出会缺少公式字体
		const collected = new Set(downloads.map((asset) => asset.targetPath.path));
		this.index.addFiles(AssetHandler.getDownloads(this.destination, this.exportOptions).filter((asset) => !collected.has(asset.targetPath.path)));
	
		await RenderCache.prune();

		if (this.exportOptions.rssOptions.enabled)
		{
			try
			{
				// 必须等待：否则更新后的 RSS 赶不上写盘，旧文件（可能含已加锁页面的明文摘要）会原样留下
				await this.index.createRSSFeed();
			}
			catch (error)
			{
				ExportLog.error(error, "Problem creating RSS feed");
			}
		}
		
		try
		{
			await this.index.finalize();
		}
		catch (error)
		{
			ExportLog.error(error, "Problem finalizing index");
		}

		console.log(this);

		// this.refreshUpdatedFilesList();

		this.validateSite();
		return this;
	}

	/** 
	 * Display updated files on the render window
	 * */ 
	private refreshUpdatedFilesList()
	{
		try
		{
			let updatedNames = this.index.updatedFiles.map((file) => file.filename);
			updatedNames.concat(this.index.newFiles.map((file) => file.filename));
			if (updatedNames.length == 0) updatedNames = ["None Updated"];
			ExportLog.setFileList(updatedNames, 
			{
				icons: "file",
				renderAsMarkdown: false,
				title: "Updated & New"
			});
		}
		catch (error)
		{
			ExportLog.warning(error, "Problem updating changed files display list on render window");
		}
	}

	private validateSettings()
	{
		// if iconize plugin is installed, warn if note icons are not enabled
		// @ts-ignore
		if (app.plugins?.enabledPlugins?.has("obsidian-icon-folder"))
		{
			// @ts-ignore
			const fileToIconName = app.plugins?.plugins?.['obsidian-icon-folder']?.data;
			const noteIconsEnabled = fileToIconName?.settings?.iconsInNotesEnabled ?? false;
			if (!noteIconsEnabled)
			{
				ExportLog.warning("For Iconize plugin support, enable \"Toggle icons while editing notes\" in the Iconize plugin settings.");
			}
		}

		// if excalidraw installed and the embed mode is not set to Native SVG, warn
		// @ts-ignore
		if (app.plugins?.enabledPlugins?.has("obsidian-excalidraw-plugin"))
		{
			// @ts-ignore
			const embedMode = app.plugins?.plugins?.['obsidian-excalidraw-plugin']?.settings?.['previewImageType'] ?? "";		
			if (embedMode != "SVG")
			{
				ExportLog.warning("For Excalidraw embed support, set the embed mode to \"Native SVG\" in the Excalidraw plugin settings.");
			}
		}

		// the plugin only supports the banner plugin above version 2.0.5
		// @ts-ignore
		if (app.plugins?.enabledPlugins?.has("obsidian-banners"))
		{
			// @ts-ignore
			const bannerPlugin = app.plugins?.plugins?.['obsidian-banners'];
			let version = bannerPlugin?.manifest?.version ?? "0.0.0";
			version = version?.substring(0, 5);
			if (version < "2.0.5")
			{
				ExportLog.warning("The Banner plugin version 2.0.5 or higher is required for full support. You have version " + version + ".");
			}
		}

		// warn the user if they are trying to create an rss feed without a site url
		if (this.exportOptions.rssOptions.enabled && (this.exportOptions.rssOptions.siteUrl == "" || this.exportOptions.rssOptions.siteUrl == undefined))
		{
			ExportLog.warning("Creating an RSS feed requires a site url to be set in the export settings.");
		}

	}

	/**
	 * Run some checks to make sure certain formatting and element rules are followed everywhere.
	 */
	private validateSite()
	{
		// check for .feature-title elements not inside a .feature-header
		this.index.webpages.forEach(async (webpage: Webpage) => 
		{
			const titles = webpage.pageDocument?.querySelectorAll(".feature-title");
			if (!titles) return;
			titles.forEach(async (title: HTMLElement) => 
			{
				if (!title.closest(".feature-header"))
				{
					ExportLog.warning(title, `Feature title not inside a feature header in ${webpage.source.path}`);
				}
			});
			await Utils.delay(0);
		});
	}

	public getTargetPathForFile(file: TFile, filename?: string): Path
	{
		const targetPath = new Path(file.path);
		if (filename) targetPath.fullName = filename;
		targetPath.setWorkingDirectory((this.destination ?? Path.vaultPath.joinString("Web Export")).path);
		targetPath.slugify(this.exportOptions.slugifyPaths);
		return targetPath;
	}

	public async createAttachmentFromSrc(src: string, sourceFile: TFile): Promise<Attachment | undefined>
	{
		const attachedFile = this.getFilePathFromSrc(src, sourceFile.path);
		if (attachedFile.isDirectory) return;

		const file = app.vault.getFileByPath(attachedFile.pathname);
		let path = file?.path ?? "";
		if (!file) path = AssetHandler.mediaPath.joinString(attachedFile.fullName).path;
		const data: Buffer | undefined = await attachedFile.readAsBuffer();

		if (!data) return;

		const target = new Path(path, this.destination.path)
							.slugify(this.exportOptions.slugifyPaths);

		const attachment = new Attachment(data, target, file, this.exportOptions);
		if (!attachment.sourcePath) attachment.sourcePath = attachedFile.pathname;
		return attachment;
	}

	public getFilePathFromSrc(src: string, exportingFilePath: string): Path
	{
		// @ts-ignore
		let pathString = "";
		if (src.startsWith("app://"))
		{
			let fail = false;
			try
			{
				// @ts-ignore
				pathString = app.vault.resolveFileUrl(src)?.path ?? "";
				if (pathString == "") fail = true;
			}
			catch
			{
				fail = true;
			}

			if(fail)
			{
				pathString = src.replaceAll("app://", "").replaceAll("\\", "/");
				pathString = pathString.replaceAll(pathString.split("/")[0] + "/", "");
				pathString = Path.getRelativePathFromVault(new Path(pathString), true).path;
				ExportLog.log(pathString, "Fallback path parsing:");
			}
		}
		else
		{
			const split = src.split("#");

			const hash = split[1]?.trim();
			const path = split[0];
			pathString = app.metadataCache.getFirstLinkpathDest(path, exportingFilePath)?.path ?? "";
			if (hash) 
			{
				pathString += "#" + hash;
			}
		}

		pathString = pathString ?? "";

		return new Path(pathString);
	}

	public async getCombinedHTML(): Promise<string>
	{
		// get index.html
		let index = this.index.webpages.find((file) => file.filename == "index.html");
		if (!index?.data && this.index.webpages.length > 0)
		{
			ExportLog.warning("No index.html found, using the first webpage");
			index = this.index.webpages[0];
		}

		if (!index?.data)
		{
			ExportLog.error("No index.html found, website creation failed");
			return "";
		}

		let html = new DOMParser().parseFromString(index.data as string, "text/html");

		// insert head references
		html.head.innerHTML += AssetHandler.getHeadReferences(this.exportOptions);

		// define metadata
		let metadataScript = html.head.createEl("data");
		metadataScript.id = "website-metadata";

		const fileInfo = this.index.websiteData.fileInfo;
		const webpages = this.index.websiteData.webpages;
		// @ts-ignore
		delete this.index.websiteData.fileInfo;
		// @ts-ignore
		delete this.index.websiteData.webpages;
		metadataScript.setAttribute("value", btoa(encodeURI(JSON.stringify(this.index.websiteData))));

		// create a data element with the id being the file path for each file
		for (const [path, data] of Object.entries(webpages))
		{
			const dataElement = html.head.createEl("data");
			dataElement.id = btoa(encodeURI(path));
			dataElement.setAttribute("value", btoa(encodeURI(JSON.stringify(data))));
		}

		// do the same for file info skipping already existing elements
		for (const [path, data] of Object.entries(fileInfo))
		{
			if (html.getElementById(btoa(encodeURI(path)))) continue;
			const dataElement = html.head.createEl("data");
			dataElement.id = btoa(encodeURI(path));
			dataElement.setAttribute("value", btoa(encodeURI(JSON.stringify(data))));
		}

		return `<!DOCTYPE html>\n${html.documentElement.outerHTML}`;
	}

	public async saveAsCombinedHTML(): Promise<void>
	{
		const html = await this.getCombinedHTML();
		const path = this.destination.joinString(this.exportOptions.siteName + ".html");
		await path.write(html);
	}
}

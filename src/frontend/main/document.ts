import { DocumentType } from "src/shared/website-data";
import { SitePageData } from "src/shared/site-index";
import { Shared } from "src/shared/shared";
import { BacklinkList } from "./backlinks";
import { Callout } from "./callouts";
import { Canvas } from "./canvas";
import { Header } from "./headers";
import { LinkHandler } from "./links";
import { List } from "./lists";
import { Bounds } from "./utils";
import { Notice } from "./notifications";
import { Tags } from "./tags";
import { Tree } from "./trees";
import { Aliases } from "./aliases";
import { YamlProperties } from "./yaml-properties";
import { Giscus } from "./giscus";
import { CodeBlockManager } from "./code-block-manager";
import { SectionHeights } from "./section-heights";
import { MediaManager } from "./media";
import { upgradeOldFileEmbeds } from "../../shared/file-card";
import { ImageZoom } from "./image-zoom";
import { LongImageCollapse } from "./long-image-collapse";
import { createCreatedUpdatedBar, insertCreatedUpdatedBar, refreshCreatedUpdatedTimes } from "src/shared/page-meta";
import { MachineGalleryFilters } from "./machine-gallery";


export class WebpageDocument {
	public title: string = "";
	public headers: Header[] = [];
	public callouts: Callout[] = [];
	public lists: List[] = [];
	public children: WebpageDocument[] = [];
	public parent: WebpageDocument | null;
	public isPreview: boolean = false;
	public canvas: Canvas;

	public documentType: DocumentType;
	public containerEl: HTMLElement;
	public documentEl: HTMLElement;
	public sizerEl: HTMLElement | undefined;
	public footerEl: HTMLElement;
	public headerEl: HTMLElement;
	public info: SitePageData;

	public sourceHtml: Document;
	private codeBlockManager: CodeBlockManager | undefined;
	private sectionHeights: SectionHeights | undefined;

	// url stuff
	public pathname: string;
	public hash: string;
	public query: string;
	public queryParameters: URLSearchParams;

	public initialized: boolean = false;
	public get isMainDocument(): boolean {
		return this.parent == null && !this.isPreview;
	}

	public get bounds(): Bounds {
		return Bounds.fromElement(this.documentEl);
	}

	private _exists: boolean = false;
	public get exists(): boolean {
		return this._exists;
	}

	public constructor(url: string) {
		if (!window?.location) return;

		url = url.trim();

		if (
			url.startsWith("http") ||
			url.startsWith("www") ||
			url.startsWith("/") ||
			url.startsWith("\\")
		) {
			console.error(
				"Please use a relative path from the root of the wesite to load a webpage"
			);
			return;
		}

		this.pathname = LinkHandler.getPathnameFromURL(url);
		this.hash = LinkHandler.getHashFromURL(url);
		this.query = LinkHandler.getQueryFromURL(url);
		let origin = window?.location?.origin;
		if (origin == "null") origin = "file://";

		// load webpage data
		this.info = ObsidianSite.getWebpageData(this.pathname) as SitePageData;
		if (!this.info && !ObsidianSite.metadata.ignoreMetadata) {
			new Notice("This page does not exist yet.");
			console.warn("This page does not exist yet.", this.pathname);
			return;
		}

		this._exists = true;

		// set type
		this.documentType =
			(this.info?.type as DocumentType) ?? DocumentType.Markdown;

		// set title
		this.title = this.info?.title ?? this.pathname;
	}

	public findHeader(predicate: (header: Header) => boolean): Header | null {
		for (const header of this.headers) {
			let result = header.find(predicate);
			if (result) return result;
		}
		return null;
	}

	public getFlatHeaders(): Header[] {
		return this.headers.flatMap((h) => h.getFlatChildren());
	}

	public scrollToHeader(headerId: string) {
		console.log("Scrolling to header", headerId);
		const header = this.findHeader((h) => h.id == headerId);
		if (!header) return;
		ObsidianSite.tocScrollSpy?.jumpTo(this, headerId);
		header.scrollTo();
	}

	private findElements() {
		if (!this.containerEl) this.containerEl = ObsidianSite.centerContentEl;
		this.sizerEl = (
			this.documentType == DocumentType.Markdown
				? this.containerEl.querySelector(".markdown-preview-sizer")
				: undefined
		) as HTMLElement;
		this.documentEl = this.containerEl.querySelector(
			".obsidian-document"
		) as HTMLElement;
		this.headerEl = this.containerEl.querySelector(
			".header"
		) as HTMLElement;
		this.footerEl = this.containerEl.querySelector(
			".footer"
		) as HTMLElement;
	}

	public async load(
		parent: WebpageDocument | null = null,
		containerEl: HTMLElement = ObsidianSite.centerContentEl,
		isPreview: boolean = false,
		headerOnly: boolean = false,
		beforeReplace: (() => void) | undefined = undefined
	): Promise<WebpageDocument | undefined> {
		this.parent = parent;
		this.isPreview = isPreview;

		if (!this.pathname || !this.exists) return this;
		await ObsidianSite.showLoading(true, containerEl);

		this.containerEl = containerEl;

		const documentReq = await ObsidianSite.fetch(this.pathname);
		if (documentReq?.ok) {
			const documentText = await documentReq.text();
			this.sourceHtml = new DOMParser().parseFromString(
				documentText,
				"text/html"
			);

			const parsedDocumentEl = this.sourceHtml.querySelector(
				".obsidian-document, .password-lock"
			) as HTMLElement | null;

			if (parsedDocumentEl) {
				const adoptedDocumentEl = document.adoptNode(parsedDocumentEl);
				// 标签和别名由前端接管，全页只能有一份；预览里不显示
				if (isPreview) adoptedDocumentEl.querySelectorAll("#tags, #aliases").forEach((el) => el.remove());
				const currentDocumentEl = containerEl.querySelector(
					".obsidian-document, .password-lock"
				) as HTMLElement | null;
				beforeReplace?.();
				if (currentDocumentEl) {
					currentDocumentEl.replaceWith(adoptedDocumentEl);
				} else {
					containerEl.appendChild(adoptedDocumentEl);
				}
			}

			// Skip TOC observer cleanup and unlock script handling for previews
			if (!isPreview) {
				// Clean up previous page's TOC observer if it exists
				if ((window as any).__tocHideObserver) {
					(window as any).__tocHideObserver.disconnect();
					(window as any).__tocHideObserver = null;
				}

				// Clean up previous page's unlock scripts
				const oldScripts = document.querySelectorAll('script[data-unlock-script]');
				oldScripts.forEach(oldScript => oldScript.remove());

				// Check for new page unlock script
				const unlockScripts = this.sourceHtml.querySelectorAll('script[data-unlock-script]');
				if (unlockScripts.length > 0) {
					const fragment = document.createDocumentFragment();
					unlockScripts.forEach(script => {
						const newScript = document.createElement('script');
						newScript.textContent = script.textContent;
						newScript.setAttribute('data-unlock-script', 'true');
						fragment.appendChild(newScript);
					});
					document.body.appendChild(fragment);
				}
			}

			await this.loadChildDocuments();
			await this.postLoadInit();

			if (this.sizerEl && headerOnly && this.hash && this.hash != "") {
				var header = this.headers
					.find((h) => h.findByID(this.hash))
					?.findByID(this.hash);
				if (header) {
					this.sizerEl.innerHTML = header
						.getHeaderWithContentRecursive()
						.map((e) => e.outerHTML)
						.join("");
				}
			}

			this.initialized = false;
		} else {
			new Notice("This document could not be loaded.");
			console.error("Failed to load document", this.pathname);
			return undefined;
		}

		return this;
	}

	public async show() {
		await ObsidianSite.showLoading(false, this.containerEl);
	}

	public async postLoadInit(): Promise<WebpageDocument> {
		this.findElements();
		await this.postProcess();

		// Handle encrypted page TOC visibility (skip for previews to avoid hiding main page's TOC)
		if (!this.isPreview) {
			const isLocked = document.querySelector('#password-lock-container') !== null;
			if (isLocked) {
				const outline = document.querySelector('#outline');
				if (outline) {
					(outline as HTMLElement).style.setProperty('display', 'none', 'important');
					outline.setAttribute('data-toc-hidden', 'true');
				}
				Giscus.initOnEncryptedPage();
			}
		}

		if ((this.isMainDocument || this.isPreview) && this.documentEl) {
			this.processHeaders();
			this.initImages();
			new YamlProperties().parseAndDisplayYamlProperties(this.info, this.documentEl ?? this.containerEl);
			this.renderCreatedUpdatedBar();
			this.scheduleIdle(() => this.processCallouts());
			this.scheduleIdle(() => this.processLists());
		}

		if (this.documentType == DocumentType.Canvas) {
			this.canvas = new Canvas(this);
		}

		if ((this.isMainDocument || this.isPreview) && this.documentEl) {
			LinkHandler.initializeLinks(this.documentEl ?? this.containerEl);
			this.initFootnotes();
			this.scheduleIdle(() => {
				MachineGalleryFilters.initialize(this.containerEl ?? this.documentEl);
				this.initMachineTypeTags();
			});
		}

		return this;
	}


	private renderCreatedUpdatedBar() {
		if (!this.headerEl) return;

		// 新版导出已在页面里生成了时间栏（按导出者时区格式化），这里只按访客时区刷新文字
		const existing = this.headerEl.querySelector('.created-updated-bar') as HTMLElement | null;
		if (existing) {
			refreshCreatedUpdatedTimes(existing);
			return;
		}

		// 检查设置是否启用
		if (!ObsidianSite.metadata?.featureOptions?.document?.showCreatedUpdatedTime) {
			return;
		}

		const { createdTime, modifiedTime } = this.info || {};
		const bar = createCreatedUpdatedBar(document, createdTime, modifiedTime);
		if (bar) insertCreatedUpdatedBar(this.headerEl, bar);
	}

	private scheduleIdle(fn: () => void): void {
		if (window.requestIdleCallback) {
			window.requestIdleCallback(fn);
		} else {
			setTimeout(fn, 50);
		}
	}

	private initFootnotes() {
		// Use dynamic import to load footnotes handler only when needed
		import('./footnotes').then(({ FootnoteHandler }) => {
			const footnoteHandler = FootnoteHandler.getInstance();
			footnoteHandler.initializeFootnotes(this.documentEl ?? this.containerEl);
		});
	}

	private initImages() {
		if (!this.documentEl || !this.documentEl.isConnected) return;

		const images = Array.from(this.documentEl.querySelectorAll<HTMLImageElement>(
			"img:not(.callout-icon):not(.file-list-item-icon):not(.image-zoom-img):not(.image-zoom-thumb)"
		));
		if (images.length === 0) return;

		// 点击放大只是绑定事件，开销很小，直接全部处理
		images.forEach((img) => ImageZoom.getInstance().initSingleImage(img));

		// 长图折叠在初始化时一次性完成：导出时已写入宽高的图片不用等加载就能判断。
		// 以前要等图片接近视口、加载完、再等空闲回调才折叠，滚动时长图会先撑开再突然缩短。
		LongImageCollapse.getInstance().processImages(images);
	}

	public processHeaders() {
		if (!this.documentEl) return;
		this.headers = Header.createHeaderTree(this.documentEl);
	}

	public processCallouts() {
		if (!this.documentEl) return;
		const calloutEls = Array.from(
			this.documentEl.querySelectorAll(".callout")
		);
		this.callouts = [];
		for (const calloutEl of calloutEls) {
			this.callouts.push(new Callout(calloutEl as HTMLElement));
		}
	}

	public processLists() {
		if (!this.documentEl) return;
		const listEls = Array.from(
			this.documentEl.querySelectorAll(
				":is(ul, ol):not(:is(ul, ol) :is(ul, ol))"
			)
		);
		this.lists = [];
		for (const listEl of listEls) {
			this.lists.push(new List(listEl as HTMLElement, undefined));
		}
	}

	public async postProcess() {
		if (!this.documentEl) return;

		// Initialize Giscus
		if (this.isMainDocument && !ObsidianSite.metadata.ignoreMetadata && ObsidianSite.metadata.featureOptions.giscus.enabled) {
			if (window.requestIdleCallback) {
				window.requestIdleCallback(() => new Giscus());
			} else {
				setTimeout(() => new Giscus(), 1000);
			}
		}

		// make completed kanban checkboxes checked
		this.documentEl
			?.querySelectorAll(
				".kanban-plugin__item.is-complete input[type='checkbox']"
			)
			.forEach((el: HTMLInputElement) => (el.checked = true));

		// toggle list and header collapse CSS
		if (!ObsidianSite.metadata.ignoreMetadata) {
			this.documentEl?.classList.toggle(
				"allow-fold-headings",
				ObsidianSite.metadata.featureOptions.document
					.allowFoldingHeadings
			);
			this.documentEl?.classList.toggle(
				"allow-fold-lists",
				ObsidianSite.metadata.featureOptions.document.allowFoldingLists
			);
		}

		// Build layout-affecting code block chrome before the document is shown;
		// media enhancements can still wait for idle time.
		if (this.documentEl) {
			const documentEl = this.documentEl;
			upgradeOldFileEmbeds(documentEl);
			this.codeBlockManager?.dispose();
			this.sectionHeights?.dispose();
			this.sectionHeights = new SectionHeights(documentEl);
			// 悬浮预览只看一小段，不必提前处理整页
			this.codeBlockManager = new CodeBlockManager(documentEl, this.isMainDocument
				? { onAllProcessed: () => this.sectionHeights?.start() }
				: {});
			this.codeBlockManager.init();
			this.scheduleIdle(() => {
				if (!documentEl.isConnected) return;
				new MediaManager(documentEl).init();
			});
		}
	}

	public dispose() {
		this.codeBlockManager?.dispose();
		this.codeBlockManager = undefined;
		this.sectionHeights?.dispose();
		this.sectionHeights = undefined;
		this.children.forEach((child) => child.dispose());
		this.children = [];
	}

	public async loadChildDocuments() {
		if (!this.documentEl) return;
		this.findElements();
		// prevent infinite recursion
		let parentTemp: WebpageDocument | null = this;
		let parentCount = 0;
		while (parentTemp) {
			parentTemp = parentTemp.parent;
			parentCount++;
		}
		if (parentCount > 4) return;

		// load child documents
		const childRefs = Array.from(
			this.documentEl.querySelectorAll(
				"link[itemprop='include-document']"
			)
		);
		const promises: Promise<WebpageDocument | undefined>[] = [];
		for (const ref of childRefs) {
			const url = ref.getAttribute("href");
			if (!url) continue;
			const childPromise = new WebpageDocument(url).load(
				this,
				ref.parentElement as HTMLElement
			);
			promises.push(childPromise);
			console.log("Loading child", url);
			ref.remove();
		}

		const childrenTemp = await Promise.all(promises);
		console.log("Loaded child documents", childrenTemp);
		this.children.push(...childrenTemp.filter((c) => c != undefined) as WebpageDocument[]);
	}

	public async loadChild(
		url: string,
		containerEl: HTMLElement
	): Promise<WebpageDocument | undefined> {
		let child = new WebpageDocument(url);
		let loaded = await child.load(this, containerEl);
		if (loaded) this.children.push(loaded);
		return loaded;
	}

	public async unloadChild(child: WebpageDocument) {
		this.children = this.children.filter((c) => c != child);
		child.dispose();
		child.documentEl?.remove();
	}

	public getMinReadableWidth(): number {
		const fontSize = parseFloat(
			getComputedStyle(this.sizerEl ?? this.documentEl).fontSize
		);
		return fontSize * 30;
	}

	/**
 * 初始化机器类型标签图标
 * 根据 machine-type-tag 的 title 属性显示对应的 SVG 图标
 */
	private initMachineTypeTags() {
		const scope = this.containerEl ?? this.documentEl;
		if (!scope) return;

		const tags = Array.from(scope.querySelectorAll<HTMLElement>('.machine-type-tag'));

		for (const tag of tags) {
			const title = tag.getAttribute('title')?.toLowerCase() || '';

			// 清空原有内容
			tag.replaceChildren();

			// 根据 title 显示对应的图标
			if (title === 'windows') {
				this.createSVGIcon(tag, 'windows');
			} else if (title === 'linux') {
				this.createSVGIcon(tag, 'linux');
			} else if (title === 'both') {
				this.createSVGIcon(tag, 'both');
			}
		}
	}

	/**
	 * 创建 SVG 图标
	 */
	private createSVGIcon(container: HTMLElement, type: 'windows' | 'linux' | 'both') {
		// 创建图标并设置基础属性
		const img = document.createElement('img');
		img.classList.add('machine-type-icon__image', `machine-type-icon__image--${type}`);
		const filename = type === 'both' ? 'both.svg' : `${type}.svg`;
		img.src = `${Shared.libFolderName}/${Shared.mediaFolderName}/${filename}`;
		switch (type) {
			case 'both':
				img.alt = 'Windows 和 Linux';
				break;
			case 'windows':
				img.alt = 'Windows';
				break;
			default:
				img.alt = 'Linux';
		}
		img.decoding = 'async';
		img.loading = 'lazy';

		if (!this.moveMachineTypeIconToTitle(container, img)) {
			container.appendChild(img);
		}
	}

	// 将系统图标移动到标题前方
	private moveMachineTypeIconToTitle(container: HTMLElement, icon: HTMLImageElement): boolean {
		const card = container.closest<HTMLElement>('.machine-card');
		if (!card) {
			return false;
		}
		const titleLink = card.querySelector<HTMLAnchorElement>('.machine-title');
		if (!titleLink) {
			return false;
		}

		const iconWrapper = this.ensureMachineTitleIconWrapper(titleLink);
		iconWrapper.replaceChildren(icon);
		this.ensureMachineTitleTextWrapper(titleLink);
		container.remove();
		return true;
	}

	// 确保标题存在用于放置图标的容器
	private ensureMachineTitleIconWrapper(titleLink: HTMLAnchorElement): HTMLSpanElement {
		let wrapper = titleLink.querySelector<HTMLSpanElement>('.machine-title__icon');
		if (!wrapper) {
			wrapper = document.createElement('span');
			wrapper.className = 'machine-title__icon';
			titleLink.insertBefore(wrapper, titleLink.firstChild);
		}
		return wrapper;
	}

	// 确保标题文本被包裹，方便实现省略号效果
	private ensureMachineTitleTextWrapper(titleLink: HTMLAnchorElement): void {
		let textWrapper = titleLink.querySelector<HTMLSpanElement>('.machine-title__text');
		const iconWrapper = titleLink.querySelector<HTMLSpanElement>('.machine-title__icon');
		if (!textWrapper) {
			textWrapper = document.createElement('span');
			textWrapper.className = 'machine-title__text';
			titleLink.appendChild(textWrapper);
		}

		const nodesToWrap = Array.from(titleLink.childNodes).filter((node) => {
			if (node === textWrapper || node === iconWrapper) {
				return false;
			}
			if (node instanceof HTMLElement && node.classList.contains('machine-title__icon')) {
				return false;
			}
			return true;
		});

		if (nodesToWrap.length > 0) {
			for (const node of nodesToWrap) {
				textWrapper.appendChild(node);
			}
		}

		titleLink.classList.add('machine-title--with-icon');
	}
}


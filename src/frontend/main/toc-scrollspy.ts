import { findScrollParent, getSection } from "./scroll-utils";
import { Tree, TreeItem } from "./trees";

export class TocScrollSpy {
    /** 滚动时更新目录的最短间隔（毫秒）。快速滚动时每帧都会经过标题，逐个高亮既看不清又拖慢滚动 */
    private static readonly SYNC_INTERVAL = 100;

    private headings: { id: string; element: HTMLElement; section: HTMLElement }[] = [];
    private scrollRoot: HTMLElement | null = null;
    private indicatorEl: HTMLElement | null = null;
    private currentPathname = "";
    private pendingScrollFrame: number | null = null;
    private pendingUpdateFrame: number | null = null;
    private syncTimer: number | undefined;
    private lastSync = 0;
    /** 目录的展开状态对应哪一项，没变就不用重新展开、收起 */
    private expandedFor: TreeItem | null = null;
    private updateToken = 0;
    private static stylesInjected = false;

    constructor() {
        this.injectStyles();

        // 滚动事件不冒泡，用捕获监听；页面切换后正文元素会换掉，监听加在 document 上就不用重新绑定
        document.addEventListener("scroll", (event) => {
            const heading = this.headings[0]?.element;
            if (heading && (event.target as Node).contains(heading)) this.scheduleSync();
        }, { capture: true, passive: true });
        window.addEventListener("resize", () => this.scheduleSync());
    }

    public updateHeadings(): void {
        const site = (window as any).ObsidianSite;
        const doc = site?.document;
        const token = ++this.updateToken;

        if (this.pendingUpdateFrame) {
            cancelAnimationFrame(this.pendingUpdateFrame);
            this.pendingUpdateFrame = null;
        }

        window.clearTimeout(this.syncTimer);
        this.syncTimer = undefined;
        this.expandedFor = null;
        this.headings = [];

        if (!doc) return;

        this.currentPathname = doc.pathname || "";

        // Pre-collapse tree items immediately to avoid expand-then-collapse flash
        this.preCollapseItems();

        // Wait for the replaced outline/document DOM to reach the next layout frame without
        // paying a fixed 300ms tax on every navigation.
        this.pendingUpdateFrame = requestAnimationFrame(() => {
            this.pendingUpdateFrame = requestAnimationFrame(() => {
                this.pendingUpdateFrame = null;
                if (token !== this.updateToken) return;

                this.initHeadings(doc);
                this.createIndicator();
                this.syncActiveHeading();
                this.updateOverflowGradients();
            });
        });
    }

    private initHeadings(doc: any): void {
        // 移动折叠图标到 inner 容器内
        document.querySelectorAll("#outline .tree-item-self").forEach((self) => {
            const icon = self.querySelector(":scope > .collapse-icon");
            const inner = self.querySelector(".tree-item-inner");
            if (icon && inner) inner.prepend(icon);
        });

        this.headings = doc
            .getFlatHeaders()
            .filter((h: any) => h.id && h.headerElement)
            .map((h: any) => ({ id: h.id, element: h.headerElement, section: getSection(h.headerElement) }));
        this.scrollRoot = this.headings[0] ? findScrollParent(this.headings[0].element) : null;
    }

    private scheduleSync(): void {
        if (this.syncTimer !== undefined || this.headings.length === 0) return;
        const wait = Math.max(0, this.lastSync + TocScrollSpy.SYNC_INTERVAL - performance.now());
        this.syncTimer = window.setTimeout(() => {
            this.syncTimer = undefined;
            this.syncActiveHeading();
        }, wait);
    }

    private syncActiveHeading(): void {
        this.lastSync = performance.now();

        const activeId = this.findActiveHeading();
        if (!activeId) {
            this.hideIndicator();
            return;
        }

        this.activateTocItem(activeId);
    }

    /** 当前所在的标题：视口上部 20% 里的第一个标题；那里没有标题时，取最后一个已经滚过去的 */
    private findActiveHeading(): string | null {
        const top = this.scrollRoot?.getBoundingClientRect().top ?? 0;
        const activeBottom = window.innerHeight * 0.2;
        let lastPassedId: string | null = null;

        // 标题按文档顺序排列
        for (const { id, element, section } of this.headings) {
            // 先看所在段落，段落进入上部区域了才读标题本身：读取屏幕外标题的位置会强制它排版
            const sectionRect = section.getBoundingClientRect();
            if (sectionRect.top >= activeBottom) break;
            if (sectionRect.bottom > top) {
                const rect = element.getBoundingClientRect();
                if (rect.height === 0) continue; // 折叠起来的标题
                if (rect.top >= activeBottom) break;
                if (rect.bottom > top) return id;
            }
            lastPassedId = id;
        }

        return lastPassedId;
    }

    private activateTocItem(activeId: string): void {
        const site = (window as any).ObsidianSite;
        const outlineTree = site?.outlineTree as Tree;
        if (!outlineTree?.rootEl) return;

        // 查找对应的 TOC 项
        const item = this.findTocItem(outlineTree, activeId);
        if (!item) return;

        const isNew = item !== outlineTree.activeItem;
        if (isNew) item.setActive();

        if (this.expandedFor !== item) {
            this.syncExpansion(outlineTree, item);
            this.expandedFor = item;
        }
        this.updateIndicator(outlineTree.rootEl, item);

        if (isNew) this.scrollTocIntoView(outlineTree.rootEl, item);
    }

    private findTocItem(tree: Tree, id: string): TreeItem | null {
        const variants = [
            `#${id}`,
            `${this.currentPathname}#${id}`,
            `#${encodeURIComponent(id)}`,
            `#${decodeURIComponent(id)}`,
        ];
        for (const v of variants) {
            const item = tree.findByPath(v);
            if (item) return item;
        }
        return null;
    }

    private preCollapseItems(): void {
        const site = (window as any).ObsidianSite;
        const outlineTree = site?.outlineTree as Tree;
        if (!outlineTree) return;

        const autoCollapseDepth = site?.metadata?.featureOptions?.outline?.autoCollapseDepth ?? 1;
        if (autoCollapseDepth >= 100) return;

        outlineTree.overrideAnimationLength(0);
        outlineTree.forAllChildren((item) => {
            if (item.collapsable && item.depth >= autoCollapseDepth) {
                item.collapsed = true;
            }
        });
        outlineTree.restoreAnimationLength();
    }

    private syncExpansion(tree: Tree, activeItem: TreeItem): void {
        const site = (window as any).ObsidianSite;
        const autoCollapseDepth = site?.metadata?.featureOptions?.outline?.autoCollapseDepth ?? 1;
        if (autoCollapseDepth >= 100) return;

        // 收集激活路径上的所有祖先
        const ancestors = new Set<TreeItem>();
        let curr: TreeItem | undefined = activeItem;
        while (curr) {
            ancestors.add(curr);
            curr = curr.parent;
        }

        tree.overrideAnimationLength(0);
        tree.forAllChildren((item) => {
            if (ancestors.has(item)) {
                if (item.collapsable) item.collapsed = false;
            } else if (item.collapsable && item.depth >= autoCollapseDepth) {
                item.collapsed = true;
            }
        });
        tree.restoreAnimationLength();
    }

    private createIndicator(): void {
        const outline = document.querySelector("#outline");
        if (!outline) return;

        outline.querySelector(".outline-indicator")?.remove();
        this.indicatorEl = document.createElement("div");
        this.indicatorEl.className = "outline-indicator";
        outline.appendChild(this.indicatorEl);
    }

    private updateIndicator(container: HTMLElement, item: TreeItem): void {
        if (!this.indicatorEl) return;

        const containerRect = container.getBoundingClientRect();
        const selfRect = item.selfEl.getBoundingClientRect();

        this.indicatorEl.style.display = "block";
        this.indicatorEl.style.top = `${selfRect.top - containerRect.top + container.scrollTop}px`;
        this.indicatorEl.style.height = `${selfRect.height}px`;
    }

    private hideIndicator(): void {
        if (this.indicatorEl) this.indicatorEl.style.display = "none";
    }

    private scrollTocIntoView(container: HTMLElement, item: TreeItem): void {
        if (this.pendingScrollFrame) cancelAnimationFrame(this.pendingScrollFrame);

        this.pendingScrollFrame = requestAnimationFrame(() => {
            const containerRect = container.getBoundingClientRect();
            const itemRect = item.itemEl.getBoundingClientRect();

            // 只有当项目在舒适区外时才滚动
            const margin = containerRect.height * 0.2;
            const isOutside =
                itemRect.top < containerRect.top + margin ||
                itemRect.bottom > containerRect.bottom - margin;

            if (isOutside) {
                const targetTop =
                    itemRect.top - containerRect.top + container.scrollTop - containerRect.height * 0.3;
                container.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
            }
            this.pendingScrollFrame = null;
        });
    }

    private updateOverflowGradients(): void {
        const outline = document.querySelector("#outline") as HTMLElement;
        if (outline) {
            const isOverflowing = outline.scrollHeight > outline.clientHeight + 10;
            outline.classList.toggle("gradient-active", isOverflowing);
        }

        const backlinkContent = document.querySelector("#backlinks .backlinks-content") as HTMLElement;
        if (backlinkContent) {
            const isOverflowing = backlinkContent.scrollHeight > backlinkContent.clientHeight + 10;
            backlinkContent.classList.toggle("gradient-active", isOverflowing);
        }
    }

    private injectStyles(): void {
        if (TocScrollSpy.stylesInjected) return;
        TocScrollSpy.stylesInjected = true;

        const style = document.createElement("style");
        style.id = "toc-scrollspy-styles";
        style.textContent = `
            /* ====== Outline (TOC) — Chirpy style ====== */
            #outline {
                position: relative;
                display: flex;
                flex-direction: column;
                overflow-y: auto;
                min-height: 1.4rem;
                border-bottom: none !important;
            }
            #outline.is-collapsed {
                flex: 0 0 auto;
                overflow-y: visible;
            }

            /* Remove divider between outline and graph */
            #outline, #backlinks {
                border-bottom: none !important;
            }

            /* Continuous left border on top-level tree items */
            #outline > .tree-item {
                border-left: 1px solid var(--background-modifier-border);
                margin: 0;
            }

            /* Flatten nested tree — remove all child indentation from DOM nesting */
            #outline .tree-item-children {
                border-left: none !important;
                margin-left: 0 !important;
                padding-left: 0 !important;
            }
            #outline .tree-item-children::before,
            #outline .tree-item-children::after,
            #outline .tree-item::before,
            #outline .tree-item::after {
                display: none !important;
                border: none !important;
            }

            /* Hide collapse icons and tree icons */
            #outline .collapse-icon { display: none !important; }
            #outline .tree-collapse-all { display: none !important; }
            #outline .tree-icon { display: none !important; }

            /* Active indicator bar — slides to highlight active item */
            .outline-indicator {
                position: absolute;
                left: 0;
                width: 2px;
                background-color: var(--interactive-accent);
                border-radius: 2px;
                transition: top 0.15s ease-out, height 0.15s ease-out, opacity 0.15s ease-out;
                z-index: 1;
                pointer-events: none;
            }

            /* TOC items — no per-item border, uses container border */
            #outline .tree-item-self {
                position: relative;
                display: flex !important;
                align-items: center;
                background-color: transparent !important;
                color: var(--text-muted);
                transition: 0.2s ease color;
                padding: 0.15rem 0 0.15rem 0.75rem !important;
                border: none !important;
            }

            #outline .tree-item-inner {
                display: block !important;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                flex: 1;
                line-height: 1.6;
                padding: 0;
                font-size: 0.9rem;
                font-weight: 400;
                text-decoration: none;
            }

            /* Depth-based indentation */
            #outline .tree-item[data-depth="1"] > .tree-item-self { padding-left: 0.75rem !important; }
            #outline .tree-item[data-depth="2"] > .tree-item-self { padding-left: 1.5rem !important; }
            #outline .tree-item[data-depth="3"] > .tree-item-self { padding-left: 2.25rem !important; }
            #outline .tree-item[data-depth="4"] > .tree-item-self { padding-left: 3rem !important; }
            #outline .tree-item[data-depth="5"] > .tree-item-self { padding-left: 3.75rem !important; }
            #outline .tree-item[data-depth="6"] > .tree-item-self { padding-left: 4.5rem !important; }

            /* Hovered item */
            #outline .tree-item-self:hover {
                color: var(--text-normal);
            }

            /* Active (in-view) item — Chirpy blue highlight */
            #outline .tree-item-self.is-active {
                color: var(--interactive-accent) !important;
                background: none !important;
            }
            #outline .tree-item-self.is-active .tree-item-inner {
                font-weight: 600;
            }

            /* Light mode: darker non-active text + vivid blue for active */
            body.theme-light #outline .tree-item-self {
                color: #666 !important;
            }
            body.theme-light #outline .tree-item-self:hover {
                color: #333 !important;
            }
            body.theme-light #outline .tree-item-self.is-active {
                color: #0969da !important;
            }
            body.theme-light .outline-indicator {
                background-color: #0969da;
            }

            /* ---- Feature header — Chirpy style ---- */
            #outline .feature-header {
                background-color: transparent;
                border: none !important;
                text-align: left;
                cursor: pointer;
                padding: 0;
                display: flex;
                align-items: center;
                margin-bottom: 0.5rem;
            }

            #outline .feature-header .feature-title {
                font-size: 1rem !important;
                font-weight: 700 !important;
                margin: 0 !important;
                margin-right: 0 !important;
                display: inline-block;
                color: var(--dark, var(--text-normal)) !important;
                flex-grow: 0 !important;
                flex-shrink: 0;
            }

            /* Fold chevron icon */
            #outline .feature-header .fold {
                margin-left: 0.3rem;
                transition: transform 0.3s ease;
                opacity: 0.8;
                width: 18px;
                height: 18px;
                flex-shrink: 0;
            }

            #outline.is-collapsed .feature-header .fold {
                transform: rotateZ(-90deg);
            }

            /* Collapse content */
            #outline.is-collapsed > :not(.feature-header) {
                display: none !important;
            }

            /* ====== Overflow gradient ====== */
            #outline.tree-container.gradient-active,
            #backlinks .backlinks-content.gradient-active {
                mask-image: linear-gradient(to bottom, black calc(100% - 50px), transparent 100%);
                -webkit-mask-image: linear-gradient(to bottom, black calc(100% - 50px), transparent 100%);
            }

            /* ====== Backlinks — Quartz exact match ====== */
            #backlinks {
                margin-top: 1rem;
            }

            #backlinks .feature-header {
                padding: 0;
                margin: 0;
                border-bottom: none !important;
            }

            #backlinks .feature-header .feature-title {
                font-size: 1rem !important;
                font-weight: 700 !important;
                margin: 0 !important;
                color: var(--dark, var(--text-normal)) !important;
            }

            #backlinks .backlinks-content {
                list-style: none;
                padding: 0;
                margin: 0.5rem 0;
            }

            /* Hide backlink icons — Quartz uses plain text links */
            #backlinks .backlink-icon {
                display: none !important;
            }

            /* Backlink links — Quartz internal link style */
            #backlinks a.backlink {
                display: block !important;
                padding: 0 !important;
                gap: 0 !important;
                background-color: transparent !important;
                color: var(--text-accent) !important;
                text-decoration: none !important;
                line-height: 1.8;
                border-radius: 0 !important;
                font-size: 0.95rem;
                font-weight: 500;
            }

            #backlinks a.backlink:hover {
                background-color: transparent !important;
                text-decoration: none !important;
                opacity: 0.7;
            }

            #backlinks .backlink-title {
                display: inline;
                font-weight: 600;
                margin-left: 1em;
            }

            #backlinks .backlinks-empty-message {
                color: var(--text-muted);
                font-size: 0.9rem;
                font-style: normal;
                text-align: left;
                padding: 0;
                opacity: 0.5;
            }
        `;
        document.head.appendChild(style);
    }
}

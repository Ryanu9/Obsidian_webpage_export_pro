import { findScrollParent, getSection } from "./scroll-utils";
import { Tree, TreeItem } from "./trees";

function decodeHash(hash: string): string {
    try {
        return decodeURIComponent(hash.replace(/^#/, ""));
    } catch {
        return ""; // 不是有效的百分号编码
    }
}

export class TocScrollSpy {
    /** 滚动时更新目录的最短间隔（毫秒）。快速滚动时每帧都会经过标题，逐个高亮既看不清又拖慢滚动 */
    private static readonly SYNC_INTERVAL = 100;

    private headings: { id: string; element: HTMLElement; section: HTMLElement }[] = [];
    private scrollRoot: HTMLElement | null = null;
    private currentPathname = "";
    private pendingScrollFrame: number | null = null;
    private pendingUpdateFrame: number | null = null;
    private syncTimer: number | undefined;
    private lastSync = 0;
    /** 目录的展开状态对应哪一项，没变就不用重新展开、收起 */
    private expandedFor: TreeItem | null = null;
    private updateToken = 0;
    /** 正在跳往（或刚跳到）的标题。滚动动画会经过很多标题，跳转期间目录只认目标，直到读者自己滚动 */
    private jumpTarget: { doc: unknown; id: string; arrived?: boolean } | null = null;

    constructor() {
        // 带锚点打开页面时由浏览器自己滚动过去，这里只记下目标，等目录准备好再选中（见 updateHeadings）
        const hash = decodeHash(window.location.hash);
        if (hash) this.jumpTarget = { doc: null, id: hash };

        // 页面切换后目录和正文元素都会换掉，监听加在 document 上就不用重新绑定。滚动事件不冒泡，用捕获监听
        document.addEventListener("scroll", (event) => {
            const target = event.target as Node;
            const heading = this.headings[0]?.element;
            if (target === this.listEl) this.updateOverflowFade();
            else if (heading && target.contains(heading)) this.scheduleSync();
        }, { capture: true, passive: true });
        window.addEventListener("resize", () => this.scheduleSync());

        const releaseJump = (event: Event) => {
            if (!(event.target as Element).closest?.(".sidebar")) this.jumpTarget = null;
        };
        for (const type of ["wheel", "touchmove", "pointerdown"]) {
            document.addEventListener(type, releaseJump, { capture: true, passive: true });
        }
        document.addEventListener("keydown", (event) => {
            if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) this.jumpTarget = null;
        }, { capture: true });

        // 目录标题栏自己的点击处理会先收起或展开目录，冒泡到这里时再更新渐隐
        document.addEventListener("click", (event) => {
            if ((event.target as Element).closest?.("#outline .feature-header")) this.updateOverflowFade();
        });

        // 一行放不下的标题，悬浮时用系统提示显示全文
        document.addEventListener("pointerover", (event) => {
            const itemEl = (event.target as Element).closest?.<HTMLElement>("#outline .tree-item-self");
            const innerEl = itemEl?.querySelector<HTMLElement>(".tree-item-inner");
            if (!itemEl || !innerEl) return;
            if (innerEl.scrollWidth > innerEl.clientWidth) itemEl.title = innerEl.textContent?.trim() ?? "";
            else itemEl.removeAttribute("title");
        }, { passive: true });
    }

    /** 目录里滚动的部分，不含标题栏 */
    private get listEl(): HTMLElement | null {
        return document.querySelector<HTMLElement>("#outline > .tree-items");
    }

    /** 即将滚动到某个标题：目录立即选中它，不跟着滚动动画一路扫过去 */
    public jumpTo(doc: unknown, id: string): void {
        this.jumpTarget = { doc, id };
        if (this.headings.some((h) => h.id === id)) this.syncActiveHeading();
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
        if (this.jumpTarget?.doc === null) this.jumpTarget.doc = doc;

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
                this.syncActiveHeading();
                this.updateOverflowFade();
                this.updateBacklinksFade();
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

        const jumpId = this.getJumpId();
        const activeId = jumpId ?? this.findActiveHeading();
        if (activeId) this.activateTocItem(activeId, jumpId !== null);
    }

    private getJumpId(): string | null {
        const jump = this.jumpTarget;
        if (!jump || jump.doc !== (window as any).ObsidianSite?.document) return null;
        const heading = this.headings.find((h) => h.id === jump.id);
        if (!heading) return null;

        // 到过目标、目标又离开了视口，说明页面被别的方式滚走了（如返回顶部），恢复按位置判断
        const rect = heading.section.getBoundingClientRect();
        const isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
        if (jump.arrived && !isVisible) {
            this.jumpTarget = null;
            return null;
        }
        jump.arrived = isVisible;
        return jump.id;
    }

    /**
     * 当前所在的标题：最后一个越过判定线的标题；都没越过（页面顶部）时取第一个。
     * 判定线平时在视口上部，接近页面末尾时逐渐移到底部，否则末尾几个小节滚不到顶部，永远轮不到高亮。
     */
    private findActiveHeading(): string | null {
        const root = this.scrollRoot ?? document.documentElement;
        const top = this.scrollRoot?.getBoundingClientRect().top ?? 0;
        const height = root.clientHeight;
        const maxScroll = root.scrollHeight - height;
        const endZone = Math.min(height * 0.85, maxScroll);
        const endProgress = endZone > 0 ? Math.max(0, 1 - (maxScroll - root.scrollTop) / endZone) : 0;
        const line = top + height * (0.15 + 0.85 * endProgress);
        let activeId: string | null = null;

        // 标题按文档顺序排列
        for (const { id, element, section } of this.headings) {
            // 先看所在段落，段落在视口里才读标题本身：读取屏幕外标题的位置会强制它排版
            const sectionRect = section.getBoundingClientRect();
            if (sectionRect.height === 0) continue; // 折叠起来的标题
            if (sectionRect.top > line) break;
            if (sectionRect.bottom > top) {
                const rect = element.getBoundingClientRect();
                if (rect.height === 0) continue;
                if (rect.top > line) break;
            }
            activeId = id;
        }

        return activeId ?? this.headings[0]?.id ?? null;
    }

    private activateTocItem(activeId: string, isJump: boolean): void {
        const site = (window as any).ObsidianSite;
        const outlineTree = site?.outlineTree as Tree;
        const listEl = this.listEl;
        if (!outlineTree || !listEl) return;

        // 查找对应的 TOC 项
        const item = this.findTocItem(outlineTree, activeId);
        if (!item) return;

        const isNew = item !== outlineTree.activeItem;
        if (isNew) item.setActive();

        if (this.expandedFor === item) return;

        const before = item.selfEl.getBoundingClientRect();
        this.syncExpansion(outlineTree, item);
        this.expandedFor = item;

        if (isJump && before.height > 0) {
            // 其它分支收起后，刚点的这一项会移走；滚动目录让它留在鼠标下面
            listEl.scrollTop += item.selfEl.getBoundingClientRect().top - before.top;
        }
        this.updateOverflowFade();
        this.scrollTocIntoView(listEl, item, isJump ? 0.1 : 0.2);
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

    private scrollTocIntoView(container: HTMLElement, item: TreeItem, marginRatio: number): void {
        if (this.pendingScrollFrame) cancelAnimationFrame(this.pendingScrollFrame);

        this.pendingScrollFrame = requestAnimationFrame(() => {
            const containerRect = container.getBoundingClientRect();
            const itemRect = item.itemEl.getBoundingClientRect();

            // 只有当项目在舒适区外时才滚动
            const margin = containerRect.height * marginRatio;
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

    /** 目录上下还有没显示出来的内容时，边缘渐隐 */
    private updateOverflowFade(): void {
        const listEl = this.listEl;
        if (!listEl) return;
        const { scrollTop, scrollHeight, clientHeight } = listEl;
        listEl.classList.toggle("can-scroll-up", scrollTop > 2);
        listEl.classList.toggle("can-scroll-down", scrollHeight - clientHeight - scrollTop > 2);
    }

    private updateBacklinksFade(): void {
        const backlinkContent = document.querySelector("#backlinks .backlinks-content") as HTMLElement;
        if (backlinkContent) {
            const isOverflowing = backlinkContent.scrollHeight > backlinkContent.clientHeight + 10;
            backlinkContent.classList.toggle("gradient-active", isOverflowing);
        }
    }
}

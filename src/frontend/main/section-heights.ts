import { findScrollParent, IdleWork } from "./scroll-utils";

/**
 * 屏幕外的段落设了 content-visibility: auto，没显示过的一律按 100px 高占位，和实际高度差得远：
 * 快速滚动时页面总高度一直在变，滚动条乱跳，内容也跟着错位。
 * 这里在页面空闲时把段落分批排版一次，浏览器会记住实际高度（contain-intrinsic-size: auto），之后就按实际高度占位。
 */
export class SectionHeights {
    /** 每批排版的目标耗时（毫秒），给一帧里的其它工作留出余量 */
    private static readonly BATCH_TIME = 8;

    private sections: HTMLElement[] = [];
    private scrollRoot: HTMLElement | null = null;
    private batchSize = 8;
    private work: IdleWork | null = null;
    private rendering: HTMLElement[] = [];

    constructor(private readonly containerEl: HTMLElement) {}

    public start() {
        if (this.work || !CSS.supports('content-visibility', 'auto')) return;

        const sections = Array.from(this.containerEl.querySelectorAll<HTMLElement>('.markdown-preview-sizer > *'))
            .filter(el => window.getComputedStyle(el).contentVisibility === 'auto');
        if (sections.length === 0) return;

        // 从当前位置往下、再从当前位置往上：读者通常往下看
        this.scrollRoot = findScrollParent(sections[0]);
        const current = Math.max(0, sections.findIndex(el => el.getBoundingClientRect().bottom > 0));
        this.sections = [...sections.slice(current), ...sections.slice(0, current).reverse()];
        this.work = new IdleWork(() => this.renderBatch());
    }

    public dispose() {
        this.work?.stop();
        this.work = null;
        this.sections = [];
        this.release();
    }

    private async renderBatch(): Promise<boolean> {
        const batch = this.sections.splice(0, this.batchSize);
        const start = performance.now();

        const anchor = this.findAnchor();
        const anchorTop = anchor?.getBoundingClientRect().top ?? 0;

        this.rendering = batch;
        batch.forEach(el => {
            el.style.setProperty('content-visibility', 'visible');
            // content-visibility: auto 自带这些隔离，要保持一致：没有隔离时，标题等的外边距会和相邻段落合并，记住的高度就偏小
            el.style.setProperty('contain', 'layout style paint');
        });

        // 读取位置会立即完成这一批的排版，借此量出耗时
        const shift = (anchor ?? this.containerEl).getBoundingClientRect().top - anchorTop;
        // 视口上方的段落变高时，浏览器会自动保持阅读位置；不支持的（旧版 Safari）手动补上
        if (anchor && this.scrollRoot && Math.abs(shift) > 0.5 && !CSS.supports('overflow-anchor', 'auto')) {
            this.scrollRoot.scrollTop += shift;
        }

        const elapsed = performance.now() - start;
        if (elapsed > SectionHeights.BATCH_TIME * 1.5) this.batchSize = Math.max(2, Math.floor(this.batchSize / 2));
        else if (elapsed < SectionHeights.BATCH_TIME / 2) this.batchSize = Math.min(64, this.batchSize * 2);

        // 高度在这一帧绘制时才会被记住，等这一帧过去再恢复
        await nextFrame();
        await nextFrame();
        this.release();
        return this.sections.length > 0;
    }

    private release() {
        this.rendering.forEach(el => {
            el.style.removeProperty('content-visibility');
            el.style.removeProperty('contain');
        });
        this.rendering = [];
    }

    /** 视口顶部的段落，用来检查阅读位置有没有被推走 */
    private findAnchor(): HTMLElement | null {
        if (!this.scrollRoot || this.scrollRoot.scrollTop === 0) return null;
        const rect = this.scrollRoot.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + 100);
        return hit?.closest<HTMLElement>('.markdown-preview-sizer > *') ?? null;
    }
}

function nextFrame(): Promise<void> {
    return new Promise(resolve => {
        // 页面在后台标签里时 requestAnimationFrame 会暂停，切回来自动继续
        requestAnimationFrame(() => resolve());
    });
}

/**
 * 元素在哪个祖先里上下滚动；没有则返回 null（整个窗口滚动）。
 * 只看 overflow 不够：.obsidian-document 设了 overflow: auto，但它和内容一样高，真正滚动的是更外层的容器。
 * 内容还没撑开、谁都没有溢出时，取最外层的那个。
 */
export function findScrollParent(element: HTMLElement): HTMLElement | null {
    let outermost: HTMLElement | null = null;
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        if (!/auto|scroll/.test(window.getComputedStyle(parent).overflowY)) continue;
        if (parent.scrollHeight > parent.clientHeight + 1) return parent;
        outermost = parent;
    }
    return outermost;
}

/**
 * 所在的正文段落（.markdown-preview-sizer 的直接子元素）。
 * 屏幕外的段落设了 content-visibility: auto，里面的元素没有排版：IntersectionObserver 不会报告它们，
 * 读取它们的位置又会强制排版。判断远近时一律用段落本身。
 */
export function getSection(element: HTMLElement): HTMLElement {
    return element.closest<HTMLElement>('.markdown-preview-sizer > *') ?? element;
}

/**
 * 趁页面空闲分批做一件事，滚动时让路，免得掉帧。
 * step 每次做一小批，返回 false 表示全部做完。
 */
export class IdleWork {
    private static readonly SCROLL_PAUSE = 150;

    private lastScroll = -Infinity;
    private idleHandle: number | undefined;
    private timer: number | undefined;
    private stopped = false;
    private readonly onScroll = () => { this.lastScroll = performance.now(); };

    constructor(private readonly step: () => boolean | Promise<boolean>) {
        // 滚动事件不冒泡，用捕获才能听到任意容器的滚动
        document.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
        this.schedule();
    }

    public stop() {
        if (this.stopped) return;
        this.stopped = true;
        document.removeEventListener('scroll', this.onScroll, { capture: true });
        if (this.idleHandle !== undefined) window.cancelIdleCallback(this.idleHandle);
        window.clearTimeout(this.timer);
    }

    private schedule() {
        if (this.stopped) return;
        if (typeof window.requestIdleCallback === 'function') {
            this.idleHandle = window.requestIdleCallback(() => void this.run());
        } else {
            this.timer = window.setTimeout(() => void this.run(), 30);
        }
    }

    private async run() {
        if (this.stopped) return;

        const sinceScroll = performance.now() - this.lastScroll;
        if (sinceScroll < IdleWork.SCROLL_PAUSE) {
            this.timer = window.setTimeout(() => this.schedule(), IdleWork.SCROLL_PAUSE - sinceScroll);
            return;
        }

        let hasMore = false;
        try {
            hasMore = await this.step();
        } catch (e) {
            console.error('Background page preparation failed', e);
        }
        if (hasMore) this.schedule();
        else this.stop();
    }
}

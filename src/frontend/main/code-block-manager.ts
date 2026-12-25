import { ensureContrast } from "./color-utils";
import { findScrollParent, getSection, IdleWork } from "./scroll-utils";
import { CODE_BLOCK_STYLE_ID, codeBlockStyles } from "src/shared/code-block-styles";

interface CodeBlockManagerOptions {
    /** 内容在哪个元素里滚动，不填则自动查找 */
    scrollRoot?: HTMLElement;
    /** 填了就在页面空闲时把其余代码块也提前处理好（否则等滚动到附近再处理），全部处理完后调用 */
    onAllProcessed?: () => void;
    /** 返回 true 的代码块不折叠 */
    keepExpanded?: (pre: HTMLPreElement) => boolean;
}

export class CodeBlockManager {
    /**
     * 一批处理多少个代码块。不宜太少：每往正文里插一次元素，主题里的 :has() 规则都会让浏览器重算整页样式，
     * 这个开销和一批有多少个代码块关系不大。
     */
    private static readonly BATCH_SIZE = 20;

    private containerEl: HTMLElement;
    private options: CodeBlockManagerOptions;
    private processedContainers: HTMLElement[] = [];
    private themeObserver: MutationObserver | null = null;
    private resizeHandler: (() => void) | null = null;
    private trackedLineNumbers = new Map<HTMLPreElement, HTMLElement>();
    private codeBlockObserver: IntersectionObserver | null = null;
    private pendingPreElements: HTMLPreElement[] = [];
    private queuedPreElements: HTMLPreElement[] = [];
    private queuedPreElementSet = new Set<HTMLPreElement>();
    private codeBlockFrameHandle: number | null = null;
    private backgroundWork: IdleWork | null = null;
    private disposed: boolean = false;

    // 同一页面里代码块背景基本一致，对比度结果按颜色缓存；否则每个代码块都要插入临时元素、强制计算样式好几次
    private static contrastCache = new Map<string, string>();

    private getTranslation(key: string, defaultValue: string): string {
        try {
            // Try to get i18n from window (if exposed)
            const i18n = (window as any).i18n;
            if (i18n?.codeBlock?.[key]) {
                return i18n.codeBlock[key];
            }
        } catch (e) {
            // Fallback to default if i18n is not available
        }
        return defaultValue;
    }

    private getCodeBlockOptions(): any {
        try {
            // Try to get code block options from metadata
            const metadata = (window as any).ObsidianSite?.metadata;
            if (metadata?.featureOptions?.codeBlock) {
                return metadata.featureOptions.codeBlock;
            }
        } catch (e) {
            // Fallback to defaults if metadata is not available
        }
        // Return default values
        return {
            showLineNumbers: true,
            defaultCollapse: true,
            collapseThreshold: 30,
            defaultWrap: false,
            showBottomExpandButton: true,
        };
    }

    constructor(containerEl: HTMLElement, options: CodeBlockManagerOptions = {}) {
        this.containerEl = containerEl;
        this.options = options;
    }

    public dispose() {
        this.disposed = true;
        this.themeObserver?.disconnect();
        this.themeObserver = null;
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
            this.resizeHandler = null;
        }
        this.codeBlockObserver?.disconnect();
        this.codeBlockObserver = null;
        this.backgroundWork?.stop();
        this.backgroundWork = null;

        if (this.codeBlockFrameHandle !== null) {
            cancelAnimationFrame(this.codeBlockFrameHandle);
            this.codeBlockFrameHandle = null;
        }

        this.pendingPreElements = [];
        this.queuedPreElements = [];
        this.queuedPreElementSet.clear();
        this.trackedLineNumbers.clear();
        this.processedContainers = [];
    }

    public init() {
        if (this.disposed) return;
        this.injectStyles();
        this.initCodeBlocks();
        this.setupThemeObserver();
        this.setupResizeListener();
    }


    private injectStyles() {
        // 新版导出已把样式内联在 <head> 里，这里只给旧页面补充注入。
        // 已存在时不要重写：每次改写 <style> 内容都会让整个页面重新计算样式，而 SPA 跳转和悬浮预览都会走到这里。
        if (document.getElementById(CODE_BLOCK_STYLE_ID)) return;

        const style = document.createElement("style");
        style.id = CODE_BLOCK_STYLE_ID;
        style.textContent = codeBlockStyles;
        document.head.appendChild(style);
    }

    private initCodeBlocks() {
        const codeBlocks = Array.from(this.containerEl.querySelectorAll('pre code'));
        const ansiBlocks = Array.from(this.containerEl.querySelectorAll('pre.ansi-block'));

        const allPreElements = Array.from(new Set([
            ...codeBlocks.map(c => c.parentElement),
            ...ansiBlocks
        ].filter((element): element is HTMLPreElement => element instanceof HTMLPreElement)));

        const initialPreElements: HTMLPreElement[] = [];
        const deferredPreElements: HTMLPreElement[] = [];

        for (const pre of allPreElements) {
            const shouldProcessImmediately = initialPreElements.length < 6 ||
                (initialPreElements.length < 12 && this.isNearViewport(pre, 1200));

            if (shouldProcessImmediately) {
                initialPreElements.push(pre);
            } else {
                deferredPreElements.push(pre);
            }
        }

        // Keep above-the-fold code blocks layout-stable, but do not eagerly enhance every code
        // block in very long writeups. Deferred blocks stay as plain <pre> nodes until they are
        // close to the viewport; this avoids spending the first few seconds generating headers,
        // collapse controls, and thousands of line-number nodes the reader cannot see yet.
        this.prepareCodeBlocks(initialPreElements);
        this.precollapseLongBlocks(deferredPreElements);

        this.pendingPreElements = deferredPreElements;
        this.observePendingCodeBlocks();
        if (this.options.onAllProcessed) this.processRestInBackground(this.options.onAllProcessed);
    }

    /**
     * 快速滚动时，等代码块接近视口再处理是来不及的，读者会看到它从纯文本变成带工具栏的样子。
     * 所以首屏显示后就趁空闲把剩下的都处理好。
     */
    private processRestInBackground(onAllProcessed: () => void) {
        this.backgroundWork = new IdleWork(() => {
            if (this.disposed) return false;
            this.prepareCodeBlocks(this.takePending(this.pendingPreElements.slice(0, CodeBlockManager.BATCH_SIZE)));
            if (this.pendingPreElements.length > 0) return true;
            onAllProcessed();
            return false;
        });
    }

    /**
     * 折叠会让长代码块的高度一下子缩小几百像素。延后处理的代码块如果等到接近视口才折叠，
     * 下方内容就会整体上跳（点目录跳转后再往回滚时尤其明显）。这里在初始化时就先把它们的高度限制好，
     * 只做一次批量读取和批量写入；工具栏、行号等仍然延后到接近视口时再补。
     */
    private precollapseLongBlocks(pres: HTMLPreElement[]) {
        // 只处理带占位样式的普通代码块（pre > code），与 code-block-styles 中的占位规则范围一致
        const longBlocks = pres.filter(pre =>
            !this.isExcludedPre(pre) &&
            pre.querySelector(':scope > code') &&
            this.shouldCollapse(pre)
        );
        if (longBlocks.length === 0) return;

        // 先统一读取再统一写入，整批只触发一次样式计算
        const maxHeights = longBlocks.map(pre => {
            const style = window.getComputedStyle(pre);
            // 未增强时 pre 自带预留工具栏的内边距和边框；border-box 下 max-height 要把它们算进去，才与增强后的高度一致
            const boxExtra = style.boxSizing === 'border-box'
                ? parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth)
                : 0;
            return this.collapsedHeight(style) + boxExtra;
        });

        longBlocks.forEach((pre, i) => this.limitHeight(pre, maxHeights[i]));
    }

    private shouldCollapse(pre: HTMLPreElement): boolean {
        const options = this.getCodeBlockOptions();
        return options.defaultCollapse &&
            this.getLineCount(pre) > (options.collapseThreshold || 30) &&
            !this.options.keepExpanded?.(pre);
    }

    private isExcludedPre(pre: HTMLPreElement): boolean {
        return !!pre.closest('.yaml-properties-container') ||
            pre.classList.contains('frontmatter') ||
            pre.classList.contains('yaml-frontmatter') ||
            pre.hasAttribute('data-frontmatter');
    }

    private isNearViewport(element: HTMLElement, margin: number): boolean {
        const rect = element.getBoundingClientRect();
        return rect.bottom >= -margin && rect.top <= window.innerHeight + margin;
    }

    private observePendingCodeBlocks() {
        if (this.pendingPreElements.length === 0) return;

        if (typeof IntersectionObserver === 'undefined') {
            const fallbackPreElements = this.pendingPreElements.splice(0);
            fallbackPreElements.forEach(pre => this.enqueuePendingCodeBlock(pre));
            return;
        }

        // 观察代码块所在的段落，而不是代码块本身，原因见 getSection
        const sections = new Map<Element, HTMLPreElement[]>();
        for (const pre of this.pendingPreElements) {
            const section = getSection(pre);
            const pres = sections.get(section);
            if (pres) pres.push(pre);
            else sections.set(section, [pre]);
        }

        this.codeBlockObserver?.disconnect();
        this.codeBlockObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                this.codeBlockObserver?.unobserve(entry.target);
                this.takePending(sections.get(entry.target) ?? []).forEach(pre => this.enqueuePendingCodeBlock(pre));
            }
        }, {
            // 必须指定实际滚动的元素：以整个窗口为准时，rootMargin 会被滚动容器裁掉，等于没有提前量
            root: this.options.scrollRoot ?? findScrollParent(this.containerEl),
            rootMargin: '1600px 0px',
        });

        for (const section of sections.keys()) this.codeBlockObserver.observe(section);
    }

    /** 立即处理目标附近的代码块。滚动到目标之前调用，免得滚过去以后代码块才长出工具栏，把目标推走 */
    public processAround(target: HTMLElement) {
        const margin = 1200;
        const top = target.getBoundingClientRect().top;
        const nearby = this.pendingPreElements.filter(pre => {
            const rect = pre.getBoundingClientRect();
            return rect.bottom >= top - margin && rect.top <= top + margin;
        });
        this.prepareCodeBlocks(this.takePending(nearby));
    }

    /** 从待处理列表里取出，返回其中确实还没处理的 */
    private takePending(pres: HTMLPreElement[]): HTMLPreElement[] {
        const taken = new Set(pres.filter(pre => this.pendingPreElements.includes(pre)));
        this.pendingPreElements = this.pendingPreElements.filter(pre => !taken.has(pre));
        return Array.from(taken);
    }

    private enqueuePendingCodeBlock(pre: HTMLPreElement) {
        if (this.disposed || !pre.isConnected || pre.getAttribute('data-processed') === 'true') return;
        if (this.queuedPreElementSet.has(pre)) return;

        this.queuedPreElementSet.add(pre);
        this.queuedPreElements.push(pre);
        this.schedulePendingCodeBlocks();
    }

    private schedulePendingCodeBlocks() {
        if (this.disposed || this.queuedPreElements.length === 0 || this.codeBlockFrameHandle !== null) return;

        // 用 rAF 而不是 requestIdleCallback：滚动时几乎没有空闲时间，空闲回调会一直拖到超时，
        // 代码块往往进入视口后才"突然"长出工具栏和行号。rAF 在下一帧绘制前处理，处理结果和这一帧一起显示。
        this.codeBlockFrameHandle = requestAnimationFrame(() => {
            this.codeBlockFrameHandle = null;
            this.processPendingCodeBlocks();
        });
    }

    private processPendingCodeBlocks() {
        if (this.disposed) return;

        // 每帧处理一批，剩下的留到下一帧，避免长文章一次处理太多造成掉帧。
        // 这里不再逐个复查是否仍在视口附近：入队的代码块本来就离视口不远，处理掉也不浪费。
        const batch = this.queuedPreElements.splice(0, CodeBlockManager.BATCH_SIZE);
        batch.forEach(pre => this.queuedPreElementSet.delete(pre));
        this.prepareCodeBlocks(batch.filter(pre => pre.isConnected));

        this.schedulePendingCodeBlocks();
    }

    /**
     * 一批代码块一起处理：先改完所有结构，再统一读取样式，最后统一写入。
     * 改过结构后读取样式会让浏览器重算整页样式，长文章一次要几十毫秒；逐个处理的话，每个代码块都要付出这个代价。
     */
    private prepareCodeBlocks(pres: HTMLPreElement[]) {
        if (this.disposed) return;

        const blocks = pres
            .filter(pre => pre.getAttribute('data-processed') !== 'true' && !this.isExcludedPre(pre))
            .map(pre => this.buildCodeBlock(pre));
        if (blocks.length === 0) return;

        const measured = blocks.map(({ pre, lineNumbers, collapsed }) => {
            const { lineHeight, fontSize, fontFamily } = window.getComputedStyle(this.getCodeElement(pre));
            return {
                typography: lineNumbers ? { lineHeight, fontSize, fontFamily } : null,
                maxHeight: collapsed ? this.collapsedHeight(window.getComputedStyle(pre)) : null,
            };
        });
        const backgrounds = blocks.map(({ container }) => window.getComputedStyle(container).backgroundColor);

        blocks.forEach(({ pre, container, lineNumbers }, i) => {
            const { typography, maxHeight } = measured[i];
            if (typography) {
                // 行号和代码用同样的字体、字号、行高，才能逐行对齐
                Object.assign(pre.style, typography);
                if (lineNumbers) Object.assign(lineNumbers.style, typography);
            }
            if (maxHeight !== null) this.limitHeight(pre, maxHeight);
            this.adjustContrast(container, backgrounds[i]);
        });
    }

    /** 只改结构、不读样式 */
    private buildCodeBlock(pre: HTMLPreElement) {
        pre.querySelector('button.copy-code-button')?.remove();

        this.handleAnsiBlock(pre);
        this.processLanguage(pre);
        const container = this.prepareContainer(pre);
        this.normalizeHighlightSpans(pre);

        const collapsed = this.shouldCollapse(pre);
        if (collapsed) {
            container.classList.add('collapsed');
            pre.classList.add('collapsed');
            pre.setAttribute('data-collapsed', 'true');
        }

        const lineNumbers = this.addLineNumbers(pre);
        this.createHeader(pre, container, collapsed);
        pre.setAttribute('data-processed', 'true');

        return { pre, container, lineNumbers, collapsed };
    }

    private handleAnsiBlock(pre: HTMLPreElement) {
        if (pre.classList.contains('ansi-block')) {
            // 检查内容是否已经包裹在唯一的内容 span 中（排除行号容器）
            const children = Array.from(pre.children).filter(c => !c.classList.contains('line-numbers-wrapper'));
            const hasProperWrapper = children.length === 1 && children[0].tagName === 'SPAN' && !children[0].classList.contains('line-number');

            if (!hasProperWrapper) {
                const wrapper = document.createElement('span');
                wrapper.className = 'ansi-content-wrapper';
                // 移动所有原始子节点到包装器中
                while (pre.firstChild) {
                    wrapper.appendChild(pre.firstChild);
                }
                pre.appendChild(wrapper);
            }
            pre.classList.add('language-ansi');
        }
    }

    private processLanguage(pre: HTMLPreElement) {
        // 优先从 code 元素获取语言标识
        const codeElement = pre.querySelector('code');
        let language = '';

        if (codeElement) {
            // 从 code 元素的类名中提取语言（例如：language-代码块, language-python）
            const codeClassMatch = codeElement.className.match(/language-([^\s]+)/);
            if (codeClassMatch) {
                language = codeClassMatch[1];
            }
        }

        // 如果 code 元素没有语言标识，尝试从 pre 元素获取
        if (!language) {
            language = pre.className.match(/language-(\w+)/)?.[1] || '';
        }

        // 如果是 ANSI 块
        if (!language && pre.classList.contains('ansi-block')) {
            language = 'ansi';
        }

        if (language) {
            pre.setAttribute('data-language', language);
        }
    }

    private getCodeElement(pre: HTMLPreElement): HTMLElement {
        // 优先查找标准的 code 标签
        const code = pre.querySelector('code');
        if (code) return code;

        // 如果是 ANSI 块，查找我们包裹的内容容器
        if (pre.classList.contains('language-ansi')) {
            const wrapper = pre.querySelector('.ansi-content-wrapper');
            if (wrapper) return wrapper as HTMLElement;
            // 回退：查找第一个非行号标记的 span
            const firstSpan = Array.from(pre.children).find(c => c.tagName === 'SPAN' && !c.classList.contains('line-numbers-wrapper'));
            if (firstSpan) return firstSpan as HTMLElement;
        }

        return pre;
    }

    private prepareContainer(pre: HTMLPreElement): HTMLElement {
        // Move pre into a container
        const container = document.createElement('div');
        container.className = 'code-block-container';
        const language = pre.getAttribute('data-language');
        if (language) container.setAttribute('data-language', language);

        pre.parentNode?.insertBefore(container, pre);
        container.appendChild(pre);

        // 背景由 container 绘制，pre 本身保持透明。直接写入即可，不必先读 computed style 判断（读取会强制同步计算样式）
        pre.style.backgroundColor = 'transparent';
        return container;
    }

    private createHeader(pre: HTMLPreElement, container: HTMLElement, collapsed: boolean) {
        const header = document.createElement('div');
        header.className = 'code-block-header';

        const language = pre.getAttribute('data-language') || 'Text';
        const title = document.createElement('div');
        title.className = 'code-block-header__title';
        title.textContent = language.charAt(0).toUpperCase() + language.slice(1);

        const controls = document.createElement('div');
        controls.className = 'code-block-controls';

        // Expand/Collapse (Header)
        const options = this.getCodeBlockOptions();

        if (collapsed) {
            const expandBtn = this.createButton('expand', this.getTranslation('expandCollapse', '展开/收起'));
            this.updateExpandIcon(expandBtn, true);
            expandBtn.onclick = () => this.toggleCollapse(container, expandBtn);
            controls.appendChild(expandBtn);
            (container as any).expandBtn = expandBtn;
            // 创建底部展开按钮（如果启用）
            if (options.showBottomExpandButton) {
                this.createBottomExpandButton(container, pre);
            }
        }

        // Wrap
        const wrapBtn = this.createButton('wrap', this.getTranslation('wrap', '自动换行'));
        wrapBtn.innerHTML = this.getIcon('wrap');
        wrapBtn.onclick = () => this.toggleWrap(pre, wrapBtn);

        // Apply default wrap setting
        if (options.defaultWrap) {
            pre.classList.add('wrap-code');
            wrapBtn.innerHTML = this.getIcon('text');
            const wrapper = this.trackedLineNumbers.get(pre);
            if (wrapper) {
                requestAnimationFrame(() => this.updateLineNumbers(pre, wrapper));
            }
        }

        controls.appendChild(wrapBtn);

        // Copy
        const copyBtn = document.createElement('button');
        copyBtn.className = 'code-block-button copy-button';
        const copyText = this.getTranslation('copy', '复制');
        copyBtn.title = copyText;
        copyBtn.innerHTML = `${this.getIcon('copy')}<span>${copyText}</span>`;
        copyBtn.onclick = async () => await this.copyCode(pre, copyBtn);
        controls.appendChild(copyBtn);

        header.appendChild(title);
        header.appendChild(controls);

        container.insertBefore(header, pre);
    }

    private createButton(type: string, title: string): HTMLButtonElement {
        const btn = document.createElement('button');
        btn.className = `code-block-button ${type}-button`;
        btn.title = title;
        return btn;
    }

    private getIcon(name: string): string {
        const icons: Record<string, string> = {
            copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" class="stroke-[2] size-4"><rect x="3" y="8" width="13" height="13" rx="4" stroke="currentColor"></rect><path fill-rule="evenodd" clip-rule="evenodd" d="M13 2.00004L12.8842 2.00002C12.0666 1.99982 11.5094 1.99968 11.0246 2.09611C9.92585 2.31466 8.95982 2.88816 8.25008 3.69274C7.90896 4.07944 7.62676 4.51983 7.41722 5.00004H9.76392C10.189 4.52493 10.7628 4.18736 11.4147 4.05768C11.6802 4.00488 12.0228 4.00004 13 4.00004H14.6C15.7366 4.00004 16.5289 4.00081 17.1458 4.05121C17.7509 4.10066 18.0986 4.19283 18.362 4.32702C18.9265 4.61464 19.3854 5.07358 19.673 5.63807C19.8072 5.90142 19.8994 6.24911 19.9488 6.85428C19.9992 7.47112 20 8.26343 20 9.40004V11C20 11.9773 19.9952 12.3199 19.9424 12.5853C19.8127 13.2373 19.4748 13.8114 19 14.2361V16.5829C20.4795 15.9374 21.5804 14.602 21.9039 12.9755C22.0004 12.4907 22.0002 11.9334 22 11.1158L22 11V9.40004V9.35725C22 8.27346 22 7.3993 21.9422 6.69141C21.8826 5.96256 21.7568 5.32238 21.455 4.73008C20.9757 3.78927 20.2108 3.02437 19.27 2.545C18.6777 2.24322 18.0375 2.1174 17.3086 2.05785C16.6007 2.00002 15.7266 2.00003 14.6428 2.00004L14.6 2.00004H13Z" fill="currentColor"></path></svg>`,
            wrap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="6" y2="6"></line><path d="M3 12h15a3 3 0 1 1 0 6h-4"></path><polyline points="16 16 14 18 16 20"></polyline><line x1="3" x2="10" y1="18" y2="18"></line></svg>`,
            text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6.1H3"></path><path d="M21 12.1H3"></path><path d="M15.1 18H3"></path></svg>`,
            expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"></path><path d="m7 9 5-5 5 5"></path></svg>`,
            collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 20 5-5 5 5"></path><path d="m7 4 5 5 5-5"></path></svg>`
        };
        return icons[name] || '';
    }

    private getLineCount(pre: HTMLPreElement): number {
        const codeElement = this.getCodeElement(pre);
        const text = codeElement.textContent || '';
        const lines = text.split('\n');
        return lines.length > 0 && lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
    }

    /**
     * Normalize display:block highlight spans from third-party plugins
     * (e.g., code-highlight) that strip trailing \n.
     * Converts them to inline-block and restores \n so line counting works.
     */
    private normalizeHighlightSpans(pre: HTMLPreElement) {
        const codeElement = this.getCodeElement(pre);
        const blockHighlightSpans = codeElement.querySelectorAll(
            '.code-highlight-line, .code-highlight-diff-add, .code-highlight-diff-remove'
        );
        if (blockHighlightSpans.length === 0) return;

        // Wrap code content in an inline-block inner span so that
        // highlight spans' min-width:100% references the scroll content
        // width (determined by the longest line) rather than the layout width.
        if (!codeElement.querySelector(':scope > .code-inner')) {
            const inner = document.createElement('span');
            inner.className = 'code-inner';
            while (codeElement.firstChild) {
                inner.appendChild(codeElement.firstChild);
            }
            codeElement.appendChild(inner);
        }

        // Re-query spans inside the wrapper
        const spans = codeElement.querySelectorAll(
            '.code-highlight-line, .code-highlight-diff-add, .code-highlight-diff-remove'
        );

        spans.forEach(span => {
            const htmlSpan = span as HTMLElement;

            // Strip trailing \n from inside the span to prevent inline-block
            // from rendering a taller box that swallows external line breaks
            const lastChild = span.lastChild;
            if (lastChild && lastChild.nodeType === Node.TEXT_NODE && lastChild.textContent) {
                if (lastChild.textContent.endsWith('\n')) {
                    lastChild.textContent = lastChild.textContent.slice(0, -1);
                    if (lastChild.textContent === '') {
                        lastChild.remove();
                    }
                }
            }

            htmlSpan.style.setProperty('display', 'inline-block', 'important');

            // Always insert a \n after the span to compensate for the implicit
            // line break lost when converting display:block → inline-block.
            // Any pre-existing \n in the next sibling is separate content
            // (e.g. an empty line) and must not be reused as this line break.
            const newlineNode = document.createTextNode('\n');
            const next = span.nextSibling;
            if (next) {
                span.parentNode?.insertBefore(newlineNode, next);
            } else {
                span.parentNode?.appendChild(newlineNode);
            }
        });
    }

    // Line Numbers Logic
    private addLineNumbers(pre: HTMLPreElement): HTMLElement | null {
        if (pre.querySelector('.line-numbers-wrapper')) return null;

        // Check if line numbers should be shown
        const options = this.getCodeBlockOptions();
        if (!options.showLineNumbers) return null;

        const lines = this.getLineCount(pre);
        if (lines < 1) return null;

        const wrapper = document.createElement('div');
        wrapper.className = 'line-numbers-wrapper';

        // Initial populate
        this.renderLineNumbers(wrapper, lines);

        pre.insertBefore(wrapper, pre.firstChild);
        pre.classList.add('has-line-numbers');

        this.trackedLineNumbers.set(pre, wrapper);
        if (pre.classList.contains('wrap-code')) {
            requestAnimationFrame(() => this.updateLineNumbers(pre, wrapper));
        }
        return wrapper;
    }

    private renderLineNumbers(wrapper: HTMLElement, count: number) {
        let html = '';
        for (let i = 1; i <= count; i++) {
            html += `<span class="line-number" data-line="${i}">${i}</span>`;
        }
        wrapper.innerHTML = html;
    }

    private escapeHtml(unsafe: string): string {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    private updateLineNumbers(pre: HTMLPreElement, wrapper: HTMLElement) {
        const isWrapped = pre.classList.contains('wrap-code');
        const codeElement = this.getCodeElement(pre);
        if (!isWrapped) {
            this.renderLineNumbers(wrapper, this.getLineCount(pre));
            return;
        }

        // --- 步骤 1: 创建高精度测量容器 ---
        const measureDiv = document.createElement('div');
        const style = window.getComputedStyle(codeElement);

        // 强制使用 border-box 并复制所有可能影响高度/换行的属性
        Object.assign(measureDiv.style, {
            position: 'absolute',
            visibility: 'hidden',
            top: '-9999px',
            left: '-9999px',
            width: style.width,
            fontFamily: style.fontFamily,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            lineHeight: style.lineHeight,
            letterSpacing: style.letterSpacing,
            boxSizing: 'border-box',
            padding: style.padding,
            border: style.border,
            whiteSpace: 'pre-wrap',
            wordWrap: 'break-word',
            wordBreak: 'break-all',
            overflowWrap: 'break-word'
        });
        document.body.appendChild(measureDiv);

        // --- 步骤 2: 精确测量单行基准高度 (在子元素上测量) ---
        const probe = document.createElement('div');
        probe.style.width = '100%';
        probe.textContent = 'X';
        measureDiv.appendChild(probe);
        const singleLineHeight = probe.offsetHeight;
        measureDiv.removeChild(probe);

        if (singleLineHeight === 0) {
            document.body.removeChild(measureDiv);
            return;
        }

        // --- 步骤 3: 批量测量 ---
        const codeText = codeElement.textContent || '';
        const originalLines = codeText.split('\n');
        if (originalLines.length > 0 && originalLines[originalLines.length - 1] === '') {
            originalLines.pop();
        }

        const itemStyle = 'width: 100%; white-space: pre-wrap; word-wrap: break-word; word-break: break-all; margin: 0; padding: 0;';
        measureDiv.innerHTML = originalLines.map(line =>
            `<div style="${itemStyle}">${this.escapeHtml(line) || '&nbsp;'}</div>`
        ).join('');

        const lineDivs = measureDiv.querySelectorAll('div');
        let html = '';
        originalLines.forEach((_, i) => {
            const h = (lineDivs[i] as HTMLElement).offsetHeight;
            const rows = Math.max(1, Math.round(h / singleLineHeight));
            html += `<span class="line-number" data-line="${i + 1}">${i + 1}</span>`;
            for (let j = 1; j < rows; j++) {
                html += `<span class="line-number line-continuation"></span>`;
            }
        });

        document.body.removeChild(measureDiv);
        wrapper.innerHTML = html;
    }

    // Wrap Logic
    private toggleWrap(pre: HTMLPreElement, btn: HTMLButtonElement) {
        pre.classList.toggle('wrap-code');
        const isWrapped = pre.classList.contains('wrap-code');
        btn.innerHTML = isWrapped ? this.getIcon('text') : this.getIcon('wrap');
        // 移除 active 类，只改变图标，不显示主题色

        const wrapper = pre.querySelector('.line-numbers-wrapper') as HTMLElement;
        if (wrapper) {
            // 关键：连续两个 rAF 确保浏览器已经完成了帧渲染和布局更新
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    this.updateLineNumbers(pre, wrapper);
                });
            });
        }
    }

    // Collapse Logic
    private createBottomExpandButton(container: HTMLElement, pre: HTMLPreElement) {
        // 检查是否已存在底部按钮
        if (container.querySelector('.bottom-expand-button')) return;

        const bottomBtn = document.createElement('button');
        bottomBtn.className = 'bottom-expand-button';
        bottomBtn.title = this.getTranslation('expandCollapse', '展开/收起');
        bottomBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none"><path d="M18 12L12 18L6 12" stroke-width="2"></path><path d="M18 6L12 12L6 6" stroke-width="2"></path></svg>`;
        bottomBtn.onclick = () => {
            const headerBtn = container.querySelector('.code-block-button.expand-button') as HTMLButtonElement;
            this.toggleCollapse(container, headerBtn || null);
        };
        container.appendChild(bottomBtn);
    }

    private updateBottomButtonIcon(container: HTMLElement, isCollapsed: boolean) {
        const bottomBtn = container.querySelector('.bottom-expand-button') as HTMLElement;
        if (bottomBtn) {
            // 折叠时：不旋转（默认状态）
            // 展开时：旋转180°
            bottomBtn.style.transform = isCollapsed ? '' : 'rotate(180deg)';
        }
    }

    /** 折叠后保留 20 行的高度 */
    private collapsedHeight(preStyle: CSSStyleDeclaration): number {
        const lineHeight = parseFloat(preStyle.lineHeight) || parseFloat(preStyle.fontSize) * 1.6;
        return 20 * lineHeight;
    }

    private limitHeight(pre: HTMLPreElement, maxHeight: number) {
        pre.style.maxHeight = `${maxHeight}px`;
        pre.style.overflowY = 'hidden';
    }

    private toggleCollapse(container: HTMLElement, btn: HTMLButtonElement | null = null) {
        const pre = container.querySelector('pre') as HTMLPreElement;
        const isCollapsed = container.classList.contains('collapsed');
        if (isCollapsed) {
            // 展开
            container.classList.remove('collapsed');
            pre?.classList.remove('collapsed');
            if (pre) {
                pre.style.maxHeight = '';
                pre.style.overflowY = '';
            }
            if (btn) {
                this.updateExpandIcon(btn, false);
            }
            // 更新底部按钮图标：展开时旋转180°
            this.updateBottomButtonIcon(container, false);
        } else {
            // 折叠
            container.classList.add('collapsed');
            pre?.classList.add('collapsed');
            if (pre) {
                this.limitHeight(pre, this.collapsedHeight(window.getComputedStyle(pre)));
            }
            if (btn) {
                this.updateExpandIcon(btn, true);
            }
            // 更新底部按钮图标：折叠时不旋转
            this.updateBottomButtonIcon(container, true);


            container.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
    }

    private updateExpandIcon(btn: HTMLButtonElement, isCollapsed: boolean) {
        btn.innerHTML = isCollapsed ? this.getIcon('expand') : this.getIcon('collapse');
    }

    // Copy Logic
    private async copyCode(pre: HTMLPreElement, btn: HTMLButtonElement) {
        const codeElement = this.getCodeElement(pre);
        const text = codeElement.innerText || codeElement.textContent || ''; // innerText respects styling like hidden elements? No, textContent is better for raw code.

        try {
            await navigator.clipboard.writeText(text);
            this.showCopyStatus(btn, true);
        } catch (e) {
            this.fallbackCopy(text, btn);
        }
    }

    private fallbackCopy(text: string, btn: HTMLButtonElement) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            this.showCopyStatus(btn, true);
        } catch (e) {
            this.showCopyStatus(btn, false);
        }
        document.body.removeChild(textarea);
    }

    private showCopyStatus(btn: HTMLButtonElement, success: boolean) {
        const originalHtml = btn.innerHTML;
        const span = btn.querySelector('span');

        if (success) {
            btn.classList.add('copied');
            if (span) span.textContent = this.getTranslation('copied', '已复制');
            // 变暗效果
            btn.style.opacity = '0.6';
            btn.style.transition = 'opacity 0.3s ease';
        } else {
            btn.classList.add('error');
            if (span) span.textContent = '失败';
        }

        setTimeout(() => {
            btn.classList.remove('copied', 'error');
            btn.style.opacity = '';
            btn.style.transition = '';
            btn.innerHTML = originalHtml;
        }, 1000);
    }

    // Utils

    private setupResizeListener() {
        const debouncedUpdate = this.debounce(() => {
            if (this.disposed) return;
            const staleEntries: HTMLPreElement[] = [];
            this.trackedLineNumbers.forEach((wrapper, pre) => {
                if (!pre.isConnected || !wrapper.isConnected) {
                    staleEntries.push(pre);
                    return;
                }
                if (pre.classList.contains('wrap-code')) {
                    requestAnimationFrame(() => this.updateLineNumbers(pre, wrapper));
                }
            });
            staleEntries.forEach((pre) => this.trackedLineNumbers.delete(pre));
        }, 120);

        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
        }
        this.resizeHandler = () => debouncedUpdate();
        window.addEventListener('resize', this.resizeHandler);
    }

    private setupThemeObserver() {
        const debouncedAdjust = this.debounce(() => {
            if (this.disposed) return;
            this.processedContainers = this.processedContainers.filter(container => container.isConnected);
            const backgrounds = this.processedContainers.map(container => window.getComputedStyle(container).backgroundColor);
            this.processedContainers.forEach((container, i) => this.adjustContrast(container, backgrounds[i]));
        }, 100); // Debounce for 100ms

        this.themeObserver?.disconnect();
        this.themeObserver = new MutationObserver((mutations) => {
            if (this.disposed) return;
            for (const mutation of mutations) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    debouncedAdjust();
                    break; // Only need to react once per class change
                }
            }
        });

        this.themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    private adjustContrast(container: HTMLElement, bg: string) {
        const isDark = document.body.classList.contains('theme-dark');

        const standardColor = isDark ? '#b0b0b0' : '#505050';
        const mutedColor = isDark ? '#a0a0a0' : '#606060';
        const adjustedColor = this.getContrastColor(standardColor, bg, 5, container);
        const adjustedMuted = this.getContrastColor(mutedColor, bg, 4.5, container);
        container.style.setProperty('--code-ui-color', adjustedColor);
        container.style.setProperty('--code-ui-color-muted', adjustedMuted);

        if (!this.processedContainers.includes(container)) {
            this.processedContainers.push(container);
        }
    }

    private getContrastColor(color: string, bg: string, targetContrast: number, container: HTMLElement): string {
        const key = `${color}|${bg}|${targetContrast}`;
        let adjusted = CodeBlockManager.contrastCache.get(key);
        if (adjusted === undefined) {
            adjusted = ensureContrast(color, bg, targetContrast, container);
            CodeBlockManager.contrastCache.set(key, adjusted);
        }
        return adjusted;
    }

    private debounce(func: Function, wait: number) {
        let timeout: any;
        return (...args: any[]) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }
}

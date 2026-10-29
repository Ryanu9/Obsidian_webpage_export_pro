/**
 * 代码块增强样式。
 * 导出时内联到每个页面 <head> 的末尾（与前端运行时注入的位置相同，层叠顺序不变），代码块从首屏开始就是最终外观；
 * 前端 CodeBlockManager 只会在页面里没有这段样式时（旧版本导出的页面）才在运行时补充注入。
 */
export const CODE_BLOCK_STYLE_ID = "code-block-styles";

export const codeBlockStyles = `
    body {
        --code-block-header-height: 32px;
    }

    /* Code Block Header and Features Styles */
    .code-block-container {
        position: relative;
        margin-bottom: 1em;
        border: 1px solid var(--background-modifier-border);
        border-radius: 8px;
        overflow: hidden;
        background-color: var(--code-background);
        --code-ui-color: #a0a0a0;
        --code-ui-color-muted: #909090;
    }

    .code-block-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        /* 固定高度，与下方未处理代码块预留的空间一致，增强时内容不会被推开 */
        height: var(--code-block-header-height);
        box-sizing: border-box;
        padding: 1px 12px;
        background-color: var(--code-background);
        font-family: var(--font-interface);
        user-select: none;
    }

    /* 尚未增强的代码块：先呈现与增强后相同的外框（背景、边框、圆角、下边距），并在顶部预留工具栏高度。
       否则下方通用的 pre 样式会把背景和边框去掉，代码块在被处理前是"光秃秃"的，处理时才突然出现外框和工具栏。
       只作用于 .obsidian-document 内（会被 CodeBlockManager 处理的文档）；搜索弹窗的预览直接克隆静态 HTML，不会补上工具栏。 */
    .obsidian-document pre:has(> code):not([data-processed]):not(.frontmatter, .yaml-frontmatter, [data-frontmatter]):not(.yaml-properties-container pre) {
        margin: 0 0 1em 0 !important;
        padding: var(--code-block-header-height) 0 0 0 !important;
        border: 1px solid var(--background-modifier-border) !important;
        border-radius: 8px !important;
        background: var(--code-background) !important;
    }

    .code-block-header__title {
        font-size: 0.85em;
        font-weight: 500;
        color: var(--code-ui-color) !important;
        text-transform: capitalize;
        user-select: none;
    }

    .code-block-controls {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .code-block-button {
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: var(--code-ui-color) !important;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        transition: background-color 0.2s, filter 0.2s;
    }

    .code-block-button:hover {
        background-color: var(--background-modifier-hover) !important;
        filter: brightness(1.2);
    }

    .code-block-button svg {
        width: 16px;
        height: 16px;
    }

    .copy-button span {
        font-size: 1em;
        margin-left: 4px;
    }

    /* pre 基础样式 */
    .markdown-rendered pre {
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        border-radius: 0 !important;
        background: transparent !important;
        font-family: var(--font-monospace, 'Consolas', monospace);
        display: block;
        position: relative;
        overflow: visible;
    }

    .markdown-rendered pre.has-line-numbers {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 0;
    }

    /* code 元素基础样式 */
    .markdown-rendered pre code,
    .markdown-rendered pre.language-ansi > span,
    .markdown-rendered pre .ansi-content-wrapper {
        padding: 1em !important;
        overflow-x: auto;
        display: block !important;
        white-space: pre !important;
        word-wrap: normal !important;
        font-family: inherit;
        position: static !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        transform: none !important;
        z-index: auto !important;
        background-color: var(--code-background);
    }

    /* 有行号时 code 占据 grid 第二列 */
    .markdown-rendered pre.has-line-numbers code,
    .markdown-rendered pre.has-line-numbers.language-ansi > span,
    .markdown-rendered pre.has-line-numbers .ansi-content-wrapper {
        grid-column: 2;
        grid-row: 1;
        min-width: 0;
    }

    /* code 内部语法高亮元素 */
    .markdown-rendered pre code * {
        display: inline;
        white-space: pre;
        position: static !important;
        background-color: transparent;
    }

    /* inner wrapper: inline-block so its width = scroll content width */
    .markdown-rendered pre code > .code-inner {
        display: inline-block;
        min-width: 100%;
    }

    /* 代码高亮行全宽 (relative to .code-inner scroll width) */
    .markdown-rendered pre code .code-highlight-line,
    .markdown-rendered pre code .code-highlight-diff-add,
    .markdown-rendered pre code .code-highlight-diff-remove {
        min-width: calc(100% + 2em) !important;
        margin-left: -1em;
        padding-left: 1em;
        padding-right: 1em;
        box-sizing: border-box !important;
    }

    /* 换行模式 */
    .markdown-rendered pre.wrap-code code,
    .markdown-rendered pre.wrap-code.language-ansi > span,
    .markdown-rendered pre.wrap-code .ansi-content-wrapper {
        white-space: pre-wrap !important;
        word-wrap: break-word !important;
        word-break: break-all !important;
        min-width: 0 !important;
        overflow-x: visible !important;
        overflow-wrap: break-word !important;
    }

    .markdown-rendered pre.wrap-code code * {
        white-space: pre-wrap !important;
    }

    /* 行号 */
    .line-numbers-wrapper {
        grid-column: 1;
        text-align: right;
        padding: 1em 0.8em 1em 1em;
        color: var(--code-ui-color-muted);
        user-select: none;
        font-family: inherit;
        background-color: var(--code-background);
        min-width: 2.5em;
    }

    .line-number {
        display: block;
        line-height: inherit;
        font-size: inherit;
    }

    .line-continuation::before {
        content: "";
        display: inline-block;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background-color: var(--text-faint);
        opacity: 0.5;
        vertical-align: middle;
    }

    /* 折叠样式 */
    .code-block-container.collapsed pre {
        overflow-y: hidden;
        position: relative;
    }

    .code-block-container.collapsed pre::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: calc(3 * var(--code-line-height, 1.6) * 1em + 1em);
        background: linear-gradient(to bottom, transparent 0%, var(--code-background) 100%);
        pointer-events: none;
        z-index: 10;
    }

    /* 底部展开按钮 */
    .bottom-expand-button {
        position: absolute;
        bottom: 12px;
        right: 12px;
        z-index: 10;
        width: 36px;
        height: 36px;
        background: rgba(0, 0, 0, 0.5) !important;
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        transition: transform 0.3s ease;
    }

    .bottom-expand-button:hover {
        filter: brightness(1.2);
    }

    .bottom-expand-button svg {
        width: 20px;
        height: 20px;
        display: block;
        stroke: #ffffff !important;
    }

    /* ANSI Colors */
    .ansi-black-fg { color: black; }
    .ansi-red-fg { color: red; }
    .ansi-green-fg { color: green; }
    .ansi-yellow-fg { color: #d6d620; }
    .ansi-blue-fg { color: blue; }
    .ansi-magenta-fg { color: magenta; }
    .ansi-cyan-fg { color: cyan; }
    .ansi-white-fg { color: white; }
    .ansi-bright-black-fg { color: gray; }

    /* YAML / Frontmatter 排除 */
    .yaml-properties-container pre {
        display: block !important;
        grid-template-columns: 1fr !important;
    }
    .yaml-properties-container .line-numbers-wrapper {
        display: none !important;
    }

    .markdown-rendered pre.frontmatter,
    .markdown-rendered pre.yaml-frontmatter,
    .markdown-rendered pre[data-frontmatter] {
        display: none !important;
    }
`;

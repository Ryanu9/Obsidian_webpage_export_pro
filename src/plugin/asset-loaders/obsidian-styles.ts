import obsidianStyleOverrides from "src/assets/obsidian-styles.txt.css";
import interLatin from "src/assets/inter-latin.woff2";
import { AssetLoader } from "./base-asset.js";
import { AssetType, InlinePolicy, LoadMethod, Mutability } from "./asset-types.js";
import { AssetHandler } from "./asset-handler.js";

/**
 * Obsidian 的界面字体 Inter 有 344 KB，绝大部分是网页用不到的希腊、俄文等字母。
 * inter-latin.woff2 只留英文、标点和常用符号（105 KB，字重和 OpenType 特性都保留），原文件只在页面出现其余字母时才下载。
 *
 * 重新生成：pyftsubset InterVariable.woff2 --flavor=woff2 --layout-features='*' --name-IDs='*' --unicodes=<latin> --output-file=inter-latin.woff2
 * other 只能列 Inter 真正有的字母：把中文也算进去的话，每个中文页面都会去下载原文件。
 */
const interFileName = "inter-latin.woff2";
const interRanges = {
	latin: "U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-209F,U+20AC,U+2116,U+2122,U+2190-2199,U+2212,U+2215,U+2248,U+2260,U+2264-2265,U+2460-24FF,U+25A0-27BF,U+FEFF,U+FFFD",
	other: "U+100-52F,U+E3F,U+1D00-1FFE,U+20A0-218B,U+21A9-2211,U+221A-2298,U+2303-2423,U+27EF-27FA,U+2913,U+2A38,U+2B06-2B24,U+2C7C-2C7F,U+2DFF,U+2E18,U+A69F,U+A7FF,U+A92E,U+1F12F-1F16B,U+1F850-1F852",
};

export class ObsidianStyles extends AssetLoader
{
    constructor()
    {
        super("obsidian.css", "", null, AssetType.Style, InlinePolicy.AutoHead, true, Mutability.Dynamic, LoadMethod.Default, 10);
    }

	static readonly obsidianStyleAlwaysFilter =
	[
		"cm-", "cm6", "workspace-", ":root", "CodeMirror", "xfa", "modal", "@-webkit", "leaf", "plugins", "-split", "empty-state", "search-result-", "mobile", "tablet", "phone", "linux", "macos", "mod-windows", "is-frameless", 
	]
	static readonly obsidianStylesFilter =
	["ghost", "pdf", "annotation", "data-main-rotation", "spread",
	"load",  "setting", "filter", "decorator", "node-insert", "app-container",
	"dictionary", "status", "windows", "titlebar", "source", "#main-horizontal",
	"menu", "message", "suggestion", "prompt", 
	"tab", "HyperMD", "workspace", "publish", 
	"backlink", "sync", "vault",  
	"textLayer", "header",  "rename", "edit",
	"progress", "native", "aria", "tooltip", 
	"drop", "sidebar", 
	"is-hidden-frameless", "obsidian-app", "show-view-header",
	"is-maximized", "is-translucent", "community", "Layer"];
	static readonly stylesKeep = ["tree", "scrollbar", "input[type", "table", "markdown-rendered", "css-settings-manager", "inline-embed", "background", "token", "-plugin-"];
    
    override async load()
    {
        this.data = "";

        let appSheet = document.styleSheets[1];
        const stylesheets = Array.from(document.styleSheets);
        for (const element of stylesheets)
        {
            if (element.href && element.href?.includes("app.css"))
            {
                appSheet = element;
                break;
            }
        }

		this.data = await AssetHandler.filterStyleRules(appSheet, ObsidianStyles.obsidianStyleAlwaysFilter, ObsidianStyles.obsidianStylesFilter, ObsidianStyles.stylesKeep);
        this.data += obsidianStyleOverrides;

		const splitInter = !this.exportOptions.inlineFonts && this.splitInterFont();
        await super.load();
		if (splitInter) this.addInterLatin();
    }

	/** 给原字体限定字符范围，再加一条只含常用字符的。范围重叠时后声明的优先 */
	private splitInterFont(): boolean
	{
		let found = false;
		this.data = (this.data as string).replace(/@font-face\s*{[^}]*}/g, (rule) =>
		{
			if (!/font-family:\s*["']?Inter["']?\s*[;}]/.test(rule) || /font-style:\s*italic/.test(rule) || rule.includes("unicode-range")) return rule;
			found = true;
			const withRange = (css: string, range: string) => css.replace(/;?\s*}$/, `;unicode-range:${range}}`);
			// 不加引号，getStyleChildAssets 就不会把它当成 Obsidian 自带的文件去下载
			return withRange(rule, interRanges.other) + withRange(rule.replace(/src:[^;}]*/, `src:url(${interFileName})`), interRanges.latin);
		});
		return found;
	}

	private addInterLatin()
	{
		const font = new AssetLoader(interFileName, Buffer.from(interLatin), null, AssetType.Font, InlinePolicy.Download, false, Mutability.Child);
		this.childAssets.push(font);
		this.data = (this.data as string).replace(`url(${interFileName})`, `url(${font.getAssetPath(this.getAssetPath()).path})`);
	}
}

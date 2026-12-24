import { AliasesOptions } from "./features/aliases";
import { BacklinksOptions } from "./features/backlinks";
import { CustomHeadOptions } from "./features/custom-head";
import { DocumentOptions } from "./features/document";
import { FileNavigationOptions } from "./features/file-navigation";
import { GraphViewOptions } from "./features/graph-view";
import { LinkPreviewOptions } from "./features/link-preview";
import { OutlineOptions } from "./features/outline";
import { PropertiesOptions } from "./features/properties";
import { RssOptions } from "./features/rss";
import { SearchOptions } from "./features/search";
import { SidebarOptions } from "./features/sidebar";
import { TagsOptions } from "./features/tags";
import { ThemeToggleOptions } from "./features/theme-toggle";
import { CopyrightOptions } from "./features/copyright";
import { FooterLinksOptions } from "./features/footer-links";
import { NavbarOptions } from "./features/navbar";
import { FeaturedHomepageOptions } from "./features/featured-homepage";

export enum EmojiStyle {
	Native = "Native",
	Twemoji = "Twemoji",
	OpenMoji = "OpenMoji",
	OpenMojiOutline = "OpenMojiOutline",
	FluentUI = "FluentUI",
}

export enum DocumentType {
	Markdown = "markdown",
	Canvas = "canvas",
	Excalidraw = "excalidraw",
	Kanban = "kanban",
	Attachment = "attachment",
	Other = "other"
}

export interface FileData {
	createdTime: number;
	modifiedTime: number;
	sourceSize: number;
	sourcePath: string;
	exportPath: string;
	showInTree: boolean;
	treeOrder: number;
	backlinks: string[];
	type: string;
	data: string | null;
	encryptionCacheKey?: string;
}

export interface WebpageData extends FileData {
	aliases: string[];
	inlineTags: string[];
	frontmatterTags: string[];
	links: string[];
	attachments: string[];

	title: string;
	pathToRoot: string;
	icon: string;
	encrypted?: boolean;
	description: string;
	author: string;
	coverImageURL: string;
	fullURL: string;
}

import { GiscusOptions } from "./features/giscus";
import { CodeBlockOptions } from "./features/code-block";
import { VercelInsightsOptions } from "./features/vercel-insights";

export class WebsiteOptions {
	/**
	 * The options for the backlinks feature.
	 */
	backlinks: BacklinksOptions;

	/**
	 * The options for the tags feature.
	 */
	tags: TagsOptions;

	/**
	 * The options for the aliases feature.
	 */
	alias: AliasesOptions;

	/**
	 * The options for the properties feature.
	 */
	properties: PropertiesOptions;

	/**
	 * The options for the file navigation feature.
	 */
	fileNavigation: FileNavigationOptions;

	/**
	 * The options for the search feature.
	 */
	search: SearchOptions;

	/**
	 * The options for the outline feature.
	 */
	outline: OutlineOptions;

	/**
	 * The options for the theme toggle feature.
	 */
	themeToggle: ThemeToggleOptions;

	/**
	 * The options for the graph view feature.
	 */
	graphView: GraphViewOptions;

	/**
	 * The options for the sidebar feature.
	 */
	sidebar: SidebarOptions;

	/**
	 * Custom head content options
	 */
	customHead: CustomHeadOptions;

	/**
	 * Document section options
	 */
	document: DocumentOptions;

	/**
	 * Rss feed options
	 */
	rss: RssOptions;

	/**
	 * The options for the link preview feature.
	 */
	linkPreview: LinkPreviewOptions;

	/**
	 * The options for the giscus feature.
	 */
	giscus: GiscusOptions;

	/**
	 * The options for the copyright feature.
	 */
	copyright: CopyrightOptions;

	/**
	 * The options for the footer links feature.
	 */
	footerLinks: FooterLinksOptions;

	/**
	 * The options for the top navbar feature.
	 */
	navbar: NavbarOptions;

	/**
	 * The options for the code block feature.
	 */
	codeBlock: CodeBlockOptions;

	/**
	 * The options for the Vercel Insights feature.
	 */
	vercelInsights: VercelInsightsOptions;

	/**
	 * The options for the featured homepage feature.
	 */
	featuredHomepage: FeaturedHomepageOptions;

	public static fromJSON(json: string): WebsiteOptions {
		let data = Object.assign(new WebsiteOptions(), JSON.parse(json));
		data.backlinks = Object.assign(new BacklinksOptions(), data.backlinks);
		data.tags = Object.assign(new TagsOptions(), data.tags);
		data.alias = Object.assign(new AliasesOptions(), data.alias);
		data.properties = Object.assign(new PropertiesOptions(), data.properties);
		data.fileNavigation = Object.assign(new FileNavigationOptions(), data.fileNavigation);
		data.search = Object.assign(new SearchOptions(), data.search);
		data.outline = Object.assign(new OutlineOptions(), data.outline);
		data.themeToggle = Object.assign(new ThemeToggleOptions(), data.themeToggle);
		data.graphView = Object.assign(new GraphViewOptions(), data.graphView);
		data.sidebar = Object.assign(new SidebarOptions(), data.sidebar);
		data.customHead = Object.assign(new CustomHeadOptions(), data.customHead);
		data.document = Object.assign(new DocumentOptions(), data.document);
		data.rss = Object.assign(new RssOptions(), data.rss);
		data.linkPreview = Object.assign(new LinkPreviewOptions(), data.linkPreview);
		data.giscus = Object.assign(new GiscusOptions(), data.giscus);
		data.footerLinks = Object.assign(new FooterLinksOptions(), data.footerLinks ?? {});
		data.navbar = Object.assign(new NavbarOptions(), data.navbar ?? {});
		data.copyright = Object.assign(new CopyrightOptions(), data.copyright ?? {});
		data.codeBlock = Object.assign(new CodeBlockOptions(), data.codeBlock ?? {});
		data.vercelInsights = Object.assign(new VercelInsightsOptions(), data.vercelInsights ?? {});
		data.featuredHomepage = Object.assign(new FeaturedHomepageOptions(), data.featuredHomepage ?? {});

		return data;
	}
}

export class WebsiteData {
	ignoreMetadata: boolean = false;
	webpages: { [targetPath: string]: WebpageData } = {};
	fileInfo: { [targetPath: string]: FileData } = {};
	sourceToTarget: { [sourcePath: string]: string } = {};
	attachments: string[] = [];
	shownInTree: string[] = [];
	allFiles: string[] = [];

	siteName: string = "";
	vaultName: string = "";
	createdTime: number = 0;
	modifiedTime: number = 0;
	pluginVersion: string = "";
	/** 插件代码和导出设置的指纹，变化后所有页面都要重新生成 */
	pageFingerprint?: string;
	exportRoot: string = "";
	baseURL: string = "";

	themeName: string = "";
	bodyClasses: string = "";
	hasFavicon: boolean = false;
	featureOptions: WebsiteOptions = new WebsiteOptions();
	exportOptions: any = {}; // Store necessary export options


	public static fromJSON(json: string): WebsiteData {
		let data = Object.assign(new WebsiteData(), JSON.parse(json));
		data.featureOptions = WebsiteOptions.fromJSON(JSON.stringify(data.featureOptions));
		return data;
	}
}

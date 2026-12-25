import { WebpageData, WebsiteData, WebsiteOptions } from "./website-data";

/**
 * site-index.json：访客每次打开网站都要下载的站点索引，只放前端会用到的数据。
 *
 * metadata.json 里大半是增量导出才用的（附件列表、源路径、文件大小、缓存指纹等），只供插件自己读取，网页不再下载它。
 * 前端要用新的字段时，加到 SitePageData 和 toSiteIndex 里。
 */
export type SitePageData = Pick<WebpageData,
	"title" | "type" | "icon" | "aliases" | "inlineTags" | "frontmatterTags" | "links" | "backlinks" | "attachments" |
	"createdTime" | "modifiedTime" | "treeOrder" | "pathToRoot" | "encrypted">;

export type SiteData = Omit<WebsiteData, "webpages" | "fileInfo" | "sourceToTarget"> & {
	webpages: { [targetPath: string]: SitePageData };
	/** 只有单文件导出（数据内嵌在页面里）才有 */
	sourceToTarget?: { [sourcePath: string]: string };
};

const isEmpty = (value: unknown) => value === undefined || value === null || value === "" || value === false || (Array.isArray(value) && value.length == 0);

export function toSiteIndex(data: WebsiteData): string {
	const webpages: { [targetPath: string]: Partial<SitePageData> } = {};
	for (const [path, page] of Object.entries(data.webpages)) {
		// 图谱只显示站内页面，指向附件、外部网址的链接不用带上；同一页面的不同标题只留一条
		const links = [...(page.links ?? []), ...(page.attachments ?? [])].map((link) => link.split(/[?#]/)[0].trim());
		const fields: Partial<SitePageData> = {
			title: page.title,
			type: page.type,
			icon: page.icon,
			aliases: page.aliases,
			inlineTags: page.inlineTags,
			frontmatterTags: page.frontmatterTags,
			links: [...new Set(links)].filter((link) => data.webpages[link]),
			backlinks: page.backlinks,
			createdTime: page.createdTime,
			modifiedTime: page.modifiedTime,
			treeOrder: page.treeOrder,
			encrypted: page.encrypted,
		};
		webpages[path] = Object.fromEntries(Object.entries(fields).filter(([, value]) => !isEmpty(value)));
	}

	// 空列表表示所有页面都在文件树里
	const shownInTree = data.shownInTree.filter((path) => data.webpages[path]);
	const index = {
		siteName: data.siteName,
		bodyClasses: data.bodyClasses,
		featureOptions: data.featureOptions,
		exportOptions: data.exportOptions,
		shownInTree: shownInTree.length == Object.keys(data.webpages).length ? [] : shownInTree,
		webpages,
	};
	// info_* 是设置界面用的说明，前端不读取
	return JSON.stringify(index, (key, value) => key.startsWith("info_") ? undefined : value);
}

/** 补上 toSiteIndex 省略的空值；也能读取旧版导出的 metadata.json */
export function fromSiteIndex(json: string): SiteData {
	const data: SiteData = Object.assign(new WebsiteData(), JSON.parse(json));
	data.featureOptions = WebsiteOptions.fromJSON(JSON.stringify(data.featureOptions));

	for (const [path, page] of Object.entries(data.webpages)) {
		data.webpages[path] = Object.assign({
			title: "", type: "", icon: "", aliases: [], inlineTags: [], frontmatterTags: [], links: [], backlinks: [], attachments: [],
			createdTime: 0, modifiedTime: 0, treeOrder: 0, encrypted: false,
			pathToRoot: path.split("/").slice(1).map(() => "..").join("/") || ".",
		}, page);
	}
	if (data.allFiles.length == 0) data.allFiles = Object.keys(data.webpages);
	return data;
}

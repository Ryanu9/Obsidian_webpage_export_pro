/**
 * 附件卡片：![[工具.zip]] 这类不能直接显示的文件，按类型给出图标、颜色和说明，点击下载。
 * 导出时直接写进页面；旧版本导出的页面由前端换成同样的卡片。
 * 颜色在 obsidian-styles.txt.css 里按 data-type 设置。
 */

interface FileType {
	type: string;
	zh: string;
	en: string;
	extensions: string;
}

// 同一个 type 共用图标和颜色，说明文字可以不同
const FILE_TYPES: FileType[] = [
	{ type: "archive", zh: "压缩包", en: "archive", extensions: "zip rar 7z tar gz tgz bz2 xz zst cab tar.gz tar.bz2 tar.xz tar.zst" },
	{ type: "document", zh: "文档", en: "document", extensions: "doc docx odt rtf wps pages" },
	{ type: "sheet", zh: "表格", en: "spreadsheet", extensions: "xls xlsx xlsm ods csv tsv et numbers" },
	{ type: "slides", zh: "演示文稿", en: "presentation", extensions: "ppt pptx odp dps" },
	{ type: "book", zh: "文档", en: "document", extensions: "pdf chm djvu" },
	{ type: "book", zh: "电子书", en: "e-book", extensions: "epub mobi azw3" },
	{ type: "text", zh: "文本", en: "text", extensions: "txt md rst nfo lst dic" },
	{ type: "text", zh: "日志", en: "log", extensions: "log evtx etl" },
	{ type: "code", zh: "代码", en: "source code", extensions: "py js mjs ts jsx tsx vue php jsp jspx asp aspx sh bash bat cmd ps1 psm1 psd1 vbs c h cc cpp hpp cs java kt go rs rb pl lua swift asm s sql html htm css scss yar yara nse ipynb" },
	{ type: "data", zh: "数据", en: "data", extensions: "json jsonl xml" },
	{ type: "data", zh: "配置", en: "config", extensions: "yaml yml toml ini conf cfg reg env plist properties ovpn rdp" },
	{ type: "app", zh: "程序", en: "program", extensions: "exe msi com scr dll sys so elf bin ko dmg pkg deb rpm apk ipa appimage jar war" },
	{ type: "key", zh: "证书密钥", en: "key", extensions: "pem crt cer der key pub ppk pfx p12 jks keytab ccache kirbi kdbx gpg asc" },
	{ type: "capture", zh: "抓包", en: "packet capture", extensions: "pcap pcapng cap" },
	{ type: "database", zh: "数据库", en: "database", extensions: "db db3 sqlite sqlite3 mdb accdb mdf ldf dit" },
	{ type: "disk", zh: "镜像", en: "image", extensions: "iso img vmdk vhd vhdx ova ovf qcow2 e01 vmem dmp raw" },
	{ type: "diagram", zh: "图表", en: "diagram", extensions: "xmind mm drawio vsd vsdx" },
	{ type: "image", zh: "图片", en: "picture", extensions: "tif tiff heic psd ai ico" },
	{ type: "audio", zh: "音频", en: "audio", extensions: "mp3 wav m4a flac ogg wma ape amr mid" },
	{ type: "video", zh: "视频", en: "video", extensions: "mp4 mkv mov avi webm wmv flv" },
	{ type: "font", zh: "字体", en: "font", extensions: "ttf otf ttc woff woff2 eot" },
];

const typeByExtension = new Map(FILE_TYPES.flatMap((fileType) => fileType.extensions.split(" ").map((extension) => [extension, fileType] as const)));

// 图标来自 Lucide（ISC 许可），和 Obsidian 界面用的是同一套
const FILE_ICONS: { [type: string]: string } = {
	archive: `<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>`,
	document: `<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>`,
	sheet: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 9v12"/><path d="M15 9v12"/>`,
	slides: `<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>`,
	book: `<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>`,
	text: `<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>`,
	code: `<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>`,
	data: `<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>`,
	app: `<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/>`,
	key: `<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>`,
	capture: `<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>`,
	database: `<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>`,
	disk: `<path d="M10 16h.01"/><path d="M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><path d="M21.946 12.013H2.054"/><path d="M6 16h.01"/>`,
	diagram: `<rect x="3" y="3" width="8" height="8" rx="2"/><path d="M7 11v4a2 2 0 0 0 2 2h4"/><rect x="13" y="13" width="8" height="8" rx="2"/>`,
	image: `<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>`,
	audio: `<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`,
	video: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>`,
	font: `<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>`,
	other: `<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>`,
};
const DOWNLOAD_ICON = `<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>`;

const svg = (paths: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

/** @param fileName 附件原来的文件名，用来判断类型，也是下载后的文件名；笔记里写了别名时，显示的是别名 */
function createFileCard(embed: HTMLElement, fileName: string | undefined, lang: string): HTMLElement {
	const doc = embed.ownerDocument;
	const src = embed.getAttribute("src") ?? "";
	const displayName = embed.getAttribute("alt")?.trim() || fileName || src.split("/").pop() || "";
	fileName ||= displayName;

	const extension = fileName.match(/\.(tar\.[a-z0-9]+|[a-z0-9]{1,10})$/i)?.[1].toLowerCase() ?? "";
	const fileType = typeByExtension.get(extension) ?? { type: "other", zh: "文件", en: "file" };
	const typeName = `${extension.toUpperCase()} ${lang.startsWith("zh") ? fileType.zh : fileType.en}`.trim();
	const size = parseInt(embed.getAttribute("data-file-size") ?? "");

	const card = doc.createElement("a");
	card.className = "file-card";
	card.setAttribute("data-type", fileType.type);
	// src 是没有转义过的路径，文件名里的这几个字符在链接里有特殊含义
	card.setAttribute("href", /^\w+:/.test(src) ? src : src.replace(/[%#?]/g, encodeURIComponent));
	card.setAttribute("download", fileName);

	card.innerHTML = `<span class="file-card-icon">${svg(FILE_ICONS[fileType.type])}</span><span class="file-card-text"><span class="file-card-name"></span><span class="file-card-meta"></span></span><span class="file-card-download">${svg(DOWNLOAD_ICON)}</span>`;
	card.querySelector(".file-card-name")!.textContent = displayName;
	card.querySelector(".file-card-meta")!.textContent = isNaN(size) ? typeName : `${typeName} · ${formatBytes(size)}`;
	return card;
}

function formatBytes(bytes: number): string {
	const units = ["B", "KB", "MB", "GB", "TB"];
	const unit = bytes > 0 ? Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1) : 0;
	return `${parseFloat((bytes / 1024 ** unit).toFixed(2))} ${units[unit]}`;
}

/** 把 Obsidian 的附件嵌入（.file-embed.mod-generic）换成附件卡片。链接修正之后调用，src 已经是导出后的地址 */
export function insertFileCard(embed: HTMLElement, fileName: string | undefined, lang: string) {
	embed.replaceChildren(createFileCard(embed, fileName, lang));
	// 不再套用 Obsidian 给附件嵌入准备的样式
	embed.classList.remove("file-embed", "mod-generic");
	embed.classList.add("file-card-embed");
	// 单文件导出时 src 就是整个附件的内容，链接里已经有一份
	if (embed.getAttribute("src")?.startsWith("data:")) embed.removeAttribute("src");

	// 卡片独占一行，后面紧跟的换行会多出一个空行
	let next = embed.nextSibling;
	while (next?.nodeType == 3 && !next.textContent?.trim()) next = next.nextSibling;
	if (next?.nodeName == "BR") next.remove();
}

/** 旧版本导出的页面：标题 .file-embed-title 被浏览器移到了段落外面，和 .file-embed 按先后顺序一一对应 */
export function upgradeOldFileEmbeds(container: HTMLElement) {
	const embeds = Array.from(container.querySelectorAll<HTMLElement>(".file-embed.mod-generic"));
	const titles = Array.from(container.querySelectorAll<HTMLElement>(".file-embed-title"));
	if (embeds.length != titles.length) return;

	embeds.forEach((embed, index) => {
		titles[index].replaceWith(embed);
		insertFileCard(embed, undefined, document.documentElement.lang);
	});
}

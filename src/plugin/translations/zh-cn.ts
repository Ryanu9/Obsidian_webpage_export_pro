import { i18n } from "./language";

export const language: i18n =
{
	cancel: "取消",
	browse: "浏览",
	pathInputPlaceholder: "输入或浏览路径...",
	exportProgress: {
		remaining: "预计剩余 {0}",
	},
	pathValidations:
	{
		noEmpty: "路径不能为空",
		mustExist: "路径不存在",
		noTilde: "不允许使用带有波浪号 (~) 的主目录",
		noAbsolute: "路径不能是绝对路径",
		noRelative: "路径不能是相对路径",
		noFiles: "路径不能是文件",
		noFolders: "路径不能是文件夹",
		mustHaveExtension: "路径必须包含扩展名: {0}",
	},
	updateAvailable: "有更新可用",
	exportAsHTML: "导出为HTML",
	exportModal:
	{
		title: "导出为HTML",
		exportAsTitle: "将 {0} 导出为HTML",
		moreOptions: "更多选项请查看插件设置页面。",
		openAfterExport: "导出后打开",
		exportButton: "导出",
		filePicker:
		{
			title: "选择导出库中的所有文件",
			selectAll: "全选",
			save: "保存",
			newConfig: "新建配置",
			updateConfig: "更新配置",
			loadConfig: "加载配置",
			configManagement: "配置管理",
			configManagementTitle: "配置管理",
			newConfigTitle: "新建导出配置",
			updateConfigTitle: "更新导出配置",
			loadConfigTitle: "加载导出配置",
			configNamePlaceholder: "输入配置名称...",
			configNameRequired: "配置名称不能为空",
			configSaved: "配置 '{0}' 保存成功",
			configUpdated: "配置 '{0}' 更新成功",
			configLoaded: "配置 '{0}' 加载成功",
			configLoadFailed: "加载配置失败",
			noConfigs: "没有找到已保存的配置",
			selectConfigFirst: "请先选择一个配置",
			deleteConfig: "删除配置",
			deleteConfigConfirm: "确认删除",
			deleteConfigWarning: "确定要删除配置 '{0}' 吗？此操作不可撤销。",
			configDeleted: "配置 '{0}' 已删除",
			saveAsConfigTitle: "保存文件选择",
			saveAsConfigQuestion: "是否要将当前文件选择保存为新配置？",
			yes: "是",
		},
		currentSite:
		{
			noSite: "此路径当前不包含已导出的网站。",
			oldSite: "此路径包含使用不同插件版本创建的导出内容。",
			pathContainsSite: "站点",
			fileCount: "文件数量",
			lastExported: "最后导出时间",
		},
		exportMode: {
			title: "导出模式",
			online: "如果您的文件将通过HTTP服务器在线访问，请使用此选项。",
			local: "这将导出一个包含所有内容的单个（较大）HTML文件。仅适用于离线共享。",
			rawDocuments: "导出普通的HTML文档，带有简单的样式和脚本，但无额外功能。",
		},
		purgeExport: {
			description: "清除站点缓存以重新导出所有文件。",
			clearCache: "清除缓存",
			confirmation: "您确定吗？",
			clearWarning: "此操作将删除站点的元数据（但不会删除所有导出的HTML文件）。\n\n这将强制站点重新导出所有文件。\n\n此外，如果您在再次导出之前更改了选定的导出文件，某些文件可能会保留在文件系统中未使用。\n\n此操作不可撤销。",
		},
	},
	settings:
	{
		title: "HTML导出设置",
		support: "支持该插件的持续开发(赞助的一部分会给到原作者)",
		debug: "将调试信息复制到剪贴板",
		unavailableSetting: "⚠️ 此功能在 {0} 模式下不可用。",
		pageFeatures: {
			title: "页面功能",
			description: "控制导出页面的各种功能。"
		},
		baseFeatures:
		{
			info_selector: "用于定位元素的CSS选择器。功能将相对于该元素放置。",
			info_type: "该功能将放置在该元素之前、之后，还是内部（开头或结尾）。",
			info_displayTitle: "功能上方显示的描述性标题",
			info_featurePlacement: "将此功能放置在页面上的位置（相对于选择器）。",
		},
		document: {
			title: "文档",
			description: "控制文档本身的设置",
			info_allowFoldingLists: "是否允许列表折叠",
			info_allowFoldingHeadings: "是否允许标题折叠",
			info_documentWidth: "文档的宽度",
			info_showCreatedUpdatedTime: "在页面标题下方显示创建和更新时间",
			info_breadcrumbHomePath: "点击面包屑首页元素时跳转到的导出页面路径，例如 index.html。留空则使用导出时生成的默认相对路径。"
		},
		sidebars: {
			title: "侧边栏",
			description: "包含文件导航、大纲、主题切换、图形视图等所有其他功能。",
			info_allowResizing: "是否允许用户调整侧边栏的大小",
			info_allowCollapsing: "是否允许用户折叠侧边栏",
			info_rightDefaultWidth: "右侧边栏的默认宽度",
			info_leftDefaultWidth: "左侧边栏的默认宽度"
		},
		fileNavigation: {
			title: "文件导航",
			description: "显示一个文件树，用于浏览导出的库。",
			info_showCustomIcons: "为树中的每个文件显示一个自定义图标",
			info_showDefaultFolderIcons: "为树中的每个文件夹显示一个默认图标",
			info_showDefaultFileIcons: "为树中的每个文件显示一个默认图标",
			info_defaultFolderIcon: "用于文件夹的图标。使用'lucide//'前缀使用Lucide图标",
			info_defaultFileIcon: "用于文件的图标。使用'lucide//'前缀使用Lucide图标",
			info_defaultMediaIcon: "用于媒体文件的图标。使用'lucide//'前缀使用Lucide图标",
			info_exposeStartingPath: "在页面首次加载时是否显示文件树中的当前文件"
		},
		outline: {
			title: "大纲",
			description: "显示当前文档的标题列表。",
			info_autoCollapseDepth: "自动折叠标题的深度（例如：设为3则3级及以下的标题将折叠，设为100则不折叠）"
		},
		graphView: {
			title: "图形视图",
			description: "显示您的库的可视化交互表示。（注意：此功能仅适用于托管在Web服务器上的导出）",
			info_showOrphanNodes: "显示未连接到任何其他节点的节点。",
			info_showAttachments: "将附件（如图像和PDF）显示为图中的节点。",
			info_allowGlobalGraph: "允许用户查看所有节点的全局图。",
			info_allowExpand: "允许用户将图形视图弹出至全屏显示。",
			info_attractionForce: "链接节点之间的吸引力有多大？吸引力越大，图形将显得越集中。",
			info_linkLength: "节点之间的链接应有多长？链接越短，节点将聚集得更紧密。",
			info_repulsionForce: "节点之间的排斥力有多大？排斥力越大，分离的节点将分散得越远。",
			info_centralForce: "节点被吸引到中心的程度有多大？吸引力越大，图形看起来越密集和呈圆形。",
			info_edgePruning: "超过此阈值长度的边将不会显示，但仍然参与图形计算。这有助于大型复杂图形显得更加有序。悬停在节点上时，仍会显示这些链接。",
			info_minNodeRadius: "最小节点的大小是多少？节点越小，吸引其他节点的力量越小。",
			info_maxNodeRadius: "最大节点的大小是多少？节点大小取决于它们的链接数量。节点越大，吸引其他节点的力量越大。这有助于围绕最重要的节点形成良好的分组。"
		},
		search: {
			title: "搜索栏",
			description: "允许您搜索库，列出匹配的文件和标题。（注意：此功能仅适用于托管在Web服务器上的导出）",
			placeholder: "搜索..."
		},
		linkPreview: {
			title: "链接预览",
			description: "当鼠标悬停在指向其他文档的内部链接上时显示预览。"
		},
		themeToggle: {
			title: "主题切换",
			description: "允许动态切换暗色和亮色主题。"
		},
		customHead: {
			title: "自定义HTML / JS",
			description: "插入一个指定的HTML文件到页面上，可包含自定义JS或CSS。",
			info_sourcePath: "包含的本地HTML文件路径。",
			validationError: "必须是一个指向HTML文件的路径。"
		},
		backlinks: {
			title: "反向链接",
			description: "显示链接到当前文档的所有文档。",
			noBacklinks: "此笔记无任何反向链接"
		},
		tags: {
			title: "标签",
			description: "显示当前打开文档的标签。",
			info_showInlineTags: "在页面顶部显示文档内定义的标签。",
			info_showFrontmatterTags: "在页面顶部显示文档前置区域定义的标签。"
		},
		aliases: {
			title: "别名",
			description: "显示当前文档的别名。"
		},
		navbar: {
			title: "顶部导航栏",
			description: "在页面顶部显示一条水平导航栏。",
			info_height: "导航栏高度（例如 40px、3rem）。",
			info_backgroundColor: "导航栏背景颜色，留空则使用主题默认背景色。",
			info_links: "导航栏中的链接列表，每个包含文本和 URL。",
			info_moveThemeToggleToNavbar: "启用后，将主题切换按钮移动到顶部导航栏的右侧",
		},
		featuredHomepage: {
			title: "精选首页",
			description: "自动收集 YAML 中 featured: true 的笔记，并在首页以精选卡片形式展示。",
			info_featuredProperty: "用于标记精选文章的 YAML 属性名。",
			info_imageProperty: "用于指定卡片封面图的 YAML 属性名；没有该属性时会使用正文第一张图片。",
			info_dateProperty: "用于排序和显示日期的 YAML 属性名。",
			info_categoryProperty: "用于显示分类的 YAML 属性名。",
			info_featuredOrderProperty: "手动排序时读取的 YAML 属性名，数值越小越靠前。",
			info_homepageSourcePath: "作为精选首页模板的 Markdown 文件路径。留空时会自动使用导出路径匹配的页面，或根目录下第一个 index* 页面。",
			info_homepageTargetPath: "精选首页最终导出的 HTML 路径，例如 index.html。指定源 Markdown 后，该文件会导出到这里。",
			validation_homepageSourcePath: "精选首页源文件必须是一个 .md 文件路径。",
			info_subtitle: "精选区块标题下方显示的副标题。",
			info_maxItems: "首页最多显示多少篇精选文章。",
			info_tagLimit: "每张卡片最多显示多少个标签。",
			info_excerptLength: "摘要最大字符数。",
			info_layout: "精选卡片布局样式。",
			info_sortBy: "精选文章排序方式。",
			info_showHeroCard: "在杂志布局中将第一篇文章显示为大卡片。",
			info_showDate: "在卡片中显示日期。",
			info_showTags: "在卡片中显示标签。",
			info_showExcerpt: "在卡片中显示摘要。",
			info_fallbackImagePath: "没有 YAML image 和正文图片时使用的默认封面图路径。",
			info_hideWhenEmpty: "没有精选文章时隐藏整个精选首页区块。",
		},
		footerLinks: {
			title: "底部链接",
			description: "在文章底部显示链接信息。",
			info_links: "底部链接列表，每个链接包含文本和URL",
			info_linkColorDark: "暗色主题下的链接颜色",
			info_linkColorLight: "亮色主题下的链接颜色"
		},
		copyright: {
			title: "版权信息",
			description: "在文章底部显示版权信息。",
			info_copyrightText: "版权信息文本，可使用 {year} 和 {author} 变量",
			info_copyrightTextPlaceholder: "© {year} {author}. All rights reserved.",
			info_author: "作者名称",
			info_authorPlaceholder: "作者姓名",
			info_authorUrl: "作者链接（可选）",
			info_authorUrlPlaceholder: "https://example.com"
		},
		properties: {
			title: "文档属性显示",
			description: "以表格形式显示当前文档的所有属性。",
			info_hideProperties: "要从属性视图中隐藏的属性列表",
			info_showYamlProperties: "是否显示 YAML 属性",
			info_yamlPropertiesDefaultExpanded: "YAML 属性是否默认展开"
		},
		rss: {
			title: "RSS",
			description: "为导出的站点生成RSS源",
			info_siteUrl: "此站点将托管的URL",
			info_siteUrlPlaceholder: "https://example.com/mysite",
			info_authorName: "站点作者的名称"
		},
		styleOptionsSection: {
			title: "样式选项",
			description: "配置导出中包含的样式"
		},
		makeOfflineCompatible: {
			title: "使页面离线兼容",
			description: "下载所有在线资源、图像、脚本，使页面可以离线查看，或者使网站不依赖CDN。"
		},
		includePluginCSS: {
			title: "包含插件的CSS",
			description: "在导出的HTML中包含以下插件的CSS。如果插件功能未正确呈现，请尝试将插件添加到此列表中。避免无必要添加插件，因为更多的CSS会增加页面的加载时间。"
		},
		includeStyleCssIds: {
			title: "包含特定ID的样式",
			description: "在导出的HTML中包含带有以下ID的样式标签的CSS。"
		},
		generalSettingsSection: {
			title: "通用设置",
			description: "控制网站图标和站点元数据等简单设置",
		},
		favicon: {
			title: "网站图标",
			description: "站点的网站图标的本地路径",
		},
		backgroundImage: {
			title: "网站背景图片",
			description: "为网站设置背景图片，支持静态图片和动图（GIF循环播放）。",
			lightSectionLabel: "亮色主题",
			lightUrlLabel: "亮色主题 - 图片URL",
			lightUrlDescription: "亮色主题背景图片的URL地址",
			darkSectionLabel: "暗色主题",
			darkUrlLabel: "暗色主题 - 图片URL",
			darkUrlDescription: "暗色主题背景图片的URL地址",
			blurLabel: "背景模糊度",
			blurDescription: "模糊程度 0-100 像素（0 = 不模糊）",
			opacityLabel: "背景透明度",
			opacityDescription: "背景图片透明度 0-100（0 = 完全透明，100 = 完全不透明）",
		},
		siteName: {
			title: "站点名称",
			description: "库/导出站点的名称",
		},
		iconEmojiStyle: {
			title: "图标表情符号样式",
			description: "用于自定义图标的表情符号样式",
		},
		themeName: {
			title: "主题",
			description: "导出使用的已安装主题",
		},
		exportSettingsSection: {
			title: "导出设置",
			description: "控制更多技术性导出设置，如控制链接的生成方式",
		},
		relativeHeaderLinks: {
			title: "使用相对标题链接",
			description: "为标题使用相对链接而不是绝对链接",
		},
		slugifyPaths: {
			title: "路径别名化",
			description: "使所有路径和文件名符合网络风格（小写，无空格）",
		},
		addPageIcon: {
			title: "添加页面图标",
			description: "在页面标题中添加文件的图标",
		},
		obsidianSettingsSection: {
			title: "Obsidian设置",
			description: "控制插件在Obsidian中的运行方式",
		},
		logLevel: {
			title: "日志级别",
			description: "设置在控制台中显示的日志级别",
		},
		titleProperty: {
			title: "标题属性",
			description: "用作文档标题的属性",
		},
		pageEncryption: {
			title: "页面加密",
			description: "密码保护页面的设置。",
			info_enablePageEncryption: "开启加密文章功能",
			info_defaultEncryptionPassword: "加密文章的默认密码",
			info_masterEncryptionPassword: "加密文章的万能密码（留空则禁用）",
			info_encryptionPromptText: "解锁界面标题",
			info_encryptionDescriptionText: "解锁界面提示",
			info_enableGiscusOnEncryptedPages: "开启加密文章的 Giscus 评论区",
		},
		lockScreen: {
			title: "此内容已加密",
			description: "请输入密码以查看内容",
			unlock: "解锁",
			inputPlaceholder: "请输入密码",
			invalidPassword: "密码错误或数据损坏",
		},
		giscus: {
			title: "Giscus 评论区",
			description: "在页面底部添加基于 GitHub Discussions 的评论系统。",
			info_repo: "GitHub 仓库名 (例如: owner/repo)",
			info_repoId: "仓库 ID",
			info_category: "讨论分类名称",
			info_categoryId: "分类 ID",
			info_mapping: "页面与讨论的映射方式",
			info_strict: "启用严格模式",
			info_reactionsEnabled: "启用表情反应",
			info_emitMetadata: "向讨论发送元数据",
			info_inputPosition: "评论框位置",
			info_script: "将 giscus 脚本标签粘贴到此处，以自动填写下方的字段。",
			info_theme: "评论区主题",
			info_lang: "评论区语言",
			info_loading: "加载方式",
		},
		codeBlock: {
			title: "代码块",
			description: "配置代码块显示选项",
			info_showLineNumbers: "显示代码块行号",
			info_defaultCollapse: "默认折叠代码块（超过阈值的代码块）",
			info_collapseThreshold: "自动折叠的行数阈值（默认：30）",
			info_defaultWrap: "默认启用代码块自动换行",
			info_showBottomExpandButton: "在代码块底部右侧显示展开/收起按钮",
		},
		vercelInsights: {
			title: "Vercel Insights",
			description: "配置 Vercel 分析和速度监控",
			info_enableVercelInsights: "启用 Vercel Web Analytics（跟踪页面浏览和用户交互）",
			info_enableVercelSpeedInsights: "启用 Vercel Speed Insights（监控 Core Web Vitals 和性能指标）",
		},
	},
	codeBlock: {
		copy: "复制",
		copied: "已复制",
		wrap: "自动换行",
		expandCollapse: "展开/收起",
	},
	longImage: {
		expand: "展开长图",
		collapse: "收起长图",
	}
}

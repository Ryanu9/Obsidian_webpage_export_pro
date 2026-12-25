import { i18n } from "./language";

export const language: i18n =
{
	cancel: "Cancel",
	browse: "Browse",
	pathInputPlaceholder: "Type or browse a path...",
	exportProgress: {
		remaining: "About {0} left",
	},
	pathValidations:
	{
		noEmpty: "Path cannot be empty",
		mustExist: "Path does not exist",
		noTilde: "Home directory with tilde (~) is not allowed",
		noAbsolute: "Path cannot be absolute",
		noRelative: "Path cannot be relative",
		noFiles: "Path cannot be a file",
		noFolders: "Path cannot be a directory",
		mustHaveExtension: "Path must have ext: {0}",
	},
	updateAvailable: "Update Available",
	exportAsHTML: "Export as HTML",
	exportModal:
	{
		title: "Export to HTML",
		exportAsTitle: "Export {0} as HTML",
		moreOptions: "More options located on the plugin settings page.",
		openAfterExport: "Open after export",
		exportButton: "Export",
		filePicker:
		{
			title: "Select all files in exported vault",
			selectAll: "Select All",
			save: "Save",
			newConfig: "New Config",
			updateConfig: "Update Config",
			loadConfig: "Load Config",
			configManagement: "Config Management",
			configManagementTitle: "Config Management",
			newConfigTitle: "New Export Configuration",
			updateConfigTitle: "Update Export Configuration",
			loadConfigTitle: "Load Export Configuration",
			configNamePlaceholder: "Enter configuration name...",
			configNameRequired: "Configuration name is required",
			configSaved: "Configuration '{0}' saved successfully",
			configUpdated: "Configuration '{0}' updated successfully",
			configLoaded: "Configuration '{0}' loaded successfully",
			configLoadFailed: "Failed to load configuration",
			noConfigs: "No saved configurations found",
			selectConfigFirst: "Please select a configuration first",
			deleteConfig: "Delete Config",
			deleteConfigConfirm: "Confirm Delete",
			deleteConfigWarning: "Are you sure you want to delete configuration '{0}'? This action cannot be undone.",
			configDeleted: "Configuration '{0}' deleted",
			saveAsConfigTitle: "Save File Selection",
			saveAsConfigQuestion: "Do you want to save the current file selection as a new configuration?",
			yes: "Yes",
		},
		currentSite:
		{
			noSite: "This path currently contains no exported website.",
			oldSite: "This path contains an export created with a different version of the plugin.",
			pathContainsSite: "Site",
			fileCount: "File count",
			lastExported: "Last exported",
		},
		exportMode: {
			title: "Export Mode",
			online: "Use this if your files will be accessed online (via an http server).",
			local: "This will export a single (large) html file containing the whole export. Only use this for offline sharing.",
			rawDocuments: "Export plain html documents with simple style and scripts but no additional features.",
		},
		purgeExport:
		{
			description: "Clear the site cache to re-export all files.",
			clearCache: "Clear Cache",
			confirmation: "Are you sure?",
			clearWarning: "This will delete the site metadata (but not all the exported html).\n\nThis will force the site to re-export all files.\n\nAlso if you change which files are selected for export before exporting again some files may be left on your file system unused.\n\nThis action cannot be undone.",
		},
	},
	settings:
	{
		support: "Support the continued development of this plugin (Part of the sponsorship will be given to the original author).",
		debug: "Copy debug info to clipboard",
		page: {
			searchPlaceholder: "Search settings...",
			noResults: "No matching settings.",
			layoutGroup: "Layout and navigation",
			contentGroup: "Page content",
			homeAndFooterGroup: "Homepage and footer",
			otherGroup: "Other",
			passwordGroup: "Passwords",
			lockScreenGroup: "Unlock screen",
			linksAndFilesGroup: "Links and files",
			propertiesGroup: "Note properties",
			placementGroup: "Position on the page (advanced)",
			linkText: "Text",
			linkUrl: "URL",
			addLink: "Add link",
			removeLink: "Remove link",
			moveUp: "Move up",
			onePerLine: "One per line.",
			showPassword: "Show or hide password",
			invalidNumber: "Enter a number",
			copy: "Copy",
			debugCopied: "Debug info copied to clipboard",
			giscusImported: "Giscus settings filled in from the script",
		},
		unavailableSetting: "⚠️ This feature is not available in {0} mode.",
		pageFeatures: {
			title: "Page Features",
		},
		baseFeatures:
		{
			info_selector: "CSS selector for an element. The feature will be placed relative to this element.",
			info_type: "Will this feature be placed before, after, or inside (at the beggining or end).",
			info_displayTitle: "Descriptive title to show above the feature",
			info_featurePlacement: "Where to place this feature on the page. (Relative to the selector)",
		},
		document: {
			title: "Document",
			description: "Control settings on the document itself",
			info_allowFoldingLists: "Whether or not to allow lists to be folded",
			info_allowFoldingHeadings: "Whether or not to allow headings to be folded",
			info_documentWidth: "The width of the document",
			info_showCreatedUpdatedTime: "Show created and updated time below the page title",
			info_breadcrumbHomePath: "Exported page path opened when clicking the breadcrumb home element, for example index.html. Leave empty to use the generated relative path."
		},
		sidebars: {
			title: "Sidebars",
			description: "Holds all the other features like the file nav, outline, theme toggle, graph view, etc...",
			info_allowResizing: "Whether or not to allow the sidebars to be resized",
			info_allowCollapsing: "Whether or not to allow the sidebars to be collapsed",
			info_rightDefaultWidth: "The default width of the right sidebar",
			info_leftDefaultWidth: "The default width of the left sidebar"
		},
		fileNavigation: {
			title: "File Navigation",
			description: "Shows a file tree used to explore the exported vault.",
			info_showCustomIcons: "Show custom icons for files and folders",
			info_showDefaultFolderIcons: "Show a default icon of a folder for every folder in the tree",
			info_showDefaultFileIcons: "Show a default icon of a file for every file in the tree",
			info_defaultFolderIcon: "The icon to use for folders. Prefix with 'lucide//' to use a Lucide icon",
			info_defaultFileIcon: "The icon to use for files. Prefix with 'lucide//' to use a Lucide icon",
			info_defaultMediaIcon: "The icon to use for media files. Prefix with 'lucide//' to use a Lucide icon",
			info_exposeStartingPath: "Whether or not to show the current file in the file tree when the page is first loaded"
		},
		outline: {
			title: "Outline",
			description: "Shows a list of the open document's headers.",
			info_autoCollapseDepth: "Initial collapse depth (e.g. if 3, level 3 headings and below will be collapsed initially)"
		},
		graphView: {
			title: "Graph View",
			description: "Shows a visual, interactive representation of your vault. (NOTE: this is only available for exports hosted on a web server)",
			info_showOrphanNodes: "Show nodes that are not connected to any other nodes.",
			info_showAttachments: "Show attachments like images and PDFs as nodes in the graph.",
			info_allowGlobalGraph: "Allow the user to view the global graph of all nodes.",
			info_allowExpand: "Allow the user to pop-out the graph view to take up the whole screen",
			info_attractionForce: "How much should linked nodes attract each other? This will make the graph appear more clustered.",
			info_linkLength: "How long should the links between nodes be? The shorter the links the more connected nodes will cluster together.",
			info_repulsionForce: "How much should nodes repel each other? This will make disconnected parts more spread out.",
			info_centralForce: "How much should nodes be attracted to the center? This will make the graph appear more dense and circular.",
			info_edgePruning: "Edges with a length above this threshold will not be rendered, however they will still contribute to the simulation. This can help large tangled graphs look more organised. Hovering over a node will still display these links.",
			info_minNodeRadius: "How small should the smallest nodes be? The smaller a node is the less it will attract other nodes.",
			info_maxNodeRadius: "How large should the largest nodes be? Nodes are sized by how many links they have. The larger a node is the more it will attract other nodes. This can be used to create a good grouping around the most important nodes."
		},
		search: {
			title: "Search Bar",
			description: "Allows you search the vault, listing matching files and headers. (NOTE: this is only available for exports hosted on a web server)",
			placeholder: "Search..."
		},
		linkPreview: {
			title: "Link Previews",
			description: "Show hover previews when you hover over internal links to other documents."
		},
		themeToggle: {
			title: "Theme Toggle",
			description: "Allows you to switch between dark and light theme dynamically."
		},
		customHead: {
			title: "Custom HTML / JS",
			description: "Insert a given .html file onto the page which can include custom JS or CSS",
			info_sourcePath: "The local path to the source .html file which will be included.",
			validationError: "Must be a path to a .html file"
		},
		backlinks: {
			title: "Backlinks",
			description: "Displays all the documents which link to the currently opened document.",
			noBacklinks: "No backlinks for this article"
		},
		tags: {
			title: "Tags",
			description: "Displays the tags for the currently opened document.",
			info_showInlineTags: "Show tags defined inside the document at the top of the page.",
			info_showFrontmatterTags: "Show tags defined in the frontmatter of the document at the top of the page."
		},
		aliases: {
			title: "Aliases",
			description: "Displays the aliases for the currently opened document."
		},
		navbar: {
			title: "Top Navbar",
			description: "Display a horizontal navigation bar at the top of the page.",
			info_height: "Height of the navbar (for example: 40px, 3rem).",
			info_backgroundColor: "Background color of the navbar. Leave empty to use the theme default.",
			info_links: "Navbar links list, each link contains text and URL",
			info_moveThemeToggleToNavbar: "When enabled, move the theme toggle button into the right side of the top navbar",
		},
		featuredHomepage: {
			title: "Featured Homepage",
			description: "Collect notes with featured: true in YAML and render them as polished cards on the homepage.",
			info_featuredProperty: "YAML property used to mark a note as featured.",
			info_imageProperty: "YAML property used as the card cover image; falls back to the first image in the document.",
			info_dateProperty: "YAML property used for card date and date sorting.",
			info_categoryProperty: "YAML property used to display a category label.",
			info_featuredOrderProperty: "YAML property used for manual ordering; lower numbers appear first.",
			info_homepageSourcePath: "Markdown file used as the Featured Homepage template. Leave empty to use the page matching the target path, or the first root index* page.",
			info_homepageTargetPath: "Final exported HTML path for the Featured Homepage, for example index.html. When a source Markdown file is set, it is exported here.",
			validation_homepageSourcePath: "Featured Homepage source must be a .md file path.",
			info_subtitle: "Subtitle shown below the featured section title.",
			info_maxItems: "Maximum number of featured notes to show.",
			info_tagLimit: "Maximum number of tags shown per card.",
			info_excerptLength: "Maximum excerpt length in characters.",
			info_layout: "Featured card layout style.",
			info_sortBy: "How featured notes should be sorted.",
			info_showHeroCard: "Show the first item as a larger hero card in magazine layout.",
			info_showDate: "Show the date on cards.",
			info_showTags: "Show tags on cards.",
			info_showExcerpt: "Show excerpts on cards.",
			info_fallbackImagePath: "Fallback cover image path when neither YAML image nor document image exists.",
			info_hideWhenEmpty: "Hide the whole featured homepage section when no notes are featured.",
		},
		footerLinks: {
			title: "Footer Links",
			description: "Display links at the bottom of articles.",
			info_links: "Footer links list, each link contains text and URL",
			info_linkColorDark: "Link color in dark theme",
			info_linkColorLight: "Link color in light theme"
		},
		copyright: {
			title: "Copyright",
			description: "Display copyright information at the bottom of articles.",
			info_copyrightText: "Copyright text, you can use {year} and {author} variables",
			info_copyrightTextPlaceholder: "© {year} {author}. All rights reserved.",
			info_author: "Author name",
			info_authorPlaceholder: "Author name",
			info_authorUrl: "Author URL (optional)",
			info_authorUrlPlaceholder: "https://example.com"
		},
		properties: {
			title: "Properties",
			description: "Show the properties of the note below the title. Empty properties, values already visible on the page (title, tags, aliases, dates) and properties only used by plugins are left out.",
			info_hideProperties: "A list of properties to hide from the properties view",
			info_showYamlProperties: "Show YAML Properties",
			info_yamlPropertiesDefaultExpanded: "YAML Properties Default Expanded"
		},
		rss: {
			title: "RSS",
			description: "Generate an RSS feed for the exported site",
			info_siteUrl: "The url that this site will be hosted at",
			info_siteUrlPlaceholder: "https://example.com/mysite",
			info_authorName: "The name of the author of the site"
		},
		styleOptionsSection: {
			title: "Style Options",
		},
		makeOfflineCompatible: {
			title: "Make Offline Compatible",
			description: "Download any online assets / images / scripts so the page can be viewed offline. Or so the website does not depend on a CDN."
		},
		includePluginCSS: {
			title: "Include CSS from Plugins",
			description: "Include the CSS from the following plugins in the exported HTML. If plugin features aren't rendering correctly, try adding the plugin to this list. Avoid adding plugins unless you specifically notice a problem, because more CSS will increase the loading time of your page."
		},
		includeStyleCssIds: {
			title: "Include Styles with IDs",
			description: "Include CSS from style tags with the following IDs in the exported HTML"
		},
		generalSettingsSection: {
			title: "General Settings",
		},
		favicon: {
			title: "Favicon image",
			description: "The local path to the favicon for the site",
		},
		backgroundImage: {
			title: "Website Background Image",
			description: "Set a background image for the website. Supports static and animated images (GIF).",
			lightSectionLabel: "Light Theme",
			lightUrlLabel: "Light Theme - Image URL",
			lightUrlDescription: "URL of the background image for light theme",
			darkSectionLabel: "Dark Theme",
			darkUrlLabel: "Dark Theme - Image URL",
			darkUrlDescription: "URL of the background image for dark theme",
			blurLabel: "Background Blur",
			blurDescription: "Blur amount in pixels, 0-100 (0 = no blur)",
			opacityLabel: "Background Opacity",
			opacityDescription: "Background image opacity, 0-100 (0 = fully transparent, 100 = fully opaque)",
		},
		siteName: {
			title: "Site Name",
			description: "The name of the vault / exported site",
		},
		iconEmojiStyle: {
			title: "Icon emoji style",
			description: "The style of emoji to use for custom icons",
		},
		themeName: {
			title: "Theme",
			description: "The installed theme to use for the export",
		},
		exportSettingsSection: {
			title: "Export Settings",
		},
		relativeHeaderLinks: {
			title: "Use Relative Header Links",
			description: "Use relative links for headers instead of absolute links",
		},
		slugifyPaths: {
			title: "Slugify Paths",
			description: "Make all paths and file names web style (lowercase, no spaces)",
		},
		addPageIcon: {
			title: "Add Page Icon",
			description: "Add the file's icon to the page header",
		},
		obsidianSettingsSection: {
			title: "Obsidian Settings",
		},
		logLevel: {
			title: "Log Level",
			description: "Set the level of logging to display in the console",
		},
		titleProperty: {
			title: "Title Property",
			description: "The property to use as the title of the document",
		},
		rssDateProperty: {
			title: "RSS Date Property",
			description: "The property to use as the date in the RSS feed. Notes without it use their modified time.",
		},
		deleteOldFiles: {
			title: "Delete Old Files",
			description: "After an export, delete files from earlier exports that are no longer part of the site. Fonts are kept.",
		},
		pageEncryption: {
			title: "Page Encryption",
			info_enablePageEncryption: "Enable page encryption",
			info_defaultEncryptionPassword: "Default encryption password",
			info_masterEncryptionPassword: "Master password for all encrypted pages (leave empty to disable)",
			info_encryptionPromptText: "Unlock screen title",
			info_encryptionDescriptionText: "Unlock screen description",
			info_enableGiscusOnEncryptedPages: "Enable Giscus comments on encrypted pages",
			desc_enablePageEncryption: "Notes with the property `locked: true` ask for a password when opened.",
			desc_defaultEncryptionPassword: "Used by locked notes that have no `password` property of their own.",
		},
		lockScreen: {
			title: "This content is encrypted",
			description: "Please enter your password to view the content",
			unlock: "Unlock",
			inputPlaceholder: "Enter password",
			invalidPassword: "Incorrect password or corrupted data",
		},
		giscus: {
			title: "Giscus Comments",
			description: "Add a comment system based on GitHub Discussions to the bottom of the page.",
			info_repo: "GitHub repository name (e.g. owner/repo)",
			info_repoId: "Repository ID",
			info_category: "Discussion category name",
			info_categoryId: "Category ID",
			info_mapping: "Page to discussion mapping",
			info_strict: "Enable strict mode",
			info_reactionsEnabled: "Enable reactions",
			info_emitMetadata: "Emit metadata to discussions",
			info_inputPosition: "Input box position",
			info_script: "Paste the giscus script tag here to automatically fill the fields below.",
			info_theme: "Comments theme",
			info_lang: "Comments language",
			info_loading: "Loading method",
		},
		codeBlock: {
			title: "Code Block",
			description: "Configure code block display options",
			info_showLineNumbers: "Show line numbers for code blocks",
			info_defaultCollapse: "Collapse code blocks by default (for blocks longer than threshold)",
			info_collapseThreshold: "Number of lines threshold for auto-collapse (default: 30)",
			info_defaultWrap: "Enable word wrap for code blocks by default",
			info_showBottomExpandButton: "Show expand/collapse button at the bottom right of code blocks",
		},
		vercelInsights: {
			title: "Vercel Insights",
			description: "Configure Vercel Analytics and Speed Insights",
			info_enableVercelInsights: "Enable Vercel Web Analytics (tracks page views and user interactions)",
			info_enableVercelSpeedInsights: "Enable Vercel Speed Insights (monitors Core Web Vitals and performance metrics)",
		},
	},
	codeBlock: {
		copy: "Copy",
		copied: "Copied",
		wrap: "Wrap",
		expandCollapse: "Expand/Collapse",
	},
	longImage: {
		expand: "Expand Image",
		collapse: "Collapse Image",
	}
}

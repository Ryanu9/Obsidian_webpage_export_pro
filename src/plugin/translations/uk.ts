import { i18n } from "./language";

export const language: i18n =
{
	cancel: "Скасувати",
	browse: "Огляд",
	pathInputPlaceholder: "Введіть або оберіть шлях...",
	exportProgress: {
		remaining: "Залишилось приблизно {0}",
	},
	pathValidations:
	{
		noEmpty: "Шлях не може бути порожнім",
		mustExist: "Шлях не існує",
		noTilde: "Домашній каталог з тильдою (~) не дозволяється",
		noAbsolute: "Шлях не може бути абсолютним",
		noRelative: "Шлях не може бути відносним",
		noFiles: "Шлях не може бути файлом",
		noFolders: "Шлях не може бути каталогом",
		mustHaveExtension: "Шлях повинен мати розширення: {0}",
	},
	updateAvailable: "Доступне оновлення",
	exportAsHTML: "Експортувати як HTML",
	exportModal:
	{
		title: "Експортувати в HTML",
		exportAsTitle: "Експортувати {0} як HTML",
		moreOptions: "Більше опцій на сторінці налаштувань плагіна.",
		openAfterExport: "Відкрити після експорту",
		exportButton: "Експортувати",
		filePicker:
		{
			title: "Вибрати всі файли в експортованому сховищі",
			selectAll: "Вибрати все",
			save: "Зберегти",
			newConfig: "Нова конфігурація",
			updateConfig: "Оновити конфігурацію",
			loadConfig: "Завантажити конфігурацію",
			configManagement: "Управління конфігураціями",
			configManagementTitle: "Управління конфігураціями",
			newConfigTitle: "Нова конфігурація експорту",
			updateConfigTitle: "Оновити конфігурацію експорту",
			loadConfigTitle: "Завантажити конфігурацію експорту",
			configNamePlaceholder: "Введіть назву конфігурації...",
			configNameRequired: "Назва конфігурації обов'язкова",
			configSaved: "Конфігурацію '{0}' успішно збережено",
			configUpdated: "Конфігурацію '{0}' успішно оновлено",
			configLoaded: "Конфігурацію '{0}' успішно завантажено",
			configLoadFailed: "Не вдалося завантажити конфігурацію",
			noConfigs: "Збережених конфігурацій не знайдено",
			selectConfigFirst: "Спочатку виберіть конфігурацію",
			deleteConfig: "Видалити конфігурацію",
			deleteConfigConfirm: "Підтвердити видалення",
			deleteConfigWarning: "Ви впевнені, що хочете видалити конфігурацію '{0}'? Цю дію неможливо скасувати.",
			configDeleted: "Конфігурацію '{0}' видалено",
			saveAsConfigTitle: "Зберегти вибір файлів",
			saveAsConfigQuestion: "Чи хочете зберегти поточний вибір файлів як нову конфігурацію?",
			yes: "Так",
		},
		currentSite:
		{
			noSite: "Цей шлях наразі не містить експортованого веб-сайту.",
			oldSite: "Цей шлях містить експорт, створений з іншою версією плагіна.",
			pathContainsSite: "Сайт",
			fileCount: "Кількість файлів",
			lastExported: "Останній експорт",
		},
		exportMode: {
			title: "Режим експорту",
			online: "Використовуйте цей режим, якщо ваші файли будуть доступні онлайн (через http-сервер).",
			local: "Цей режим експортує один (великий) HTML-файл, що містить весь експорт. Використовуйте лише для офлайн-поширення.",
			rawDocuments: "Експортувати прості HTML-документи з базовими стилями та скриптами, але без додаткових функцій.",
		},
		purgeExport: {
			description: "Очистити кеш сайту для повторного експорту всіх файлів.",
			clearCache: "Очистити кеш",
			confirmation: "Ви впевнені?",
			clearWarning: "Це видалить метадані сайту (але не весь експортований HTML).\n\nЦе змусить сайт повторно експортувати всі файли.\n\nТакож, якщо ви зміните вибрані для експорту файли перед повторним експортом, деякі файли можуть залишитися невикористаними у вашій файловій системі.\n\nЦю дію неможливо скасувати.",
		},
	},
	settings:
	{
		support: "Підтримайте подальшу розробку цього плагіна (Частина спонсорської допомоги буде передана оригінальному автору).",
		debug: "Копіювати відлагоджувальну інформацію в буфер обміну",
		page: {
			searchPlaceholder: "Пошук налаштувань...",
			noResults: "Налаштувань не знайдено.",
			layoutGroup: "Макет і навігація",
			contentGroup: "Вміст сторінки",
			homeAndFooterGroup: "Головна сторінка та нижній колонтитул",
			otherGroup: "Інше",
			passwordGroup: "Паролі",
			lockScreenGroup: "Екран розблокування",
			linksAndFilesGroup: "Посилання та файли",
			propertiesGroup: "Властивості нотаток",
			placementGroup: "Розташування на сторінці (додатково)",
			linkText: "Текст",
			linkUrl: "URL",
			addLink: "Додати посилання",
			removeLink: "Видалити посилання",
			moveUp: "Перемістити вгору",
			onePerLine: "По одному на рядок.",
			showPassword: "Показати або приховати пароль",
			invalidNumber: "Введіть число",
			copy: "Копіювати",
			debugCopied: "Інформацію для налагодження скопійовано",
			giscusImported: "Налаштування Giscus заповнено зі скрипту",
		},
		unavailableSetting: "⚠️ Ця функція недоступна в режимі {0}.",
		pageFeatures: {
			title: "Функції сторінки",
		},
		baseFeatures:
		{
			info_selector: "CSS-селектор для елемента. Функція буде розміщена відносно цього елемента.",
			info_type: "Ця функція буде розміщена перед, після чи всередині (на початку або в кінці) елемента.",
			info_displayTitle: "Описовий заголовок для відображення над функцією",
			info_featurePlacement: "Де розмістити цю функцію на сторінці (відносно селектора).",
		},
		document: {
			title: "Документ",
			description: "Керування налаштуваннями самого документа",
			info_allowFoldingLists: "Дозволити чи заборонити згортання списків",
			info_allowFoldingHeadings: "Дозволити чи заборонити згортання заголовків",
			info_documentWidth: "Ширина документа",
			info_showCreatedUpdatedTime: "Показати час створення та оновлення під заголовком сторінки",
			info_breadcrumbHomePath: "Exported page path opened when clicking the breadcrumb home element, for example index.html. Leave empty to use the generated relative path."
		},
		sidebars: {
			title: "Бічні панелі",
			description: "Містить усі інші функції, такі як навігація по файлах, структура, перемикання теми, графічний вигляд тощо.",
			info_allowResizing: "Дозволити чи заборонити зміну розміру бічних панелей",
			info_allowCollapsing: "Дозволити чи заборонити згортання бічних панелей",
			info_rightDefaultWidth: "Стандартна ширина правої бічної панелі",
			info_leftDefaultWidth: "Стандартна ширина лівої бічної панелі"
		},
		fileNavigation: {
			title: "Навігація по файлах",
			description: "Показує дерево файлів для перегляду експортованого сховища.",
			info_showCustomIcons: "Показувати користувацькі іконки для файлів в дереві",
			info_showDefaultFolderIcons: "Показувати стандартну іконку для кожної папки в дереві",
			info_showDefaultFileIcons: "Показувати стандартну іконку для кожного файлу в дереві",
			info_defaultFolderIcon: "Іконка для папок. Використовуйте префікс \"lucide//\" для використання іконки Lucide",
			info_defaultFileIcon: "Іконка для файлів. Використовуйте префікс \"lucide//\" для використання іконки Lucide",
			info_defaultMediaIcon: "Іконка для медіа-файлів. Використовуйте префікс \"lucide//\" для використання іконки Lucide",
			info_exposeStartingPath: "Показувати поточний файл у дереві файлів при першому завантаженні сторінки"
		},
		outline: {
			title: "Структура",
			description: "Показує список заголовків відкритого документа.",
			info_autoCollapseDepth: "Initial collapse depth (e.g. if 3, level 3 headings and below will be collapsed initially)"
		},
		graphView: {
			title: "Графічний вигляд",
			description: "Показує візуальне, інтерактивне представлення вашого сховища. (ПРИМІТКА: доступно лише для експортів, розміщених на веб-сервері)",
			info_showOrphanNodes: "Показувати вузли, не пов'язані з іншими вузлами.",
			info_showAttachments: "Показувати вкладення, такі як зображення та PDF, як вузли в графі.",
			info_allowGlobalGraph: "Дозволити користувачеві переглядати глобальний граф усіх вузлів.",
			info_allowExpand: "Дозволити користувачеві розгортати графічний вигляд на весь екран",
			info_attractionForce: "Наскільки пов'язані вузли повинні притягуватися один до одного? Сильніше притягання зробить граф більш кластеризованим.",
			info_linkLength: "Якої довжини повинні бути зв'язки між вузлами? Коротші зв'язки зблизять пов'язані вузли.",
			info_repulsionForce: "Наскільки вузли повинні відштовхуватися один від одного? Сильніше відштовхування розсіє незв'язані частини.",
			info_centralForce: "Наскільки вузли повинні притягуватися до центру? Сильніше притягання зробить граф щільнішим і круглішим.",
			info_edgePruning: "Зв'язки, довжина яких перевищує цей поріг, не будуть відображатися, але все одно впливатимуть на симуляцію. Це допоможе великим заплутаним графам виглядати організованіше. При наведенні на вузол ці зв'язки все одно будуть відображатися.",
			info_minNodeRadius: "Якого розміру повинні бути найменші вузли? Менші вузли менше притягуватимуть інші вузли.",
			info_maxNodeRadius: "Якого розміру повинні бути найбільші вузли? Розмір вузлів залежить від кількості їхніх зв'язків. Більші вузли сильніше притягуватимуть інші вузли. Це допоможе створити хороше групування навколо найважливіших вузлів."
		}, search: {
			title: "Панель пошуку",
			description: "Дозволяє шукати у сховищі, показуючи відповідні файли та заголовки. (ПРИМІТКА: доступно лише для експортів, розміщених на веб-сервері)",
			placeholder: "Пошук..."
		},
		linkPreview: {
			title: "Попередній перегляд посилань",
			description: "Показувати попередній перегляд при наведенні на внутрішні посилання до інших документів."
		},
		themeToggle: {
			title: "Перемикач теми",
			description: "Дозволяє динамічно перемикатися між темною та світлою темами."
		},
		customHead: {
			title: "Власний HTML / JS",
			description: "Вставити вказаний HTML-файл на сторінку, який може включати користувацький JS або CSS",
			info_sourcePath: "Локальний шлях до HTML-файлу, який буде включено.",
			validationError: "Має бути шлях до HTML-файлу"
		},
		backlinks: {
			title: "Зворотні посилання",
			description: "Показує всі документи, які посилаються на поточний відкритий документ.",
			noBacklinks: "Для цієї статті немає зворотних посилань"
		},
		tags: {
			title: "Теги",
			description: "Показує теги для поточного відкритого документа.",
			info_showInlineTags: "Показувати теги, визначені всередині документа, вгорі сторінки.",
			info_showFrontmatterTags: "Показувати теги, визначені у frontmatter документа, вгорі сторінки."
		},
		aliases: {
			title: "Псевдоніми",
			description: "Показує псевдоніми для поточного відкритого документа."
		},
		navbar: {
			title: "Top Navbar",
			description: "Display a horizontal navigation bar at the top of the page.",
			info_height: "Height of the navbar (for example: 40px, 3rem).",
			info_backgroundColor: "Background color of the navbar. Leave empty to use the theme default.",
			info_links: "Navbar links list, each link contains text and URL",
			info_moveThemeToggleToNavbar: "When enabled, move the theme toggle button into the right side of the top navbar (instead of the right sidebar).",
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
			title: "Посилання в футері",
			description: "Відображати посилання в нижній частині статей.",
			info_links: "Список посилань у футері, кожне посилання містить текст та URL",
			info_linkColorDark: "Колір посилання в темній темі",
			info_linkColorLight: "Колір посилання в світлій темі"
		},
		copyright: {
			title: "Авторське право",
			description: "Відображати інформацію про авторські права в нижній частині статей.",
			info_copyrightText: "Текст авторських прав, ви можете використовувати змінні {year} та {author}",
			info_copyrightTextPlaceholder: "© {year} {author}. All rights reserved.",
			info_author: "Ім'я автора",
			info_authorPlaceholder: "Ім'я автора",
			info_authorUrl: "URL автора (необов'язково)",
			info_authorUrlPlaceholder: "https://example.com"
		},
		properties: {
			title: "Властивості",
			description: "Показує властивості нотатки під заголовком. Порожні властивості, значення, які вже видно на сторінці (заголовок, теги, псевдоніми, дати), і властивості лише для плагінів не показуються.",
			info_hideProperties: "Список властивостей, які слід приховати з перегляду властивостей",
			info_showYamlProperties: "Show YAML Properties",
			info_yamlPropertiesDefaultExpanded: "YAML Properties Default Expanded"
		},
		rss: {
			title: "RSS",
			description: "Генерувати RSS-стрічку для експортованого сайту",
			info_siteUrl: "URL, на якому буде розміщено цей сайт",
			info_siteUrlPlaceholder: "https://example.com/mysite",
			info_authorName: "Ім'я автора сайту"
		},
		styleOptionsSection: {
			title: "Параметри стилю",
		},
		makeOfflineCompatible: {
			title: "Зробити сумісним офлайн",
			description: "Завантажити будь-які онлайн-ресурси / зображення / скрипти, щоб сторінку можна було переглядати офлайн. Або щоб веб-сайт не залежав від CDN."
		},
		includePluginCSS: {
			title: "Включити CSS з плагінів",
			description: "Включити CSS з наступних плагінів в експортований HTML. Якщо функції плагінів не відображаються коректно, спробуйте додати плагін до цього списку. Уникайте додавання плагінів, якщо ви не помітили конкретної проблеми, оскільки більше CSS збільшить час завантаження вашої сторінки."
		},
		includeStyleCssIds: {
			title: "Включити стилі з ID",
			description: "Включити CSS з тегів стилю з такими ID в експортований HTML"
		},
		generalSettingsSection: {
			title: "Загальні налаштування",
		},
		favicon: {
			title: "Зображення Favicon",
			description: "Локальний шлях до favicon для сайту",
		},
		backgroundImage: {
			title: "Фонове зображення сайту",
			description: "Встановіть фонове зображення для сайту. Підтримує статичні та анімовані зображення (GIF).",
			lightSectionLabel: "Світла тема",
			lightUrlLabel: "Світла тема - URL зображення",
			lightUrlDescription: "URL фонового зображення для світлої теми",
			darkSectionLabel: "Темна тема",
			darkUrlLabel: "Темна тема - URL зображення",
			darkUrlDescription: "URL фонового зображення для темної теми",
			blurLabel: "Розмиття фону",
			blurDescription: "Кількість розмиття 0-100 пікселів (0 = без розмиття)",
			opacityLabel: "Прозорість фону",
			opacityDescription: "Прозорість фонового зображення 0-100 (0 = повністю прозоре, 100 = повністю непрозоре)",
		},
		siteName: {
			title: "Назва сайту",
			description: "Назва сховища / експортованого сайту",
		},
		iconEmojiStyle: {
			title: "Стиль іконок-емодзі",
			description: "Стиль емодзі для використання у користувацьких іконках",
		},
		themeName: {
			title: "Тема",
			description: "Встановлена тема для використання при експорті",
		},
		exportSettingsSection: {
			title: "Налаштування експорту",
		},
		relativeHeaderLinks: {
			title: "Використовувати відносні посилання заголовків",
			description: "Використовувати відносні посилання для заголовків замість абсолютних",
		},
		slugifyPaths: {
			title: "Slugify шляхи",
			description: "Зробити всі шляхи та імена файлів у веб-стилі (нижній регістр, без пробілів)",
		},
		addPageIcon: {
			title: "Додати іконку сторінки",
			description: "Додати іконку файлу до заголовка сторінки",
		},
		obsidianSettingsSection: {
			title: "Налаштування Obsidian",
		},
		logLevel: {
			title: "Рівень журналювання",
			description: "Встановити рівень журналювання для відображення в консолі",
		},
		titleProperty: {
			title: "Властивість заголовка",
			description: "Властивість для використання як заголовок документа",
		},
		rssDateProperty: {
			title: "Властивість дати RSS",
			description: "Властивість для використання як дата в RSS-стрічці. Нотатки без неї використовують час зміни.",
		},
		deleteOldFiles: {
			title: "Видаляти старі файли",
			description: "Після експорту видаляти файли попередніх експортів, які більше не є частиною сайту. Шрифти зберігаються.",
		},
		pageEncryption: {
			title: "Шифрування сторінок",
			info_enablePageEncryption: "Увімкнути шифрування сторінок",
			info_defaultEncryptionPassword: "Стандартний пароль шифрування",
			info_masterEncryptionPassword: "Майстер-пароль для всіх зашифрованих сторінок (залиште порожнім, щоб вимкнути)",
			info_encryptionPromptText: "Заголовок екрана розблокування",
			info_encryptionDescriptionText: "Опис екрана розблокування",
			info_enableGiscusOnEncryptedPages: "Увімкнути коментарі Giscus на зашифрованих сторінках",
			desc_enablePageEncryption: "Нотатки з властивістю `locked: true` запитують пароль під час відкриття.",
			desc_defaultEncryptionPassword: "Використовується для заблокованих нотаток без власної властивості `password`.",
		},
		lockScreen: {
			title: "Цей вміст зашифровано",
			description: "Будь ласка, введіть пароль, щоб переглянути вміст",
			unlock: "Розблокувати",
			inputPlaceholder: "Введіть пароль",
			invalidPassword: "Неправильний пароль або пошкоджені дані",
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
			title: "Блок коду",
			description: "Налаштування параметрів відображення блоків коду",
			info_showLineNumbers: "Показувати номери рядків для блоків коду",
			info_defaultCollapse: "Згортати блоки коду за замовчуванням (для блоків довших за поріг)",
			info_collapseThreshold: "Поріг кількості рядків для автоматичного згортання (за замовчуванням: 30)",
			info_defaultWrap: "Увімкнути перенос слів для блоків коду за замовчуванням",
			info_showBottomExpandButton: "Показувати кнопку розгорнути/згорнути внизу праворуч блоків коду",
		},
		vercelInsights: {
			title: "Vercel Insights",
			description: "Налаштування Vercel Analytics та Speed Insights",
			info_enableVercelInsights: "Увімкнути Vercel Web Analytics (відстежує перегляди сторінок та взаємодії користувачів)",
			info_enableVercelSpeedInsights: "Увімкнути Vercel Speed Insights (моніторить Core Web Vitals та метрики продуктивності)",
		},
	},
	codeBlock: {
		copy: "Копіювати",
		copied: "Скопійовано",
		wrap: "Перенос рядків",
		expandCollapse: "Розгорнути/Згорнути",
	},
	longImage: {
		expand: "Розгорнути зображення",
		collapse: "Згорнути зображення",
	}
}

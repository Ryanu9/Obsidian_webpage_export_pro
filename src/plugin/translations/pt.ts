import { i18n } from "./language";

export const language: i18n =
{
	cancel: "Cancelar",
	browse: "Procurar",
	pathInputPlaceholder: "Digite ou procure um caminho...",
	exportProgress: {
		remaining: "Cerca de {0} restantes",
	},
	pathValidations:
	{
		noEmpty: "O caminho não pode estar vazio",
		mustExist: "O caminho não existe",
		noTilde: "Diretório inicial com til (~) não é permitido",
		noAbsolute: "O caminho não pode ser absoluto",
		noRelative: "O caminho não pode ser relativo",
		noFiles: "O caminho não pode ser um arquivo",
		noFolders: "O caminho não pode ser um diretório",
		mustHaveExtension: "O caminho deve ter a extensão: {0}",
	},
	updateAvailable: "Atualização disponível",
	exportAsHTML: "Exportar como HTML",
	exportModal:
	{
		title: "Exportar para HTML",
		exportAsTitle: "Exportar {0} como HTML",
		moreOptions: "Mais opções disponíveis na página de configurações do plugin.",
		openAfterExport: "Abrir após exportar",
		exportButton: "Exportar",
		filePicker:
		{
			title: "Selecionar todos os arquivos no cofre exportado",
			selectAll: "Selecionar tudo",
			save: "Salvar",
			newConfig: "Nova Configuração",
			updateConfig: "Atualizar Configuração",
			loadConfig: "Carregar Configuração",
			configManagement: "Gerenciar Configurações",
			configManagementTitle: "Gerenciar Configurações",
			newConfigTitle: "Nova Configuração de Exportação",
			updateConfigTitle: "Atualizar Configuração de Exportação",
			loadConfigTitle: "Carregar Configuração de Exportação",
			configNamePlaceholder: "Digite o nome da configuração...",
			configNameRequired: "O nome da configuração é obrigatório",
			configSaved: "Configuração '{0}' salva com sucesso",
			configUpdated: "Configuração '{0}' atualizada com sucesso",
			configLoaded: "Configuração '{0}' carregada com sucesso",
			configLoadFailed: "Falha ao carregar configuração",
			noConfigs: "Nenhuma configuração salva encontrada",
			selectConfigFirst: "Por favor, selecione uma configuração primeiro",
			deleteConfig: "Excluir Configuração",
			deleteConfigConfirm: "Confirmar Exclusão",
			deleteConfigWarning: "Tem certeza de que deseja excluir a configuração '{0}'? Esta ação não pode ser desfeita.",
			configDeleted: "Configuração '{0}' excluída",
			saveAsConfigTitle: "Salvar Seleção de Arquivos",
			saveAsConfigQuestion: "Deseja salvar a seleção atual de arquivos como uma nova configuração?",
			yes: "Sim",
		},
		currentSite:
		{
			noSite: "Este caminho não contém um site exportado atualmente.",
			oldSite: "Este caminho contém uma exportação criada com uma versão diferente do plugin.",
			pathContainsSite: "Site",
			fileCount: "Quantidade de arquivos",
			lastExported: "Última exportação",
		},
		exportMode: {
			title: "Modo de Exportação",
			online: "Use este modo se seus arquivos forem acessados online (via servidor http).",
			local: "Este modo exporta um único arquivo HTML (grande) contendo toda a exportação. Use apenas para compartilhamento offline.",
			rawDocuments: "Exportar documentos HTML simples com estilo e scripts básicos, sem recursos adicionais.",
		},
		purgeExport:
		{
			description: "Limpe o cache do site para reexportar todos os arquivos ou exclua o site com todos os seus arquivos.",
			clearCache: "Limpar Cache",
			confirmation: "Tem certeza?",
			clearWarning: "Isso excluirá os metadados do site (mas não todo o HTML exportado).\n\nForçará a reexportação de todos os arquivos.\n\nAlém disso se você alterar os arquivos selecionados antes da próxima exportação, alguns arquivos podem permanecer inutilizados no seu sistema.\n\nEsta ação não pode ser desfeita.",
		},
	},
	settings:
	{
		support: "Apoie o desenvolvimento contínuo deste plugin (Parte do patrocínio será dada ao autor original).",
		debug: "Copiar informações de debug para a área de transferência",
		page: {
			searchPlaceholder: "Pesquisar configurações...",
			noResults: "Nenhuma configuração encontrada.",
			layoutGroup: "Layout e navegação",
			contentGroup: "Conteúdo da página",
			homeAndFooterGroup: "Página inicial e rodapé",
			otherGroup: "Outros",
			passwordGroup: "Senhas",
			lockScreenGroup: "Tela de desbloqueio",
			linksAndFilesGroup: "Links e arquivos",
			propertiesGroup: "Propriedades das notas",
			placementGroup: "Posição na página (avançado)",
			linkText: "Texto",
			linkUrl: "URL",
			addLink: "Adicionar link",
			removeLink: "Remover link",
			moveUp: "Mover para cima",
			onePerLine: "Um por linha.",
			showPassword: "Mostrar ou ocultar senha",
			invalidNumber: "Digite um número",
			copy: "Copiar",
			debugCopied: "Informações de depuração copiadas para a área de transferência",
			giscusImported: "Configurações do Giscus preenchidas a partir do script",
		},
		unavailableSetting: "⚠️ Este recurso não está disponível no modo {0}.",
		pageFeatures: {
			title: "Recursos da Página",
		},
		baseFeatures:
		{
			info_selector: "Seletor CSS de um elemento. O recurso será posicionado em relação a esse elemento.",
			info_type: "Este recurso será colocado antes, depois ou dentro (no início ou final).",
			info_displayTitle: "Título descritivo a ser exibido acima do recurso",
			info_featurePlacement: "Onde posicionar esse recurso na página. (Relativo ao seletor)",
		},
		document: {
			title: "Documento",
			description: "Controle configurações do próprio documento",
			info_allowFoldingLists: "Permitir que listas sejam recolhidas",
			info_allowFoldingHeadings: "Permitir que cabeçalhos sejam recolhidos",
			info_documentWidth: "A largura do documento",
			info_showCreatedUpdatedTime: "Mostrar hora de criação e atualização abaixo do título da página",
			info_breadcrumbHomePath: "Exported page path opened when clicking the breadcrumb home element, for example index.html. Leave empty to use the generated relative path."
		},
		sidebars: {
			title: "Barras Laterais",
			description: "Contém recursos como navegação de arquivos, sumário, alternância de tema, visualização em gráfico etc.",
			info_allowResizing: "Permitir redimensionamento das barras laterais",
			info_allowCollapsing: "Permitir recolher as barras laterais",
			info_rightDefaultWidth: "Largura padrão da barra lateral direita",
			info_leftDefaultWidth: "Largura padrão da barra lateral esquerda"
		},
		fileNavigation: {
			title: "Navegação de Arquivos",
			description: "Exibe uma árvore de arquivos para explorar o cofre exportado.",
			info_showCustomIcons: "Exibir ícones personalizados para arquivos e pastas",
			info_showDefaultFolderIcons: "Mostrar ícone padrão para cada pasta na árvore",
			info_showDefaultFileIcons: "Mostrar ícone padrão para cada arquivo na árvore",
			info_defaultFolderIcon: "Ícone usado para pastas. Prefixe com 'lucide//' para usar um ícone do Lucide",
			info_defaultFileIcon: "Ícone usado para arquivos. Prefixe com 'lucide//' para usar um ícone do Lucide",
			info_defaultMediaIcon: "Ícone usado para arquivos de mídia. Prefixe com 'lucide//' para usar um ícone do Lucide",
			info_exposeStartingPath: "Mostrar o arquivo atual na árvore ao carregar a página"
		},
		outline: {
			title: "Sumário",
			description: "Exibe uma lista de cabeçalhos do documento aberto.",
			info_autoCollapseDepth: "Initial collapse depth (e.g. if 3, level 3 headings and below will be collapsed initially)"
		},
		graphView: {
			title: "Visualização em Gráfico",
			description: "Mostra uma representação interativa do seu cofre. (NOTA: disponível apenas em exportações hospedadas num servidor web)",
			info_showOrphanNodes: "Exibir nós sem conexão com outros",
			info_showAttachments: "Mostrar anexos como imagens e PDFs como nós no gráfico.",
			info_allowGlobalGraph: "Permitir ao utilizador a visualização do gráfico global para todos os nós",
			info_allowExpand: "Permitir expandir a visualização para tela inteira",
			info_attractionForce: "Com qual força os nós são atraídos uns pelos outros? Isso fará com que o gráfico seja mais compacto.",
			info_linkLength: "Quão longos os links entres os nós devem ser? Quanto mais curtos os links, mais conectados os nós parecerão.",
			info_repulsionForce: "Com qual força os nós são repelidos uns dos outros? Isso fará com que partes desconectadas do gráfico estejam mais espaçadas.",
			info_centralForce: "Com qual intensidade os nós são atraídos para o centro do gráfico? Isso fará com que o gráfico seja mais denso e circular.",
			info_edgePruning: "Arestas com copmrimeto menor que esse limite não serão renderizadas, no entanto, ainda contribuirão para a simulação. Isso pode ser útil para que gráficos enrolados sejam apresentados de forma mais organizada. Passando o mouse sobre um nó mostrará todas as arestas conectadas a ele.",
			info_minNodeRadius: "Quão pequenos os menores nós devem ser? Quando menor um nó, menos atrairá outros nós.",
			info_maxNodeRadius: "Quão grandes os maiores nós devem ser? Nós são escalados proporcionalmente ao número de conexões que têm. Quanto maior um nó, mais atrairá outros nós. Isso pode ser útil para agrupar e destacar nós importantes."
		}, search: {
			title: "Barra de Pesquisa",
			description: "Permite pesquisar no cofre, listando arquivos e cabeçalhos correspondentes. (NOTA: disponível apenas em exportações hospedadas na web)",
			placeholder: "Pesquisar..."
		},
		linkPreview: {
			title: "Pré-visualizações de Links",
			description: "Mostrar pré-visualizações ao passar o mouse sobre links internos para outros documentos."
		},
		themeToggle: {
			title: "Alternar Tema",
			description: "Permite alternar entre tema claro e escuro dinamicamente."
		},
		customHead: {
			title: "HTML / JS Personalizado",
			description: "Insere um arquivo .html que pode conter JS ou CSS personalizados",
			info_sourcePath: "Caminho local do arquivo .html que será incluído.",
			validationError: "Deve ser o caminho de um arquivo .html"
		},
		backlinks: {
			title: "Links de Retorno",
			description: "Mostra os documentos que fazem referência ao documento atual.",
			noBacklinks: "Nenhum link de retorno para este artigo"
		},
		tags: {
			title: "Tags",
			description: "Exibe as tags do documento aberto.",
			info_showInlineTags: "Mostrar tags definidas dentro do conteúdo no topo da página.",
			info_showFrontmatterTags: "Mostrar tags definidas no frontmatter no topo da página."
		},
		aliases: {
			title: "Apelidos",
			description: "Exibe os apelidos do documento atual."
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
			title: "Links do Rodapé",
			description: "Exibe links na parte inferior dos artigos.",
			info_links: "Lista de links do rodapé, cada link contém texto e URL",
			info_linkColorDark: "Cor do link no tema escuro",
			info_linkColorLight: "Cor do link no tema claro"
		},
		copyright: {
			title: "Copyright",
			description: "Exibe informações de copyright na parte inferior dos artigos.",
			info_copyrightText: "Texto de copyright, você pode usar as variáveis {year} e {author}",
			info_copyrightTextPlaceholder: "© {year} {author}. All rights reserved.",
			info_author: "Nome do autor",
			info_authorPlaceholder: "Nome do autor",
			info_authorUrl: "URL do autor (opcional)",
			info_authorUrlPlaceholder: "https://example.com"
		},
		properties: {
			title: "Propriedades",
			description: "Mostra as propriedades da nota abaixo do título. Propriedades vazias, valores já visíveis na página (título, tags, aliases, datas) e as usadas apenas por plugins não são listadas.",
			info_hideProperties: "Lista de propriedades a ocultar na visualização",
			info_showYamlProperties: "Show YAML Properties",
			info_yamlPropertiesDefaultExpanded: "YAML Properties Default Expanded"
		},
		rss: {
			title: "RSS",
			description: "Gera um feed RSS para o site exportado",
			info_siteUrl: "URL onde o site será hospedado",
			info_siteUrlPlaceholder: "https://exemplo.com/meusite",
			info_authorName: "Nome do autor do site"
		},
		styleOptionsSection: {
			title: "Opções de Estilo",
		},
		makeOfflineCompatible: {
			title: "Tornar Compatível com Modo Offline",
			description: "Baixar recursos / imagens / scripts online para que a página funcione offline. Ou evitar dependência de CDNs."
		},
		includePluginCSS: {
			title: "Incluir CSS de Plugins",
			description: "Inclui CSS de plugins na exportação do HTML. Se recursos do plugin não renderizarem corretamente, adicione o plugin nessa lista. Evite adicionar plugins sem necessidade, pois isso aumenta o tempo de carregamento da sua página, quanto mais CSS for incluído."
		},
		includeStyleCssIds: {
			title: "Incluir Estilos com IDs",
			description: "Inclui CSS de tags de estilo com os IDs especificados"
		},
		generalSettingsSection: {
			title: "Configurações Gerais",
		},
		favicon: {
			title: "Imagem do Favicon",
			description: "Caminho local da imagem favicon do site",
		},
		backgroundImage: {
			title: "Imagem de Fundo do Site",
			description: "Defina uma imagem de fundo para o site. Suporta imagens estáticas e animadas (GIF).",
			lightSectionLabel: "Tema Claro",
			lightUrlLabel: "Tema Claro - URL da Imagem",
			lightUrlDescription: "URL da imagem de fundo para tema claro",
			darkSectionLabel: "Tema Escuro",
			darkUrlLabel: "Tema Escuro - URL da Imagem",
			darkUrlDescription: "URL da imagem de fundo para tema escuro",
			blurLabel: "Desfoque do Fundo",
			blurDescription: "Quantidade de desfoque 0-100 pixels (0 = sem desfoque)",
			opacityLabel: "Opacidade do Fundo",
			opacityDescription: "Opacidade da imagem de fundo 0-100 (0 = totalmente transparente, 100 = totalmente opaco)",
		},
		siteName: {
			title: "Nome do Site",
			description: "Nome do cofre / site exportado",
		},
		iconEmojiStyle: {
			title: "Estilo de Emoji para Ícones",
			description: "Estilo de emoji usado para ícones personalizados",
		},
		themeName: {
			title: "Tema",
			description: "Tema instalado a ser usado na exportação",
		},
		exportSettingsSection: {
			title: "Configurações de Exportação",
		},
		relativeHeaderLinks: {
			title: "Usar Links Relativos para Cabeçalhos",
			description: "Utiliza links relativos em vez de absolutos para cabeçalhos",
		},
		slugifyPaths: {
			title: "Slugificar Caminhos",
			description: "Transformar caminhos e nomes de arquivos para formato web (minúsculo, sem espaços)",
		},
		addPageIcon: {
			title: "Adicionar Ícone à Página",
			description: "Adiciona o ícone do arquivo ao cabeçalho da página",
		},
		obsidianSettingsSection: {
			title: "Configurações do Obsidian",
		},
		logLevel: {
			title: "Nível de Log",
			description: "Define o nível de detalhamento nos logs do console",
		},
		titleProperty: {
			title: "Propriedade de Título",
			description: "Propriedade a ser usada como título do documento",
		},
		rssDateProperty: {
			title: "Propriedade de Data do RSS",
			description: "Propriedade a ser usada como data no feed RSS. Notas sem ela usam a data de modificação.",
		},
		deleteOldFiles: {
			title: "Excluir Arquivos Antigos",
			description: "Após uma exportação, exclui arquivos de exportações anteriores que não fazem mais parte do site. As fontes são mantidas.",
		},
		pageEncryption: {
			title: "Criptografia de Página",
			info_enablePageEncryption: "Ativar criptografia de página",
			info_defaultEncryptionPassword: "Senha de criptografia padrão",
			info_masterEncryptionPassword: "Senha mestra para todas as páginas criptografadas (deixe vazio para desativar)",
			info_encryptionPromptText: "Título da tela de desbloqueio",
			info_encryptionDescriptionText: "Descrição da tela de desbloqueio",
			info_enableGiscusOnEncryptedPages: "Ativar comentários do Giscus em páginas criptografadas",
			desc_enablePageEncryption: "Notas com a propriedade `locked: true` pedem uma senha ao serem abertas.",
			desc_defaultEncryptionPassword: "Usada por notas bloqueadas que não têm sua própria propriedade `password`.",
		},
		lockScreen: {
			title: "Este conteúdo está criptografado",
			description: "Por favor, insira sua senha para ver o conteúdo",
			unlock: "Desbloquear",
			inputPlaceholder: "Insira a senha",
			invalidPassword: "Senha incorreta ou dados corrompidos",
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
			title: "Bloco de código",
			description: "Configurar opções de exibição de blocos de código",
			info_showLineNumbers: "Mostrar números de linha para blocos de código",
			info_defaultCollapse: "Recolher blocos de código por padrão (para blocos maiores que o limite)",
			info_collapseThreshold: "Limite de número de linhas para recolhimento automático (padrão: 30)",
			info_defaultWrap: "Habilitar quebra de linha para blocos de código por padrão",
			info_showBottomExpandButton: "Mostrar botão expandir/recolher no canto inferior direito dos blocos de código",
		},
		vercelInsights: {
			title: "Vercel Insights",
			description: "Configurar Vercel Analytics e Speed Insights",
			info_enableVercelInsights: "Habilitar Vercel Web Analytics (rastreia visualizações de página e interações do usuário)",
			info_enableVercelSpeedInsights: "Habilitar Vercel Speed Insights (monitora Core Web Vitals e métricas de desempenho)",
		},
	},
	codeBlock: {
		copy: "Copiar",
		copied: "Copiado",
		wrap: "Quebra de linha",
		expandCollapse: "Expandir/Recolher",
	},
	longImage: {
		expand: "Expandir imagem",
		collapse: "Recolher imagem",
	}
}

import { DocumentType } from "src/shared/website-data";
import { SitePageData } from "src/shared/site-index";
import {
    createYamlProperties,
    getDisplayedTags,
    insertYamlProperties,
    yamlPropertiesCollapseIcon,
    yamlPropertiesExpandIcon,
    yamlPropertiesStyles,
    YAML_PROPERTIES_STYLE_ID,
} from "src/shared/page-meta";

export class YamlProperties {
    private static delegationInitialized = false;

    constructor() { }

    public parseAndDisplayYamlProperties(documentData: SitePageData, container: HTMLElement): void {
        YamlProperties.initDelegation();

        // 新版导出已在页面里生成了属性栏，交互由事件委托处理，这里不用再生成
        if (container.querySelector('.yaml-properties-container')) return;

        const { properties, tags, alias, document: documentOptions } = ObsidianSite.metadata.featureOptions;
        const isNote = documentData?.type == DocumentType.Markdown;
        const showTimes = documentOptions?.showCreatedUpdatedTime;
        const yamlContainer = createYamlProperties(document, container, properties, {
            tags: isNote && tags?.enabled ? getDisplayedTags(tags, documentData.inlineTags, documentData.frontmatterTags) : undefined,
            aliases: isNote && alias?.enabled ? documentData.aliases : undefined,
            createdTime: showTimes ? documentData?.createdTime : undefined,
            modifiedTime: showTimes ? documentData?.modifiedTime : undefined,
        });
        if (!yamlContainer) return;

        this.injectStyles();
        insertYamlProperties(container, yamlContainer);
    }

    /**
     * 展开/收起和点击列表项搜索用事件委托处理，导出时生成的静态属性栏和运行时生成的都适用
     */
    private static initDelegation() {
        if (this.delegationInitialized) return;
        this.delegationInitialized = true;

        document.addEventListener('click', (event) => {
            const target = event.target as HTMLElement | null;

            const listItem = target?.closest('.yaml-properties-container .property-list-item') as HTMLElement | null;
            if (listItem) {
                event.preventDefault();
                event.stopPropagation();
                (window as any).ObsidianSite.search?.searchParseFilters('"' + (listItem.textContent ?? '') + '"');
                return;
            }

            const header = target?.closest('.yaml-properties-header') as HTMLElement | null;
            const content = header?.parentElement?.querySelector(':scope > .yaml-properties-content') as HTMLElement | null;
            if (!header || !content) return;

            const isVisible = content.style.display === 'block';
            content.style.display = isVisible ? 'none' : 'block';
            const toggleButton = header.querySelector('.yaml-properties-toggle');
            if (toggleButton) toggleButton.innerHTML = isVisible ? yamlPropertiesExpandIcon : yamlPropertiesCollapseIcon;
        });
    }

    private injectStyles() {
        if (document.getElementById(YAML_PROPERTIES_STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = YAML_PROPERTIES_STYLE_ID;
        style.textContent = yamlPropertiesStyles;
        document.head.appendChild(style);
    }
}

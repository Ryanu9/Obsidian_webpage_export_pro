import { DynamicInsertedFeature } from "src/shared/dynamic-inserted-feature";
import { InsertedFeatureOptions } from "src/shared/features/feature-options-base";
import { fillTags } from "src/shared/page-meta";
import { LinkHandler } from "./links";

interface TagsDependencies {
	tags: string[];
}

export class Tags extends DynamicInsertedFeature<
	InsertedFeatureOptions,
	TagsDependencies
> {
	constructor(tags: string[], existingElement?: HTMLElement) {
		super(ObsidianSite.metadata.featureOptions.tags, { tags }, existingElement);
	}

	protected generateContent(container: HTMLElement) {
		const deps = this.getDependencies();

		fillTags(container, deps.tags);
		LinkHandler.initializeLinks(container);
	}
}

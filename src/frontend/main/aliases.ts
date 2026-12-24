import { DynamicInsertedFeature } from "src/shared/dynamic-inserted-feature";
import { AliasesOptions } from "src/shared/features/aliases";
import { fillAliases } from "src/shared/page-meta";

interface AliasesData {
	aliases: string[];
}

export class Aliases extends DynamicInsertedFeature<AliasesOptions, AliasesData> {
	constructor(aliases: string[], existingElement?: HTMLElement) {
		super(ObsidianSite.metadata.featureOptions.alias, {
			aliases,
		}, existingElement);
	}

	protected generateContent(container: HTMLDivElement) {
		const deps = this.getDependencies();

		fillAliases(container, deps.aliases);

		return container;
	}
}

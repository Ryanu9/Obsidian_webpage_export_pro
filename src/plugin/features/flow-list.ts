import { FeatureGenerator } from "./feature-generator";


export class FlowList implements FeatureGenerator
{
	containerEl: HTMLElement;
	flowListEl: HTMLElement;

	async generate(container?: HTMLElement): Promise<HTMLElement>
	{
		this.containerEl = container ?? document.body;
		this.flowListEl = this.containerEl.createDiv({ cls: 'flow-list' });
		return this.flowListEl;
	}

	addItem(name: string, value: boolean, onChange: (value: boolean) => void): HTMLElement {
		const item = this.flowListEl.createDiv({ cls: 'flow-item' });
		const checkbox = item.createEl('input', { type: 'checkbox' });
		checkbox.checked = value;

		item.addEventListener('click', (evt) => 
		{
			checkbox.checked = !checkbox.checked;
			onChange(checkbox.checked);
		});

		// override the default checkbox behavior
		checkbox.onclick = (evt) =>
		{
			checkbox.checked = !checkbox.checked;
		}

		const label = item.createDiv({ cls: 'flow-label' });
		label.setText(name);

		return item;
	}

}

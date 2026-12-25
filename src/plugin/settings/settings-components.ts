import { ColorComponent, Modal, Setting, TextComponent, setIcon } from "obsidian";
import { Settings, SettingsPage } from "./settings";
import { Path } from "src/plugin/utils/path";
import { FileDialogs } from "src/plugin/utils/file-dialogs";
import { FeatureOptions, FeatureSettingInfo } from "src/shared/features/feature-options-base";
import { i18n } from "../translations/language";

// #region Layout

/** 一组设置：可选的小标题，加上装设置行的容器。结构和 Obsidian 自带设置页相同，新版 Obsidian 会显示成卡片 */
export function createGroup(container: HTMLElement, name: string = "", desc: string = ""): HTMLElement {
	const group = container.createDiv({ cls: "setting-group" });
	if (name != "") createRow(group, name, desc).setHeading();
	return group.createDiv({ cls: "setting-items" });
}

export function createRow(container: HTMLElement, name: string, desc: string = ""): Setting {
	const setting = new Setting(container);
	if (name != "") setting.setName(name);
	if (desc != "") setting.setDesc(desc);
	return setting;
}

/** 控件需要整行宽度的设置行：说明在上，控件在下 */
export function createWideRow(container: HTMLElement, name: string, desc: string = ""): Setting {
	return createRow(container, name, desc).setClass("html-export-wide-row");
}

/** 错误提示显示在设置行的说明下面；没有名称和说明的行（如导出弹窗里的路径框）显示在行的下方。内容为空时不占位置 */
function createError(setting: Setting): HTMLElement {
	const hasInfo = setting.nameEl.textContent != "" || setting.descEl.textContent != "";
	const error = createDiv({ cls: "html-export-setting-error" });
	if (hasInfo) setting.infoEl.appendChild(error);
	else setting.settingEl.after(error);
	return error;
}

// #endregion

// #region Inputs

export function createToggle(container: HTMLElement, name: string, get: () => boolean, set: (value: boolean) => void, desc: string = ""): Setting {
	return createRow(container, name, desc).addToggle((toggle) => toggle
		.setValue(get())
		.onChange(async (value) => {
			set(value);
			await SettingsPage.saveSettings();
		}));
}

export function createText(container: HTMLElement, name: string, get: () => string, set: (value: string) => void, desc: string = "", placeholder: string = ""): Setting {
	return createRow(container, name, desc).addText((text) => text
		.setPlaceholder(placeholder)
		.setValue(get())
		.onChange(async (value) => {
			set(value);
			await SettingsPage.saveSettings();
		}));
}

export function createTextArea(container: HTMLElement, name: string, get: () => string, set: (value: string) => void, desc: string = "", placeholder: string = ""): Setting {
	return createWideRow(container, name, desc).addTextArea((text) => text
		.setPlaceholder(placeholder)
		.setValue(get())
		.onChange(async (value) => {
			set(value);
			await SettingsPage.saveSettings();
		}));
}

/** 默认显示成圆点，点眼睛图标切换 */
export function createPassword(container: HTMLElement, name: string, get: () => string, set: (value: string) => void, desc: string = ""): Setting {
	const setting = createText(container, name, get, set, desc);
	const inputEl = (setting.components[0] as TextComponent).inputEl;
	inputEl.type = "password";

	return setting.addExtraButton((button) => button
		.setIcon("eye")
		.setTooltip(i18n.settings.page.showPassword)
		.onClick(() => {
			const hidden = inputEl.type == "password";
			inputEl.type = hidden ? "text" : "password";
			button.setIcon(hidden ? "eye-off" : "eye");
		}));
}

export function createNumber(container: HTMLElement, name: string, get: () => number, set: (value: number) => void, desc: string = ""): Setting {
	const setting = createRow(container, name, desc);
	const error = createError(setting);

	return setting.addText((text) => {
		text.inputEl.type = "number";
		text.inputEl.step = "any";
		text.setValue(get().toString())
			.onChange(async (value) => {
				const number = parseFloat(value);
				error.setText(isNaN(number) ? i18n.settings.page.invalidNumber : "");
				if (isNaN(number)) return;
				set(number);
				await SettingsPage.saveSettings();
			});

		// 离开时如果没有填有效的数字，恢复成正在使用的值
		text.inputEl.addEventListener("blur", () => {
			if (!isNaN(parseFloat(text.getValue()))) return;
			text.setValue(get().toString());
			error.setText("");
		});
	});
}

/** 颜色选择器加文本框，两边互相同步。文本框可以留空或填任意 CSS 颜色 */
export function createColor(container: HTMLElement, name: string, get: () => string, set: (value: string) => void, desc: string = "", placeholder: string = ""): Setting {
	const setting = createRow(container, name, desc);
	let picker: ColorComponent;
	let textInput: TextComponent;

	return setting
		.addColorPicker((color) => {
			picker = color;
			color.setValue(get() || placeholder || "#000000");
			color.onChange(async (value) => {
				if (value == get()) return;
				set(value);
				textInput.setValue(value);
				await SettingsPage.saveSettings();
			});
		})
		.addText((text) => {
			textInput = text;
			text.setPlaceholder(placeholder)
				.setValue(get())
				.onChange(async (value) => {
					set(value);
					if (/^#[0-9a-f]{6}$/i.test(value)) picker.setValue(value);
					await SettingsPage.saveSettings();
				});
		});
}

/** labels 是各个值的显示名称，没有的显示 options 里的键 */
export function createDropdown<T extends string | number>(container: HTMLElement, name: string, get: () => T, set: (value: T) => void, options: Record<string, T>, desc: string = "", labels: Record<string, string> = {}): Setting {
	return createRow(container, name, desc).addDropdown((dropdown) => {
		for (const key in options) {
			const value = options[key].toString();
			dropdown.addOption(value, labels[value] ?? key);
		}

		dropdown.setValue(get().toString())
			.onChange(async (value) => {
				// 下拉框只给字符串，这里换回原来的类型
				const option = Object.values(options).find((v) => v.toString() == value);
				if (option === undefined) return;
				set(option);
				await SettingsPage.saveSettings();
			});
	});
}

export function createSlider(container: HTMLElement, name: string, get: () => number, set: (value: number) => void, desc: string = "", min: number = 0, max: number = 1, step: number = 0.01): Setting {
	const setting = createRow(container, name, desc);
	const attr = { min: min.toString(), max: max.toString(), step: step.toString() };
	const slider = setting.controlEl.createEl("input", { type: "range", cls: "html-export-slider", attr });
	const input = setting.controlEl.createEl("input", { type: "number", cls: "html-export-slider-value", attr });
	slider.value = input.value = get().toString();

	// 拖动时只更新数字，松手后才保存，避免每移动一格都写一次文件
	slider.addEventListener("input", () => input.value = slider.value);
	const save = async (value: number) => {
		if (!isNaN(value)) set(Math.max(min, Math.min(max, value)));
		slider.value = input.value = get().toString();
		await SettingsPage.saveSettings();
	};
	slider.addEventListener("change", () => save(parseFloat(slider.value)));
	input.addEventListener("change", () => save(parseFloat(input.value)));

	return setting;
}

export function createVaultMarkdownPathInput(container: HTMLElement, name: string, get: () => string, set: (value: string) => void, desc: string = "", placeholder: string = ""): Setting {
	const setting = createRow(container, name, desc).setClass("html-export-path-row");
	const errorText = createError(setting);
	const suggestionList = setting.controlEl.createEl("datalist");
	suggestionList.id = `vault-markdown-paths-${Date.now()}-${Math.random().toString(36).substring(2)}`;

	const normalize = (value: string) => value.replaceAll("\\", "/").replace(/^\/+/, "").trim();
	const validate = (value: string): string => {
		value = normalize(value);
		if (value == "") return "";
		if (!value.toLowerCase().endsWith(".md")) return i18n.settings.featuredHomepage.validation_homepageSourcePath;
		if (!app.vault.getFileByPath(value)) return i18n.pathValidations.mustExist;
		return "";
	};

	const refreshSuggestions = () => {
		suggestionList.empty();
		const files = app.vault.getMarkdownFiles().map((file) => file.path).sort((a, b) => a.localeCompare(b));
		for (const path of files) {
			suggestionList.createEl("option", { attr: { value: path } });
		}
	};

	const value = normalize(get());
	errorText.setText(validate(value));

	return setting.addText((text) => {
		text.inputEl.setAttribute("list", suggestionList.id);
		text.setPlaceholder(placeholder)
			.setValue(value)
			.onChange(async (rawValue) => {
				const normalizedValue = normalize(rawValue);
				const error = validate(normalizedValue);
				errorText.setText(error);
				if (error == "") {
					set(normalizedValue);
					await SettingsPage.saveSettings();
				}
			});

		text.inputEl.addEventListener("focus", refreshSuggestions);
	});
}

export function createFileInput(container: HTMLElement, get: () => string, set: (value: string) => void,
	options?: { name?: string, description?: string, placeholder?: string, defaultPath?: Path, makeRelativeToVault?: boolean, pickFolder?: boolean, validation?: (path: Path) => { valid: boolean, isEmpty: boolean, error: string }, browseButton?: boolean, onChanged?: (path: Path) => void }): { fileInput: Setting, textInput: TextComponent, browseButton: HTMLElement | undefined } {
	const getSafe = () => new Path(get() ?? "").makePlatformSafe();
	const setSafe = (value: string) => set(new Path(value).makePlatformSafe().path);

	const name = options?.name ?? "";
	const description = options?.description ?? "";
	const placeholder = options?.placeholder ?? "Path to file...";
	const defaultPath = options?.defaultPath ?? Path.vaultPath;
	const makeRelativeToVault = options?.makeRelativeToVault ?? false;
	const pickFolder = options?.pickFolder ?? false;
	const validation = options?.validation ?? ((path) => ({ valid: true, isEmpty: false, error: "" }));
	const browseButton = options?.browseButton ?? true;
	const onChanged = options?.onChanged;

	const fileInput = createRow(container, name, description).setClass("html-export-path-row");
	if (name == "" && description == "") fileInput.infoEl.style.display = "none";

	const errorMessage = createError(fileInput);
	if (!getSafe().isEmpty) {
		errorMessage.setText(validation(getSafe()).error);
	}

	let textEl: TextComponent;
	fileInput.addText((text) => {
		textEl = text;
		text.setPlaceholder(placeholder)
			.setValue(getSafe().path)
			.onChange(async (value) => {
				const path = new Path(value).makePlatformSafe();
				const valid = validation(path);
				errorMessage.setText(valid.error);
				if (valid.valid) {
					errorMessage.setText("");
					setSafe(value.replaceAll("\"", ""));
					await SettingsPage.saveSettings();
				}

				if (onChanged) onChanged(path);
			});
	});

	let browseButtonEl = undefined;
	if (browseButton) {
		fileInput.addButton((button) => {
			browseButtonEl = button.buttonEl;
			button.setButtonText(i18n.browse).onClick(async () => {
				let path = pickFolder ? await FileDialogs.showSelectFolderDialog(defaultPath) : await FileDialogs.showSelectFileDialog(defaultPath);

				if (!path) return;

				if (makeRelativeToVault)
					path = Path.getRelativePathFromVault(path, true);

				path.makePlatformSafe();

				const valid = validation(path);
				errorMessage.setText(valid.error);
				if (valid.valid) {
					setSafe(path.path);
					await SettingsPage.saveSettings();
					textEl.setValue(path.path);
				}

				if (onChanged) onChanged(path);
			});
		});
	}

	return { fileInput: fileInput, textInput: textEl!, browseButton: browseButtonEl };
}

/** 可以增删和排序的链接列表，直接修改传入的数组 */
function createLinkList(container: HTMLElement, name: string, desc: string, links: { text: string, url: string }[]): Setting {
	const lang = i18n.settings.page;
	const setting = createWideRow(container, name, desc);
	const listEl = setting.controlEl;

	const addInput = (row: HTMLElement, link: { text: string, url: string }, key: "text" | "url", label: string) => {
		const input = row.createEl("input", { type: "text", cls: `html-export-link-${key}`, placeholder: label, attr: { "aria-label": label } });
		input.value = link[key] ?? "";
		input.addEventListener("input", async () => {
			link[key] = input.value;
			await SettingsPage.saveSettings();
		});
		return input;
	};

	const addIcon = (row: HTMLElement, icon: string, label: string, onClick: () => void) => {
		const button = row.createDiv({ cls: "clickable-icon", attr: { "aria-label": label } });
		setIcon(button, icon);
		button.addEventListener("click", async () => {
			onClick();
			render();
			await SettingsPage.saveSettings();
		});
		return button;
	};

	const render = () => {
		listEl.empty();
		links.forEach((link, i) => {
			const row = listEl.createDiv({ cls: "html-export-link-row" });
			addInput(row, link, "text", lang.linkText);
			addInput(row, link, "url", lang.linkUrl);
			addIcon(row, "arrow-up", lang.moveUp, () => links.splice(i - 1, 2, link, links[i - 1])).toggleClass("is-hidden", i == 0);
			addIcon(row, "trash-2", lang.removeLink, () => links.splice(i, 1));
		});

		listEl.createEl("button", { text: lang.addLink }).addEventListener("click", async () => {
			links.push({ text: "", url: "" });
			render();
			listEl.querySelector<HTMLInputElement>(".html-export-link-row:last-of-type input")?.focus();
			await SettingsPage.saveSettings();
		});
	};

	render();
	return setting;
}

// #endregion

// #region Features

function getOptionInfo(options: any, key: string): FeatureSettingInfo | undefined {
	const info: FeatureSettingInfo | undefined = options["info_" + key];
	return info && info.show !== false ? info : undefined;
}

function getOptionName(key: string, info: FeatureSettingInfo): string {
	const name = info.name || i18n.settings.optionNames?.[key];
	if (name) return name;

	// convert name from camel case to sentence case
	const words = key.replace(/([A-Z][a-z0-9])/gm, " $1").toLowerCase();
	return words.charAt(0).toUpperCase() + words.substring(1);
}

/** 功能弹窗里所有选项的名称和说明，用于在设置页里搜索 */
function getOptionsText(options: any): string {
	return Object.keys(options)
		.map((key) => ({ key, info: getOptionInfo(options, key) }))
		.map(({ key, info }) => info ? `${getOptionName(key, info)} ${info.description ?? ""}` : "")
		.join(" ");
}

function createOption(container: HTMLElement, options: any, key: string, info: FeatureSettingInfo) {
	const name = getOptionName(key, info);
	const desc = info.description || "";
	const value = options[key];
	const get = () => options[key];
	const set = (v: any) => options[key] = v;

	if (info.dropdownOptions) {
		createDropdown(container, name, get, set, info.dropdownOptions, desc, i18n.settings.optionValues?.[key]);
	} else if (info.vaultMarkdownPath) {
		createVaultMarkdownPathInput(container, name, get, set, desc, info.placeholder);
	} else if (info.fileInputOptions) {
		const { defaultPath, makeRelativeToVault, pickFolder, validation, browseButton, onChanged } = info.fileInputOptions;
		createFileInput(container, get, set, {
			name: name,
			description: desc,
			placeholder: info.placeholder,
			defaultPath: new Path(defaultPath ?? Path.vaultPath.path),
			makeRelativeToVault: makeRelativeToVault,
			pickFolder: pickFolder,
			validation: validation && ((path: Path) => validation(path.path)),
			browseButton: browseButton,
			onChanged: (path: Path) => onChanged?.(path.path),
		});
	} else if (key == "links") {
		createLinkList(container, name, desc, value);
	} else if (Array.isArray(value)) {
		createTextArea(container, name,
			() => get().join("\n"),
			(v) => set(v.split("\n").map((line) => line.trim()).filter((line) => line != "")),
			`${desc} ${i18n.settings.page.onePerLine}`.trim());
	} else if (info.isColor) {
		createColor(container, name, get, set, desc, info.placeholder);
	} else if (info.multiline) {
		createTextArea(container, name, get, set, desc, info.placeholder);
	} else if (typeof value == "boolean") {
		createToggle(container, name, get, set, desc);
	} else if (typeof value == "number") {
		createNumber(container, name, get, set, desc);
	} else if (typeof value == "string") {
		createText(container, name, get, set, desc, info.placeholder);
	}
}

/** 按 info_ 开头的说明，为对象里的每个选项生成一行设置 */
export function generateSettingsFromObject(options: any, container: HTMLElement) {
	for (const key in options) {
		const info = getOptionInfo(options, key);
		// 位置单独放在弹窗底部，见 createFeatureSetting
		if (info && key != "featurePlacement") createOption(container, options, key, info);
	}
}

/** 一个功能：开关，加上打开选项弹窗的齿轮按钮。renderOptions 用来自己生成弹窗内容，不填就逐个列出功能的选项 */
export function createFeatureSetting(container: HTMLElement, name: string, feature: FeatureOptions, desc: string, renderOptions?: (items: HTMLElement) => void) {
	const setting = createRow(container, name, desc);
	setSearchText(setting, getOptionsText(feature));

	const unavailable = feature.unavailable ? i18n.settings.unavailableSetting.format(Settings.exportPreset) : "";
	setting.setDisabled(feature.unavailable);
	setting.setTooltip(unavailable, { delay: 0 });

	if (!feature.alwaysEnabled) {
		setting.addToggle(toggle => {
			toggle.setTooltip(unavailable, { delay: 0 });
			toggle.setDisabled(feature.unavailable);
			toggle.setValue(feature.enabled)
			toggle.onChange((value) => {
				feature.enabled = value;
				SettingsPage.saveSettings();
			});
		});
	}

	// Always add the settings button to maintain consistent spacing
	setting.addExtraButton(button => {
		button.setIcon("settings");

		if (feature.hideSettingsButton) {
			button.extraSettingsEl.addClass("is-hidden");
			return;
		}

		button.setTooltip(unavailable, { delay: 0 });
		button.setDisabled(feature.unavailable);
		button.onClick(() => {
			// create a modal with all the feature's properties as settings
			const modal = new Modal(app);
			modal.contentEl.addClass("webpage-html-settings");
			modal.open();
			modal.setTitle(name);

			const items = createGroup(modal.contentEl);
			if (renderOptions) renderOptions(items);
			else generateSettingsFromObject(feature, items);

			const placement = getOptionInfo(feature, "featurePlacement");
			if (placement) {
				const details = modal.contentEl.createEl("details", { cls: "html-export-placement" });
				details.createEl("summary", { text: i18n.settings.page.placementGroup });
				if (placement.description) details.createDiv({ cls: "setting-item-description", text: placement.description });
				generateSettingsFromObject((feature as any).featurePlacement, createGroup(details));
				details.open = items.childElementCount == 0;
			}
		});
	});
}

// #endregion

// #region Search

const searchTexts = new WeakMap<HTMLElement, string>();

/** 设置行里看不到、但也应该能搜到的文字 */
export function setSearchText(setting: Setting, text: string) {
	searchTexts.set(setting.settingEl, text);
}

/** 只显示含有全部关键词的设置行，隐藏没有结果的分组和面板。返回是否有结果 */
export function filterSettings(panels: HTMLElement[], query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter((word) => word != "");
	let anyVisible = false;

	for (const panel of panels) {
		const panelTitle = panel.querySelector(".html-export-panel-title")?.textContent ?? "";
		let panelVisible = false;

		for (const group of Array.from(panel.querySelectorAll<HTMLElement>(".setting-group"))) {
			const heading = group.querySelector(".setting-item-heading")?.textContent ?? "";
			let groupVisible = false;

			for (const row of Array.from(group.querySelectorAll<HTMLElement>(".setting-items > .setting-item"))) {
				const text = [panelTitle, heading, row.textContent, searchTexts.get(row)].join(" ").toLowerCase();
				const visible = words.every((word) => text.includes(word));
				row.toggle(visible);
				// Obsidian 用这个类去掉分组里第一行上方的分隔线
				row.toggleClass("mod-first", visible && !groupVisible);
				groupVisible ||= visible;
			}

			group.toggle(groupVisible);
			panelVisible ||= groupVisible;
		}

		panel.toggle(panelVisible);
		anyVisible ||= panelVisible;
	}

	return anyVisible;
}

// #endregion

import { TFile } from "obsidian";
import { FileTree, FileTreeItem } from "src/plugin/features/file-tree";
import { TreeItem } from "src/plugin/features/tree";
import { Path } from "src/plugin/utils/path";
import { Website } from "src/plugin/website/website";
import { _MarkdownRendererInternal, MarkdownRendererAPI } from "src/plugin/render-api/render-api";
import { i18n } from "../translations/language";

export class FilePickerTree extends FileTree
{
	public children: FilePickerTreeItem[] = [];
	public selectAllItem: FilePickerTreeItem | undefined;

	public constructor(files: Path[], keepOriginalExtensions: boolean = false, sort = true)
	{
		super(files, keepOriginalExtensions, sort);
		this.renderMarkdownTitles = false;
		this.addCollapseAllButton = false;
	}

	protected override async populateTree(): Promise<void> 
	{
		this.regexBlacklist = this.regexBlacklist.filter((pattern) => pattern.trim() != "");
		// 正则只编译一次（以前每个文件、每条规则都 new RegExp 一次）
		const blacklist = this.regexBlacklist.map((pattern) => new RegExp(pattern));
		const whitelist = this.regexWhitelist.map((pattern) => new RegExp(pattern));
		let filteredFiles = this.files.filter((file) => blacklist.every((regex) => !file.path.match(regex)));
		filteredFiles = filteredFiles.filter((file) => whitelist.every((regex) => file.path.match(regex)));

		// 按父节点缓存子节点，查找同级节点从线性扫描变成一次 Map 查询。
		// 附件文件夹里有几千个文件时，以前的 children.find 是 O(n²)
		const childLookup = new Map<FilePickerTreeItem | FilePickerTree, Map<string, FilePickerTreeItem>>();
		const getChildMap = (node: FilePickerTreeItem | FilePickerTree) =>
		{
			let map = childLookup.get(node);
			if (!map)
			{
				map = new Map();
				childLookup.set(node, map);
			}
			return map;
		};

		for (const file of filteredFiles)
		{
			const pathSections: Path[] = [];

			let parentFile: Path = file.copy;
			while (parentFile != undefined)
			{
				pathSections.push(parentFile);
				// @ts-ignore
				parentFile = parentFile.parent;
			}

			pathSections.reverse();

			let parent: FilePickerTreeItem | FilePickerTree = this;
			for (let i = 0; i < pathSections.length; i++)
			{
				const section = pathSections[i];
				const depth = i+1;
				const isFolder = section.isDirectory;

				// make sure this section hasn't already been added（同一父节点下的子节点深度相同，键只需名称和是否为文件夹）
				const childMap = getChildMap(parent);
				const childKey = (isFolder ? "d:" : "f:") + section.fullName;
				let child = childMap.get(childKey);

				if (child == undefined)
				{
					child = new FilePickerTreeItem(this, parent, depth);
					child.title = section.fullName;
					child.isFolder = isFolder;

					if(child.isFolder) 
					{
						child.dataRef = section.path;
					}
					else 
					{
						const tfile = app.vault.getFileByPath(section.path);
						if (tfile) child.file = tfile;
					}

					parent.children.push(child);
					childMap.set(childKey, child);
				}
				parent = child;
			}
			
			if (parent instanceof FilePickerTreeItem)
			{
				const path = file.copy;
				const tfile = app.vault.getAbstractFileByPath(path.path);

				if (file.isDirectory) path.folderize();
				else 
				{
					parent.originalExtension = path.extensionName;
					if(!this.keepOriginalExtensions && MarkdownRendererAPI.isConvertable(path.extensionName)) path.setExtension("html");
				}

				parent.dataRef = path.path;
				if (tfile)
				{
					parent.title = (await _MarkdownRendererInternal.getTitleForFile(tfile)).title;
				}
			}
		}

		if (this.sort) 
		{
			this.sortAlphabetically();
			this.sortByIsFolder();
		}
	}

	/**
	 * 文件夹默认折叠时，子节点等到第一次展开才生成。打开导出弹窗时只需要生成顶层几项，
	 * 而不是为仓库里的每个文件（几千张截图就是几万个元素）都创建 DOM。
	 * 勾选状态都保存在数据模型里，没生成 DOM 的节点同样可以勾选、读取。
	 */
	protected override async buildTreeRecursive(tree: TreeItem, container: HTMLElement, minDepth: number = 1, closeAllItems: boolean = false): Promise<void>
	{
		const item = tree as FilePickerTreeItem;
		item.minCollapsableDepth = this.minCollapsableDepth;
		await item.insert(container, closeAllItems);
		if (!item.childContainer) return;

		const canExpandLater = item.isCollapsed && item.children.length > 0 && item.depth >= item.minCollapsableDepth;
		if (canExpandLater)
		{
			item.deferredChildren = { minDepth, closeAllItems };
			return;
		}

		await this.renderChildren(item, minDepth, closeAllItems);
	}

	public async renderChildren(item: FilePickerTreeItem, minDepth: number, closeAllItems: boolean): Promise<void>
	{
		if (!item.childContainer) return;
		for (const child of item.children as FilePickerTreeItem[])
		{
			if (child.depth < minDepth) continue;
			await this.buildTreeRecursive(child, item.childContainer, minDepth, closeAllItems);
			// 与 Tree.generateTree 生成后的收尾一致：折叠的节点隐藏其子容器
			if (child.isCollapsed) await child.setCollapse(true, false);
		}
	}

	protected async generateTree(container: HTMLElement): Promise<void>
	{
		await super.generateTree(container);

		// add a select all button at the top
		const selectAllButton = new FilePickerTreeItem(this, this, 0);
		selectAllButton.title = i18n.exportModal.filePicker.selectAll;
		let selectAllEl = await selectAllButton.insert(container);

		// remove all event listeners from the select all button
		const oldItemEl = selectAllEl;
		selectAllEl = selectAllEl.cloneNode(true) as HTMLDivElement;
		const selectAllCheckbox = selectAllEl.querySelector("input") as HTMLInputElement;
		selectAllButton.checkbox = selectAllCheckbox;
		selectAllButton.itemEl = selectAllEl;
		selectAllButton.childContainer = selectAllEl.querySelector(".tree-item-children") as HTMLDivElement;
		selectAllEl.classList.add("select-all");
		
		const treeHeader = container.querySelector(".feature-header");
		treeHeader?.append(selectAllEl);
		oldItemEl.remove();

		const localThis = this;
		function selectAll()
		{
			const checked = selectAllCheckbox.checked;
			selectAllButton.check(!checked);
			localThis.forAllChildren((child) => child.check(!checked, false, true));
		}

		selectAllCheckbox.addEventListener("click", (event) =>
		{
			selectAllCheckbox.checked = !selectAllCheckbox.checked;
			selectAll();
			event.stopPropagation();
		});

		selectAllButton.itemEl.addEventListener("click", () =>
		{
			selectAll();
		});

		this.selectAllItem = selectAllButton;
	}
	
	public getSelectedFiles(): TFile[]
	{
		const selectedFiles: TFile[] = [];
		
		this.forAllChildren((child) =>
		{
			if(child.checked && !child.isFolder) selectedFiles.push(child.file);
		});

		return selectedFiles;
	}

	public getSelectedFilesSavePaths(): string[]
	{
		let selectedFiles: string[] = [];

		if (this.selectAllItem?.checked) 
		{
			selectedFiles = ["all"];
			return selectedFiles;
		}
		
		this.forAllChildren((child) =>
		{
			selectedFiles.push(...child.getSelectedFilesSavePaths());
		}, false);


		return selectedFiles;
	}

	public setSelectedFiles(files: string[])
	{
		// forAllChildren 本身已经递归遍历了所有节点，这里逐个设置时跳过子节点（skipChildren），
		// 否则每个节点又会把自己的整棵子树再勾一遍，深层目录下重复次数成倍增长
		if (files.includes("all"))
		{
			this.selectAllItem?.check(true, false, true);
			this.forAllChildren((child) => child.check(true, false, true));
			return;
		}

		// First, uncheck all items
		this.forAllChildren((child) => child.check(false, false, true));
		this.selectAllItem?.check(false, false, true);

		// Then, check only the specified files（用 Set 查询，避免 文件数 × 已选数 的 includes 扫描）
		const selected = new Set(files);
		this.forAllChildren((child) =>
		{
			if(selected.has(child.dataRef ?? ""))
			{
				child.check(true);
			}
		});

		this.evaluateFolderChecks();
	}

	public forAllChildren(func: (child: FilePickerTreeItem) => void, recursive?: boolean): void {
		super.forAllChildren(func, recursive);
	}

	public evaluateFolderChecks()
	{
		// if all a folder's children are checked, check the folder, otherwise uncheck it
		// 自底向上一次遍历算出结果。以前每个文件夹都在自己的 DOM 子树里 querySelectorAll 一遍，
		// 嵌套文件夹会被反复扫描；而且每次点击复选框都会调用这里
		const evaluate = (item: FilePickerTreeItem): boolean =>
		{
			if (!item.isFolder) return item.checked;

			let allFilesChecked = true;
			for (const child of item.children)
			{
				// 不能短路：子文件夹的勾选状态也要更新
				if (!evaluate(child as FilePickerTreeItem)) allFilesChecked = false;
			}
			if (item.checked != allFilesChecked) item.check(allFilesChecked, false, true);
			return allFilesChecked;
		};
		this.children.forEach((child) => evaluate(child));

		// if all folders are checked, check the select all button, otherwise uncheck it
		if (this.children.reduce((acc, child) => acc && child.checked, true))
		{
			this.selectAllItem?.check(true, false, true);
		}
		else
		{
			this.selectAllItem?.check(false, false, true);
		}
	}
}

export class FilePickerTreeItem extends FileTreeItem
{
	public file: TFile;
	// 子节点延迟生成时，checkbox 在第一次渲染前不存在，勾选状态以 checked 字段为准
	public checkbox: HTMLInputElement | undefined;
	public tree: FilePickerTree;
	public checked: boolean = false;
	/** 子节点尚未生成（等第一次展开时再生成） */
	public deferredChildren: { minDepth: number, closeAllItems: boolean } | undefined = undefined;

	protected override async insertSelf(container: HTMLElement): Promise<HTMLElement>
	{
		const self = await super.insertSelf(container);

		const checkbox = self.createEl("input");
		this.checkbox = checkbox;
		self.prepend(checkbox);
		checkbox.classList.add("file-checkbox");
		checkbox.setAttribute("type", "checkbox");
		// 延迟生成的节点可能在渲染前就被勾选过，按数据模型同步
		checkbox.checked = this.checked;
		checkbox.classList.toggle("checked", this.checked);
		checkbox.addEventListener("click", (event) =>
		{
			event.stopPropagation();

			this.check(checkbox.checked, false);
			this.tree.evaluateFolderChecks();
		});

		const localThis = this;
		self?.addEventListener("click", function(event)
		{
			if(localThis.isFolder) localThis.toggleCollapse();
			else localThis.toggle(true);
		});
		
		return self;
	}

	public check(checked: boolean, evaluate: boolean = false, skipChildren: boolean = false)
	{
		this.checked = checked;
		if (this.checkbox)
		{
			this.checkbox.checked = checked;
			this.checkbox.classList.toggle("checked", checked);
		}
		if (!skipChildren) this.checkAllChildren(checked);
		if(evaluate) this.tree.evaluateFolderChecks();
	}

	public override async setCollapse(collapsed: boolean, animate = true)
	{
		// 第一次展开时才生成子节点
		if (!collapsed && this.deferredChildren)
		{
			const { minDepth, closeAllItems } = this.deferredChildren;
			this.deferredChildren = undefined;
			await this.tree.renderChildren(this, minDepth, closeAllItems);
		}
		await super.setCollapse(collapsed, animate);
	}

	public toggle(evaluate = false)
	{
		this.check(!this.checked, evaluate);
	}

	public checkAllChildren(checked: boolean)
	{
		// forAllChildren 已经递归访问每个后代一次，后代自己不必再勾选子树（以前重复次数随目录深度成倍增长）
		this.forAllChildren((child) => child.check(checked, false, true));
	}

	public forAllChildren(func: (child: FilePickerTreeItem) => void, recursive?: boolean): void 
	{
		super.forAllChildren(func, recursive);
	}

	public getSelectedFilesSavePaths(): string[]
	{
		const selectedFiles: string[] = [];

		if (this.checked) 
		{
			selectedFiles.push(this.dataRef ?? "");
		}
		else if (this.isFolder)
		{
			this.forAllChildren((child) =>
			{
				selectedFiles.push(...child.getSelectedFilesSavePaths());
			}, false);
		}
		
		return selectedFiles;
	}

}

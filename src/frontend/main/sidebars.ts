export class Sidebar
{
	readonly minWidthEm = 15;
	readonly minResizeWidth;
	readonly collapseWidth;

	public containerEl: HTMLElement;
	public contentEl: HTMLElement;
	public topbarEl: HTMLElement;
	public collapseEl: HTMLElement;
	public topbarContentEl: HTMLElement;
	public resizeHandleEl: HTMLElement | undefined;
	
	private _sidebarID: string;
	get sidebarID(): string { return this._sidebarID; }
	private _isLeft: boolean;
	get isLeft(): boolean { return this._isLeft; }
	private _resizing: boolean;
	get resizing(): boolean { return this._resizing; }
	private _resizeCanvasRAF: number | null = null;
	private _collapsed: boolean;
	get collapsed(): boolean { return this._collapsed; }
		set collapsed(collapse: boolean)
	{
		// If the sidebar is already in the target state, do nothing
		// This check is important to prevent infinite loops if sidebars try to close each other repeatedly.
		if (this._collapsed === collapse) {
			return;
		}

		this._collapsed = collapse;	

		const isPhone = ObsidianSite.deviceSize === "phone";
		const isTablet = ObsidianSite.deviceSize === "tablet"; // Tablets also often have floating sidebars
		const isFloating = document.body.classList.contains("floating-sidebars");

		if (!collapse) { // Sidebar is being opened
			if (isPhone || isFloating) {
				// Floating layouts should only show one sidebar at a time.
				if (this.isLeft) {
					if (ObsidianSite.rightSidebar && !ObsidianSite.rightSidebar.collapsed) {
						ObsidianSite.rightSidebar.collapsed = true;
					}
				} else { // This is the right sidebar
					if (ObsidianSite.leftSidebar && !ObsidianSite.leftSidebar.collapsed) {
						ObsidianSite.leftSidebar.collapsed = true;
					}
				}
			}

			// Add body click listener for every floating sidebar layout.
			if (isPhone || isTablet || isFloating) {
				// Ensure listener isn't added multiple times by removing it first (just in case)
				// The bound method this.clickOutsideCollapse is used.
				document.body.removeEventListener("click", this.clickOutsideCollapse);
				document.body.addEventListener("click", this.clickOutsideCollapse);
			}
		} else { // Sidebar is being closed
			// Remove body click listener if it was potentially added for phone or tablet
			document.body.removeEventListener("click", this.clickOutsideCollapse);
		}

		this.containerEl.classList.toggle("is-collapsed", collapse);
		this.updateBodyClass();
	}

	/**
	 * 把展开状态同步到 body 上（left-sidebar-open / right-sidebar-open），供遮罩、目录按钮等样式使用。
	 * 不要在样式里写 body:has(.sidebar:not(.is-collapsed))：目录树折叠也用 is-collapsed 这个类名，
	 * 滚动时目录每展开、收起一次，浏览器都会因此重算整个页面的样式。
	 */
	private updateBodyClass()
	{
		document.body.classList.toggle(`${this.sidebarID}-open`, !this.containerEl.classList.contains("is-collapsed"));
	}

	private _floating: boolean;
	get floating(): boolean { return this._floating; }
	set floating(floating: boolean)
	{
		this._floating = floating;
		this.containerEl.classList.toggle("floating", floating);
	}

	get width(): number
	{
		return this.containerEl.offsetWidth;
	}
	set width(width: number)
	{
		const newWidth = `min(max(${width}px, ${this.minWidthEm}em), 40vw)`;

		if (width < this.collapseWidth)
		{
			this.collapsed = true;
			this.containerEl.style.removeProperty('transition-duration');
		} 
		else 
		{
			this.collapsed = false;
			this.containerEl.style.setProperty('--sidebar-width', newWidth);
			if (width > this.minResizeWidth) this.containerEl.style.transitionDuration = "0s";
		}

		if(ObsidianSite.graphView && !this._resizeCanvasRAF) {
			this._resizeCanvasRAF = requestAnimationFrame(() => {
				this._resizeCanvasRAF = null;
				ObsidianSite.graphView?.graphRenderer?.autoResizeCanvas();
			});
		}
	}

		constructor(container: HTMLElement)
	{
		if (!container.classList.contains("sidebar")) throw new Error("Invalid sidebar container");
		this.containerEl = container;
		this.contentEl = container.querySelector(".leaf-content") as HTMLElement;
		this.topbarEl = container.querySelector(".sidebar-topbar") as HTMLElement;
		this.collapseEl = container.querySelector(".sidebar-collapse-icon") as HTMLElement;
		this.topbarContentEl = container.querySelector(".topbar-content") as HTMLElement;
		this.resizeHandleEl = container.querySelector(".sidebar-handle") as HTMLElement ?? undefined;
		this._isLeft = container.id == "left-sidebar";
		this._sidebarID = container.id;
		this.updateBodyClass();

		if (this.collapseEl) {
			this.collapseEl.addEventListener("click", () =>
			{
				this.collapsed = !this.collapsed;
			});
		}

		// Bind the clickOutsideCollapse method to this instance
		this.clickOutsideCollapse = this.clickOutsideCollapse.bind(this);

		const refEl = this.resizeHandleEl?.parentElement ?? this.containerEl;
		this.minResizeWidth = parseFloat(getComputedStyle(refEl).fontSize) * this.minWidthEm;
		this.collapseWidth = this.minResizeWidth / 4.0;

		this.setupSidebarResize();

		if (this._isLeft) {
			this.setupBottomFade();
		}
	}

	private setupSidebarResize()
	{
		if (!this.resizeHandleEl) return;

		const savedWidth = localStorage.getItem(`${this.sidebarID}-width`);
		if (savedWidth) this.containerEl.style.setProperty('--sidebar-width', savedWidth);

		const localThis = this;
		function resizeMove(e: PointerEvent)
		{
			if (!localThis.resizing) return;
			const distance = localThis.isLeft ? e.clientX : window.innerWidth - e.clientX;
			localThis.width = distance;
		}

		function handleClick(e: PointerEvent) 
		{
			localThis._resizing = true;
			localThis.containerEl.classList.add('is-resizing');
			document.addEventListener('pointermove', resizeMove);
			document.addEventListener('pointerup', function () 
			{
				document.removeEventListener('pointermove', resizeMove);
				const finalWidth = getComputedStyle(localThis.containerEl).getPropertyValue('--sidebar-width');
				localStorage.setItem(`${localThis.sidebarID}-width`, finalWidth);
				localThis.containerEl.classList.remove('is-resizing');
				localThis.containerEl.style.removeProperty('transition-duration');
			});
		}

		this.resizeHandleEl.addEventListener('pointerdown', handleClick);

		// reset sidebar width on double click
		function resetSidebarEvent(e: MouseEvent)
		{
			localThis.resetWidth();
		}

		this.resizeHandleEl.addEventListener('dblclick', resetSidebarEvent);
	}

	public resetWidth()
	{
		this.containerEl.style.removeProperty('transition-duration');
		this.containerEl.style.removeProperty('--sidebar-width');
		localStorage.removeItem(`${this.sidebarID}-width`);

		setTimeout(() =>
		{
			console.log("Resizing canvas");
			if(ObsidianSite.graphView) 
			{
				ObsidianSite.graphView.graphRenderer.autoResizeCanvas();
				ObsidianSite.graphView.graphRenderer.centerCamera();
			}
		}, 500);
	}

	private setupBottomFade()
	{
		const el = this.contentEl;
		if (!el) return;

		let updateFrame: number | null = null;
		const updateNow = () => {
			const overflows = el.scrollHeight > el.clientHeight + 1;
			const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 2;
			el.classList.toggle("has-bottom-fade", overflows && !atBottom);
		};
		const scheduleUpdate = () => {
			if (updateFrame !== null) return;
			updateFrame = requestAnimationFrame(() => {
				updateFrame = null;
				updateNow();
			});
		};

		el.addEventListener("scroll", scheduleUpdate, { passive: true });

		// Re-check whenever the content or layout might change
		const ro = new ResizeObserver(scheduleUpdate);
		ro.observe(el);

		// Also observe mutations (tree expand/collapse)
		const mo = new MutationObserver(scheduleUpdate);
		mo.observe(el, { childList: true, subtree: true });

		// Initial check
		scheduleUpdate();
	}

	private clickOutsideCollapse(event: MouseEvent)
	{
		// If the click target is inside this specific sidebar, do nothing.
		if ((event.target as HTMLElement)?.closest(`#${this.containerEl.id}`)) {
			return;
		}

		// If the click target is inside the mobile topbar, do nothing
		// (the topbar has its own toggle handlers with stopPropagation).
		if ((event.target as HTMLElement)?.closest('#mobile-topbar')) {
			return;
		}

		const isPhone = ObsidianSite.deviceSize === "phone";
		const isTablet = ObsidianSite.deviceSize === "tablet";
		const isFloating = document.body.classList.contains("floating-sidebars");

		// Only collapse if on a floating sidebar layout.
		if (isPhone || isTablet || isFloating) {
			this.collapsed = true; 
			// Setting this.collapsed = true will trigger the setter, 
			// which in turn will remove the event listener from document.body.
		}
	}
}

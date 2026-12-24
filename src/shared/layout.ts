export interface Layout {
	size: "large-screen" | "small screen" | "tablet" | "phone";
	leftCollapsed: boolean;
	rightCollapsed: boolean;
}

/**
 * 按窗口宽度决定三栏的布局，并给 body 加上对应的类名。前端初始化和窗口缩放时调用。
 *
 * 导出时还会用 toString() 写进页面，在正文出现之前就执行：否则窄屏上要等前端脚本初始化，
 * 侧边栏才收起，正文会先被挤成一条、再整页跳一次。
 * 因此函数内不能引用任何外部的变量和函数；执行时中栏和右栏可能还没有解析出来。
 */
export function applyLayout(): Layout {
	const body = document.body;
	const left = document.querySelector("#left-sidebar");
	const right = document.querySelector("#right-sidebar");
	const center = document.querySelector("#center-content") ?? body;

	const toPixels = (length: string, context: Element): number => {
		const ruler = document.createElement("div");
		ruler.style.position = "absolute";
		ruler.style.visibility = "hidden";
		ruler.style.width = length;
		context.appendChild(ruler);
		const pixels = ruler.offsetWidth;
		ruler.remove();
		return pixels;
	};
	// These widths can depend on viewport-sized CSS such as
	// `min(60em, calc(100vw - 2em))`, so they must be recomputed while resizing.
	const cssLength = (value: string | null, fallback: string, context: Element): number =>
		toPixels(value?.trim() || fallback, context) || toPixels(fallback, context);
	const cssVariable = (element: Element, name: string): string => getComputedStyle(element).getPropertyValue(name);

	const docWidth = cssLength(cssVariable(body, "--line-width") || cssVariable(body, "--file-line-width"), "45em", center);
	const leftWidth = left ? cssLength(cssVariable(left, "--sidebar-width"), "20em", left) : 0;
	let rightWidth = 0;
	if (right) rightWidth = cssLength(cssVariable(right, "--sidebar-width"), "20em", right);
	// 两个侧边栏总是同时存在：右栏还没解析出来时，取它即将用上的宽度（访客拖动过的宽度优先）
	else if (left) rightWidth = cssLength(localStorage.getItem("right-sidebar-width") || cssVariable(body, "--sidebar-width-right"), "20em", left);

	// 三栏与视口边缘的外边距（deferred.css 中的 --layout-gutter），断点计算要把左右两侧都算进去，
	// 否则加了外边距后，在临界宽度附近正文会被挤到可读宽度以下
	const layoutGutter = cssLength(cssVariable(body, "--layout-gutter"), "24px", center);
	const width = window.innerWidth;
	const smallScreenLeftColumnGap = Math.min(Math.max(width * 0.008, 4), 10);
	const smallScreenRightColumnGap = smallScreenLeftColumnGap * (4 / 9);
	// Keep both desktop sidebars visible until the markdown reading column itself
	// has shrunk to about 40em. The center leaf only needs to reserve the document's
	// horizontal padding here; its wider max-width gutter can be sacrificed first.
	const centerContentCollapseWidth = Math.min(docWidth, toPixels("40em", center)) + toPixels("3em", center);
	const largeScreenMinWidth = Math.max(centerContentCollapseWidth + leftWidth + rightWidth + layoutGutter * 2, 1025);
	const smallScreenMinWidth = Math.max(
		centerContentCollapseWidth + rightWidth + smallScreenLeftColumnGap + smallScreenRightColumnGap + layoutGutter * 2,
		769
	);

	let size: Layout["size"] = "phone";
	if (width > largeScreenMinWidth) size = "large-screen";
	else if (width > smallScreenMinWidth) size = "small screen";
	else if (width > 481) size = "tablet";

	const floating = size == "tablet" || size == "phone";
	body.classList.toggle("floating-sidebars", floating);
	body.classList.toggle("is-large-screen", size == "large-screen");
	body.classList.toggle("is-small-screen", size == "small screen");
	body.classList.toggle("is-tablet", size == "tablet");
	body.classList.toggle("is-phone", size == "phone");

	return { size, leftCollapsed: floating || width < largeScreenMinWidth, rightCollapsed: floating };
}

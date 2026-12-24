let theme = localStorage.getItem("theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
if (theme == "dark")
{
	document.body.classList.add("theme-dark");
	document.body.classList.remove("theme-light");
}
else
{
	document.body.classList.add("theme-light");
	document.body.classList.remove("theme-dark");
}


// 确定布局时不播放侧边栏的收起动画，前端初始化完成后移除这个类名
document.body.classList.add("no-transition");

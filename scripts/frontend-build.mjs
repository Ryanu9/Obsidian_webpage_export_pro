// 前端打包配置，正式构建（esbuild.config.mjs）和本地预览（preview.mjs）共用

export const frontendBuildOptions = {
  entryPoints: ["src/frontend/main/index.txt.ts"],
  external: ['moment', "src/plugin/*"],
  bundle: true,
  minify: false,
  treeShaking: true,
  platform: 'browser',
  outdir: "src/frontend/dist",
  tsconfig: "tsconfig.frontend.json",
  write: false, // the callers handle the output themselves
};

export function postProcessFrontend(contents) {
  return contents
    // Remove info_ variables
    .replace(/this\.info_[^=]+=\s*(?:[^;{]|{(?:[^}]*{[^}]*})*[^}]*})*;/gm, "")
    // Remove require statements
    .replace(/var .+?__require\(.+?\);/gm, "")
    .replace(/import_.+i18n.+;/gm, "'';");
}

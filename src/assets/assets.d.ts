declare module "*.txt.js" {
    const value: string
    export default value
}

declare module "*.txt.css" {
    const value: string
    export default value
}

declare module "*.svg" {
    const value: string
    export default value
}

declare module "*.txt" {
    const value: string
    export default value
}

// 由 esbuild.config.mjs 在构建时生成：决定页面 HTML 的源码的哈希
declare module "page-code-hash" {
    const value: string
    export default value
}

// binary
declare module "*.wasm" {
    const value: Uint8Array
    export default value
}

declare module "*.png" {
    const value: Uint8Array
    export default value
}

declare module "*.woff2" {
    const value: Uint8Array
    export default value
}

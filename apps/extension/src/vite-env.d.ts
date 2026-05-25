/// <reference types="vite/client" />
/// <reference path="../.wxt/wxt.d.ts" />

declare module '*.css?inline' {
  const css: string;
  export default css;
}

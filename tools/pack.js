// Macアプリを作る（使い方: node tools/pack.js 出力フォルダ）
import("@electron/packager").then(({ packager }) => packager({
  dir: `${__dirname}/..`, out: process.argv[2], overwrite: true, platform: "darwin", arch: "arm64",
  name: "KomeYomi", appBundleId: "com.cookie.komeyomi", appCategoryType: "public.app-category.entertainment",
  appCopyright: "Copyright © 2026 Cookie", icon: `${__dirname}/../build/icon.icns`, asar: true,
  electronVersion: require("../package.json").devDependencies.electron,
  ignore: [/^\/(build|tools|node_modules|out|\.git)/, /^\/(test|make-files)\.js/, /\.(md|dmg)$/, /^\/(LICENSE|package-lock\.json)/]
})).then((r) => console.log(r));

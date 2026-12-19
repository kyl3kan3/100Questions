// Keep Next's deployment trace and the files opened by the PDF renderer in sync.
export const reportFonts = {
  regular: [
    "@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-400-normal.woff2",
    "@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2",
    "@fontsource/noto-emoji/files/noto-emoji-emoji-400-normal.woff2",
    "@fontsource/unifont/files/unifont-latin-400-normal.woff2",
  ],
  bold: [
    "@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-700-normal.woff2",
    "@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2",
    "@fontsource/noto-emoji/files/noto-emoji-emoji-700-normal.woff2",
    "@fontsource/unifont/files/unifont-latin-400-normal.woff2",
  ],
} as const;

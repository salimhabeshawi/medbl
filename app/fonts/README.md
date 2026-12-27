# Fonts kept in the repository

- `NotoSansEthiopic-basic.woff2` and `-extended.woff2`: used by the site through
  `next/font/local`. They are Google's Noto Sans Ethiopic, cut to the weights in
  use (400 to 700). "basic" holds the letters of Amharic (U+1200–139F) and is
  preloaded: 85 KB instead of 199 KB. "extended" holds letters of other
  Ethiopian languages and is downloaded only by pages that contain them.
- The `.ttf` files: used to draw the share images (`lib/og/card.tsx`).

Both families are under the SIL Open Font License; the texts are next to them.

To rebuild the two files from the variable font (`pip install fonttools brotli`):

```
fonttools varLib.instancer NotoSansEthiopic.woff2 wght=400:700 -o a.ttf
pyftsubset a.ttf --unicodes=U+1200-137F,U+1380-1399,U+0020,U+00A0,U+00AB,U+00BB --layout-features='*' --flavor=woff2 --output-file=NotoSansEthiopic-basic.woff2
pyftsubset a.ttf --unicodes=U+2D80-2DDF,U+AB00-AB2F,U+1E7E0-1E7FF --layout-features='*' --flavor=woff2 --output-file=NotoSansEthiopic-extended.woff2
```

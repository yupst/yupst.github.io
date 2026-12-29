# yupst

Makes a one-page website from a short form. Pick a layout, watch the preview, download one HTML file.

**Use it: https://yupst.github.io**

- Three layouts: a full-colour poster, a split page, and a plain letter
- Desktop and phone preview in a sandboxed frame
- The export is one self-contained HTML file with no scripts, tracking or outside files
- Button text switches between black and white to keep at least 4.5:1 contrast on your colour
- Drafts stay in your browser. Nothing is uploaded

## Safety

Everything you type is escaped in the export. Links are limited to `http`, `https` and `mailto`. Pictures must be PNG, JPEG, WebP or GIF. The exported file also carries a content security policy that blocks scripts. The tests try hostile text in every field.

## Limits

- One page, up to 8 points and one picture of up to 1.5 MB
- No forms, menus or custom fonts
- Pictures are not saved with the draft
- You host the file yourself

## Develop

```sh
npm test        # needs Node 20 or later
npm start       # http://localhost:8000
```

`core.js` has no DOM access. `render(details)` returns the HTML.

## License

MIT

# Responsive photos with Jimp
File name, ~/Documents/	next-jimp

The English and Chinese posts share one local photo collection. The browser gets JPEG XL first, AVIF second and a WebP fallback. Jimp runs during development startup and production builds. It needs no Cloudinary credentials.

## Preview on your Mac

Use Node 24 and pnpm 11.15.1. From the project folder run

```sh
cd /Users/paulapplegate/Documents/next-jimp
pnpm install --frozen-lockfile
pnpm dev
```

Open [the English posts](http://localhost:3000/en-US/post) or [the Chinese posts](http://localhost:3000/zh-CN/post). The first run encodes all the photos. A later run reuses the files if the original, settings and package versions match.

## Add a photo

1. Save an original such as `river.jpg` in `public/thumbnails/` for a cover or `src/assets/images/` for an article. Use simple filenames and include the extension in the post.
2. For a cover, add this line to the front matter of a post in `content/en-US/` or `content/zh-CN/`.

   ```yaml
   thumbnail: /thumbnails/river.jpg
   ```

3. To show an article photo at its natural proportions, use the registered MDX component.

   ```mdx
   <JimpPicture src="assets/images/river.jpg" alt="A bend in the Ohio River" />
   ```

   Standard Markdown also works. It uses the existing fixed-height frame and supports a caption.

   ```md
   ![A bend in the Ohio River](/thumbnails/river.jpg 'The Ohio River at sunset')
   ```

4. Run `pnpm images` after changing a picture or its path, or restart `pnpm dev`. Commit the original, the post and the refreshed `src/data/jimp-images.json`. Leave `public/jimp/` out of Git.

The generator scans references in both languages for files under `public/thumbnails/`, `public/images/` and `src/assets/images/`. It caps candidates at 1920 pixels and the original width. A cover large enough for a centered 1200 × 630 crop also produces a JPEG for social cards.

The three Octodex illustrations and the About avatar have local copies under `src/assets/mirrors/`. Their source URLs are recorded in `scripts/images.mjs`. Update those copies manually when the originals change. New external URLs load directly unless you add a local copy and mapping. The tutorial's `error.jpg` example intentionally displays the missing-image placeholder.

## Verify the result

```sh
pnpm images:check
pnpm test:all
pnpm build
pnpm serve
```

Stop the development server before starting the production preview on the same port. The image check decodes every generated file and verifies its format and dimensions. In browser developer tools, look for requests under `/jimp/`. A filename ending in `-1200.jxl` indicates a JPEG XL image 1200 pixels wide.

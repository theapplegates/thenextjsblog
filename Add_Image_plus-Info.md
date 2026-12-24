# Cloudinary responsive images

From this Next.js checkout, run `pnpm install --frozen-lockfile` with Node 24. Use the settings in `.env.example` to configure your existing Cloudinary account in `.env.local`. Keep the API key and secret private.

Run `pnpm images` for the initial upload, then commit `src/data/cloudinary-images.json` with the originals and posts. Development and production builds reuse matching entries without upload credentials. Changed or newly referenced images need credentials locally or in the build environment. `pnpm cloudinary:breakpoints` also scans all referenced images. `pnpm images:check` validates the generated manifest.

Store covers in `public/thumbnails/` and inline originals in `src/assets/images/`. A cover in front matter can be referenced as `thumbnail: '/thumbnails/river.jpg'`. To add the photo to a post body, write:

```mdx
<CloudinaryPicture src="/thumbnails/river.jpg" alt="A bend in the Ohio River" />
```

Standard Markdown image syntax and the existing mirrored illustrations are supported. The uploader requests JPEG-based server breakpoints and reuses the widths for JXL, AVIF and JPEG. Candidates are capped at the original width and 1920 pixels, with smaller caps for the avatar and mirrored examples. Browser requests go directly to Cloudinary. Large covers have a separate JPEG social preview.

After the first upload, run `pnpm test:all` and `pnpm build`. To check actual delivery, inspect the Network panel on a post: the selected image URL should contain `res.cloudinary.com`, a width, and one of `f_jxl`, `f_avif`, or `f_jpg`.

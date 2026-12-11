# Media uploads

Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`, then restart the API. These are server-only settings; do not add them to a `VITE_` variable. The API starts without them, but authenticated upload attempts return `CLOUDINARY_NOT_CONFIGURED` until all three are set.

| Upload | Formats | Maximum size | Cloudinary folder |
| --- | --- | ---: | --- |
| Profile portrait | JPEG, PNG, WebP | 8 MiB | `portfolio/profile` |
| Project image | JPEG, PNG, WebP | 8 MiB | `portfolio/projects` |
| Resume | PDF | 5 MiB | `portfolio/resume` |

Uploads use `POST /api/v1/admin/portfolio/media/:kind` as multipart form data with one `file` part. The route requires an administrator session and CSRF token. The API checks the file signature against its declared MIME type and generates the Cloudinary public ID on the server.

The CMS saves returned asset references into the draft; an upload alone does not publish an asset. Replaced and abandoned Cloudinary uploads are retained. The application does not delete media automatically because an asset may still be referenced by a published or archived snapshot.

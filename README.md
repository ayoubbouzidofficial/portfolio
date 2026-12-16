# Ayoub Bouzid — Video Editor

Portfolio site: **https://ayoub-bouzid.vercel.app**

Short-form edits, real estate and brand videos, motion graphics and color grading.

## Posting videos

Go to **https://ayoub-bouzid.vercel.app/admin/** and click **Sign in with GitHub**.
Only the GitHub account `ayoubbouzidofficial` is let in.

1. Pick a category
2. Write a title
3. Choose the video, then press **Post**

Delete a video from **My videos** under the form. Changes go live in about a minute.
Keep each video under 50 MB (MP4, H.264, 1080p). GitHub refuses files over 100 MB.

The sign-in needs three environment variables on Vercel: `GITHUB_CLIENT_ID`,
`GITHUB_CLIENT_SECRET` (from a GitHub OAuth App whose callback URL is
`https://ayoub-bouzid.vercel.app/api/callback`) and optionally `ADMIN_LOGIN`.

## Files

- `index.html`, `order.html`, `styles.css`, `main.js`, `bg.js`: the site
- `content/clips.json`: the videos the admin posts; `content/site.json`: texts and photos
- `media/`: uploaded clips and images
- `admin/`: the admin page
- `api/`: the GitHub sign-in
- `vercel.json`: security headers

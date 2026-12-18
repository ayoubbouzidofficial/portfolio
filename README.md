# Ayoub Bouzid — Video Editor

Portfolio site: **https://ayoub-bouzid.vercel.app**

Short-form edits, real estate and brand videos, motion graphics and color grading.

## Posting videos

Go to **https://ayoub-bouzid.vercel.app/admin/** and paste your GitHub key once
(a fine-grained token with **Contents: Read and write** on this repo only).
The key stays in that browser. Only keys from `ayoubbouzidofficial` are accepted.

1. Pick a category
2. Write a title
3. Upload the video file or paste a YouTube link (Unlisted), then press **Post**

The **Intro video** section sets the big 16:9 video at the top of the home page. Delete a video from **My videos**. Changes go live in about a minute.
Keep each video under 50 MB (MP4, H.264, 1080p). GitHub refuses files over 100 MB.

## Files

- `index.html`, `order.html`, `styles.css`, `main.js`, `bg.js`: the site
- `content/clips.json`: the videos the admin posts; `content/site.json`: texts and photos
- `media/`: uploaded clips and images
- `admin/`: the admin page
- `vercel.json`: security headers

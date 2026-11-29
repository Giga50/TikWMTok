
'use strict';

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const VIDEO_DIR = path.join(__dirname, "videos");

if (!fs.existsSync(VIDEO_DIR)) {
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
}

app.set("trust proxy", 1);
app.use(cors());
app.use(express.json());

app.use("/videos", express.static(VIDEO_DIR, {
  setHeaders(res) {
    res.setHeader("Cache-Control", "public, max-age=3600");
  }
}));

function getVideos(req) {
  const files = fs.readdirSync(VIDEO_DIR, { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.mp4$/i.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const baseUrl = `https://${req.get("host")}`;

  return files.map((file, index) => {
    const name = path.basename(file, path.extname(file));
    const coverFile = [`${name}.jpg`, `${name}.jpeg`, `${name}.png`]
      .find(candidate => fs.existsSync(path.join(VIDEO_DIR, candidate)));

    return {
      id: name,
      description: name.replace(/[_-]+/g, " "),
      author: "TikWMTok",
      username: "local_video",
      avatarUrl: "",
      videoUrl: `${baseUrl}/videos/${encodeURIComponent(file)}`,
      coverUrl: coverFile
        ? `${baseUrl}/videos/${encodeURIComponent(coverFile)}`
        : "",
      duration: 0,
      views: "0",
      likes: "0",
      comments: "0",
      position: index + 1
    };
  });
}

app.get("/", (req, res) => {
  res.json({
    name: "TikWMTok API",
    status: "online",
    version: "3.0.0",
    mode: "local-folder"
  });
});

app.get("/api/feed", (req, res) => {
  try {
    const videos = getVideos(req);

    res.json({
      status: "connected",
      source: "server/videos",
      count: videos.length,
      videos
    });
  } catch (error) {
    console.error("[feed]", error);
    res.status(500).json({
      error: "Could not read videos folder"
    });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: "local-folder" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("TikWMTok local video server started on port " + PORT);
});

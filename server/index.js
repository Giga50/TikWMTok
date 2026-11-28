
const express = require("express");
const cors = require("cors");
const { fetchRecommended } = require("./keyapi");

const app = express();

app.use(cors());
app.use(express.json());

function getUrl(source) {
  if (!source) return null;

  const urls = source.url_list || [];

  const candidates = [
    ...urls,
    source.uri
  ];

  return candidates.find(url =>
    typeof url === "string" &&
    /^https:\/\//i.test(url)
  ) || null;
}

function normalizeVideo(item) {
  const video = item.video || {};
  const author = item.author || {};
  const stats = item.statistics || {};

  return {
    id: item.aweme_id || "",
    description: item.desc || "",
    author: author.nickname || "Unknown",
    username: author.unique_id || "",
    avatarUrl: getUrl(author.avatar_thumb),
    videoUrl: getUrl(video.play_addr),
    coverUrl: getUrl(video.cover),
    duration: video.duration || 0,
    views: stats.play_count || "0",
    likes: stats.digg_count || "0",
    comments: stats.comment_count || "0"
  };
}

app.get("/", (req, res) => {
  res.json({
    name: "TikWMTok API",
    status: "online",
    version: "2.0.0"
  });
});

app.get("/api/feed", async (req, res) => {
  try {
    const data = await fetchRecommended({
      region: "US",
      pullType: 0
    });

    const items = data?.data?.aweme_list || [];

    const videos = items
      .map(normalizeVideo)
      .filter(item => item.id && item.videoUrl);

    res.json({
      status: "connected",
      count: videos.length,
      videos
    });
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Feed request failed"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("TikWMTok API started on port " + PORT);
});

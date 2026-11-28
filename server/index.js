
const express = require("express");
const cors = require("cors");
const { fetchRecommended } = require("./keyapi");

const app = express();

app.use(cors());
app.use(express.json());

function describe(value, depth = 0) {
  if (value === null) return "null";

  if (Array.isArray(value)) {
    return {
      type: "array",
      count: value.length,
      first: value.length ? describe(value[0], depth + 1) : null
    };
  }

  if (typeof value !== "object") {
    return typeof value;
  }

  if (depth >= 5) return "object";

  const result = {};

  for (const key of Object.keys(value).slice(0, 60)) {
    result[key] = describe(value[key], depth + 1);
  }

  return result;
}

app.get("/", (req, res) => {
  res.json({
    name: "TikWMTok API",
    status: "online",
    version: "1.2.0"
  });
});

app.get("/api/feed", async (req, res) => {
  try {
    const data = await fetchRecommended({
      region: "US",
      pullType: 0
    });

    const videos = data?.data?.aweme_list || [];
    const first = videos[0] || {};

    res.json({
      status: "connected",
      videoCount: videos.length,
      fields: {
        video: describe(first.video),
        author: describe(first.author),
        statistics: describe(first.statistics)
      }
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

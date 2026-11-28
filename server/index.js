const express = require("express");
const cors = require("cors");
const { fetchRecommended } = require("./keyapi");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    name: "TikWMTok API",
    status: "online",
    version: "1.1.0"
  });
});

app.get("/api/feed", async (req, res) => {
  try {
    const data = await fetchRecommended({
      region: "US",
      pullType: 0
    });

    const arrays = {};

    function inspect(value, path = "root", depth = 0) {
      if (depth > 5 || value == null) return;

      if (Array.isArray(value)) {
        arrays[path] = {
          count: value.length,
          firstItemKeys:
            value[0] && typeof value[0] === "object"
              ? Object.keys(value[0])
              : []
        };

        if (value[0] && typeof value[0] === "object") {
          inspect(value[0], path + "[0]", depth + 1);
        }

        return;
      }

      if (typeof value === "object") {
        for (const key of Object.keys(value)) {
          inspect(value[key], path + "." + key, depth + 1);
        }
      }
    }

    inspect(data);

    res.json({
      status: "connected",
      message: "KeyAPI response received",
      structure: arrays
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

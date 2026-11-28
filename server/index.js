const express = require("express");
const cors = require("cors");
const { runProbe } = require("./keyapi");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    name: "TikWMTok API",
    status: "online",
    version: "1.0.0"
  });
});

app.get("/api/feed", (req, res) => {
  res.json({
    videos: [],
    message: "TikWMTok feed is ready"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`TikWMTok API started on port ${PORT}`);

  if (process.env.KEYAPI_PROBE === "1") {
    runProbe();
  }
});

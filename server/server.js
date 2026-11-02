const express = require("express");
const cors = require("cors");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const weatherRoute = require("./routes/weather");
const placesRoute = require("./routes/places");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10kb" }));

app.use("/weather", weatherRoute);
app.use("/places", placesRoute);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;

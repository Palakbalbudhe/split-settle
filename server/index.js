require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err.message));

app.get("/", (req, res) => res.send("API chal raha hai"));
app.use("/api/auth", require("./routes/auth"));

app.listen(process.env.PORT || 5000, () =>
  console.log("Server started")
);
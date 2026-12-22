process.loadEnvFile();   // reads .env
const session = require("express-session");


const express = require("express");
const mongoose = require("mongoose");
const Machine = require("./models/Machine");
const app = express();
const authRoutes = require("./routes/auth");

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax" }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user;   // pages can read the logged-in user
  next();
});
app.use(authRoutes);

app.get("/", (req, res) => {
  res.render("home");
});

app.get("/machines", async (req, res) => {
  const machines = await Machine.find();   // read from database
  res.render("machines", { machines });
});

// show the form
app.get("/machines/new", (req, res) => {
  res.render("new");
});

// save the form data
app.post("/machines", async (req, res) => {
  try {
    const { name, price, pin } = req.body;
    await Machine.create({ name, price, pin });
    res.redirect("/machines");
  } catch (err) {
    res.status(400).send("Could not save: " + err.message);
  }
}); 

app.get("/machines/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).send("Machine not found");
  }
  const machine = await Machine.findById(req.params.id);
  if (!machine) {
    return res.status(404).send("Machine not found");
  }
  res.render("show", { machine });
});
// edit 
app.get("/machines/:id/edit", async (req, res) => {
  const machine = await Machine.findById(req.params.id);
  if (!machine) return res.status(404).send("Machine not found");
  res.render("edit", { machine });
});

app.post("/machines/:id/edit", async (req, res) => {
  const { name, price, pin } = req.body;
  await Machine.findByIdAndUpdate(req.params.id, { name, price, pin }, { runValidators: true });
  res.redirect("/machines/" + req.params.id);
});
// delete

app.post("/machines/:id/delete", async (req, res) => {
  await Machine.findByIdAndDelete(req.params.id);
  res.redirect("/machines");
});

async function start() {
  await mongoose.connect("mongodb://127.0.0.1:27017/krishirent");
  console.log("MongoDB connected");

  // add sample data only if the database is empty
  if ((await Machine.countDocuments()) === 0) {
    await Machine.insertMany([
      { name: "Tractor", price: 1500, pin: "713212" },
      { name: "Water Pump", price: 400, pin: "713212" },
      { name: "Harvester", price: 5000, pin: "713101" },
      { name: "Power Tiller", price: 900, pin: "713101" }
    ]);
  }

  app.listen(3000, () => console.log("Open http://localhost:3000/machines"));
}

start().catch(err => console.log(err));
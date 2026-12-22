process.loadEnvFile();   // reads .env
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const Machine = require("./models/Machine");
const authRoutes = require("./routes/auth");
const { requireOwner, requireFarmer } = require("./middleware");
const Booking = require("./models/Booking");
const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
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

// book a machine
app.post("/machines/:id/book", requireFarmer, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).send("Machine not found");
  }
  const machine = await Machine.findById(req.params.id);
  if (!machine) return res.status(404).send("Machine not found");

  const start = new Date(String(req.body.startDate));
  const end = new Date(String(req.body.endDate));
  const today = new Date(new Date().toISOString().slice(0, 10));

  if (isNaN(start) || isNaN(end) || end < start || start < today) {
    return res.status(400).send("Please choose valid dates");
  }

  // is there an accepted booking that overlaps these dates?
  const clash = await Booking.findOne({
    machine: machine._id,
    status: "accepted",
    startDate: { $lte: end },
    endDate: { $gte: start }
  });
  if (clash) return res.status(400).send("Machine is already booked on these dates");

  const days = Math.round((end - start) / 86400000) + 1;   // both days count
  await Booking.create({
    machine: machine._id,
    farmer: req.session.user.id,
    startDate: start,
    endDate: end,
    days,
    totalPrice: days * machine.price    // calculated on the server, not the form
  });
  res.redirect("/bookings");
});

// farmer's own bookings
app.get("/bookings", requireFarmer, async (req, res) => {
  const bookings = await Booking.find({ farmer: req.session.user.id })
    .populate("machine", "name")
    .sort({ createdAt: -1 });
  res.render("bookings", { bookings });
});

// finds a machine only if it belongs to the logged-in owner
async function findOwnMachine(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Machine.findOne({ _id: req.params.id, owner: req.session.user.id });
}

app.get("/", (req, res) => {
  res.render("home");
});

app.get("/machines", async (req, res) => {
  const machines = await Machine.find();
  res.render("machines", { machines });
});

// show the add form
app.get("/machines/new", requireOwner, (req, res) => {
  res.render("new");
});

// save a new machine
app.post("/machines", requireOwner, async (req, res) => {
  try {
    const { name, price, pin } = req.body;
    await Machine.create({ name, price, pin, owner: req.session.user.id });
    res.redirect("/machines");
  } catch (err) {
    res.status(400).send("Could not save: " + err.message);
  }
});

// details page
app.get("/machines/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).send("Machine not found");
  }
  const machine = await Machine.findById(req.params.id).populate("owner", "name");
  if (!machine) {
    return res.status(404).send("Machine not found");
  }
  res.render("show", { machine });
});

// edit form
app.get("/machines/:id/edit", requireOwner, async (req, res) => {
  const machine = await findOwnMachine(req);
  if (!machine) return res.status(403).send("This is not your machine");
  res.render("edit", { machine });
});

// save the edit
app.post("/machines/:id/edit", requireOwner, async (req, res) => {
  const machine = await findOwnMachine(req);
  if (!machine) return res.status(403).send("This is not your machine");
  const { name, price, pin } = req.body;
  machine.set({ name, price, pin });
  await machine.save();
  res.redirect("/machines/" + machine._id);
});

// delete
app.post("/machines/:id/delete", requireOwner, async (req, res) => {
  const machine = await findOwnMachine(req);
  if (!machine) return res.status(403).send("This is not your machine");
  await machine.deleteOne();
  res.redirect("/machines");
});

async function start() {
  await mongoose.connect("mongodb://127.0.0.1:27017/krishirent");
  console.log("MongoDB connected");
  app.listen(3000, () => console.log("Open http://localhost:3000/machines"));
}

start().catch(err => console.log(err));
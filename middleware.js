module.exports.requireOwner = (req, res, next) => {
  if (!req.session.user) return res.redirect("/login");
  if (req.session.user.role !== "owner") {
    return res.status(403).send("Only machine owners can do this");
  }
  next();
};
module.exports.requireFarmer = (req, res, next) => {
  if (!req.session.user) return res.redirect("/login");
  if (req.session.user.role !== "farmer") {
    return res.status(403).send("Only farmers can book machines");
  }
  next();
};
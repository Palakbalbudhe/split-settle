const express = require("express");
const crypto = require("crypto");
const Group = require("../models/Group");
const auth = require("../middleware/auth");

const router = express.Router();

// Naya group banao
router.post("/", auth, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: "Group name required" });

    const inviteCode = crypto.randomBytes(3).toString("hex").toUpperCase();
    const group = await Group.create({
      name,
      createdBy: req.userId,
      members: [req.userId],
      inviteCode,
    });
    res.status(201).json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Invite code se group join karo
router.post("/join", auth, async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const group = await Group.findOne({ inviteCode: (inviteCode || "").toUpperCase() });
    if (!group) return res.status(404).json({ message: "Invalid invite code" });

    const already = group.members.some((m) => m.toString() === req.userId);
    if (already) return res.status(400).json({ message: "Already a member" });

    group.members.push(req.userId);
    await group.save();
    res.json(group);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mere saare groups
router.get("/", auth, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.userId }).populate(
      "members",
      "name email"
    );
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
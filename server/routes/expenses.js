const express = require("express");
const Expense = require("../models/Expense");
const Group = require("../models/Group");
const auth = require("../middleware/auth");

const router = express.Router();

// Kharcha add karo (sabme barabar split)
router.post("/", auth, async (req, res) => {
  try {
    const { groupId, description, amount } = req.body;
    if (!groupId || !description || !amount)
      return res.status(400).json({ message: "groupId, description, amount required" });

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some((m) => m.toString() === req.userId);
    if (!isMember) return res.status(403).json({ message: "Not a group member" });

    // rupees ko paise me badlo
    const total = Math.round(Number(amount) * 100);
    if (!total || total < 1) return res.status(400).json({ message: "Invalid amount" });

    // barabar baato, bacha hua paisa pehle logo me baant do
    const n = group.members.length;
    const base = Math.floor(total / n);
    let extra = total - base * n;

    const splits = group.members.map((userId) => {
      const share = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra--;
      return { user: userId, share };
    });

    const expense = await Expense.create({
      group: groupId,
      description,
      amount: total,
      paidBy: req.userId,
      splits,
    });
    res.status(201).json(expense);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Group ke saare kharche
router.get("/group/:groupId", auth, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some((m) => m.toString() === req.userId);
    if (!isMember) return res.status(403).json({ message: "Not a group member" });

    const expenses = await Expense.find({ group: req.params.groupId })
      .populate("paidBy", "name")
      .sort({ createdAt: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
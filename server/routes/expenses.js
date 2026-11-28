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
// Kisko kitna dena hai (balance + settle up)
router.get("/group/:groupId/settle", auth, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId).populate("members", "name");
    if (!group) return res.status(404).json({ message: "Group not found" });

    const isMember = group.members.some((m) => m._id.toString() === req.userId);
    if (!isMember) return res.status(403).json({ message: "Not a group member" });

    const expenses = await Expense.find({ group: req.params.groupId });

    const balance = {};
    const names = {};
    group.members.forEach((m) => {
      balance[m._id.toString()] = 0;
      names[m._id.toString()] = m.name;
    });

    // jisne pay kiya uska +, jiska hissa hai uska -
    expenses.forEach((e) => {
      balance[e.paidBy.toString()] += e.amount;
      e.splits.forEach((s) => {
        balance[s.user.toString()] -= s.share;
      });
    });

    const creditors = [];
    const debtors = [];
    Object.entries(balance).forEach(([id, amt]) => {
      if (amt > 0) creditors.push({ id, amt });
      else if (amt < 0) debtors.push({ id, amt: -amt });
    });

    // sabse bade debtor ko sabse bade creditor se match karo
    const payments = [];
    while (debtors.length && creditors.length) {
      debtors.sort((a, b) => b.amt - a.amt);
      creditors.sort((a, b) => b.amt - a.amt);
      const d = debtors[0];
      const c = creditors[0];
      const pay = Math.min(d.amt, c.amt);
      payments.push({ from: names[d.id], to: names[c.id], amount: pay / 100 });
      d.amt -= pay;
      c.amt -= pay;
      if (d.amt === 0) debtors.shift();
      if (c.amt === 0) creditors.shift();
    }

    const balances = Object.keys(balance).map((id) => ({
      name: names[id],
      balance: balance[id] / 100,
    }));

    res.json({ balances, payments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
module.exports = router;
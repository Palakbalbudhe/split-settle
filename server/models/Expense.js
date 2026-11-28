const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 }, // paise me (₹100 = 10000)
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    splits: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        share: { type: Number, required: true }, // is bande ka hissa, paise me
      },
    ],
    category: { type: String, default: "other" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
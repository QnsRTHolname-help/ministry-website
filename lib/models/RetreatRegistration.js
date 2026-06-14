import mongoose from "mongoose";

const RetreatRegistrationSchema = new mongoose.Schema(
  {
    retreat: { type: mongoose.Schema.Types.ObjectId, ref: "Retreat", required: true },
    retreatTitle: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    guests: { type: Number, required: true, min: 1, default: 1 },
    notes: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["new", "confirmed", "cancelled"], default: "new" },
    notificationStatus: {
      googleSheet: { type: String, default: "not_configured" }
    },
    meta: {
      ip: String,
      userAgent: String
    }
  },
  { timestamps: true }
);

export default mongoose.models.RetreatRegistration ||
  mongoose.model("RetreatRegistration", RetreatRegistrationSchema);

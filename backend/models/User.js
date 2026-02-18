import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    password: { type: String, required: true },
    userType: { type: String, enum: ["user", "admin"], required: true },
    loginTime: { type: Date, default: Date.now }
});

export default mongoose.model("User", userSchema);




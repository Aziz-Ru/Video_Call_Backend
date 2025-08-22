import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
  socketId: {
    type: String,
  },
});

export const UserModel = mongoose.model("User", userSchema);

export default userSchema;

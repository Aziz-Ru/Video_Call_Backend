import mongoose from "mongoose";
import messageSchema from "./message.js";
import userSchema from "./user.js";

const roomSchema = new mongoose.Schema({
  id: {
    type: String,
  },
  users: [userSchema],
  message: [messageSchema],
});

const RoomModel = mongoose.model("Room", roomSchema);

export default RoomModel;

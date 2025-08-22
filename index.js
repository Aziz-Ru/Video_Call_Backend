import cors from "cors";
import express from "express";
import { createServer } from "http";
import { dirname } from "path";
import { Server } from "socket.io";
import { fileURLToPath } from "url";

const app = express();
const __dirname = dirname(fileURLToPath(import.meta.url));
const server = createServer(app);
const io = new Server(server);

const corsOptions = {
  origin: "http://localhost:5173",
  credentials: true,
  optionSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.static("public"));

const userToSocketMapping = new Map();
const socketToUserMapping = new Map();
const roomIds = [];

io.on("connection", (socket) => {
  console.log(`Connect a Device ${socket.id}`);

  socket.on("join-room", ({ roomId, userId }) => {
    socket.join(roomId);
    userToSocketMapping.set(userId, socket.id);
    socketToUserMapping.set(socket.id, userId);

    socket.broadcast
      .to(roomId)
      .emit("user-joined", { userId, socketId: socket.id, roomId });

    socket.emit("joined-room", roomId);
  });

  socket.on("create-offer", ({ offer, to }) => {
    console.log("offer from:" + socket.id + "\nto:" + to);
    io.to(to).emit("incoming-offer", { offer, from: socket.id });
  });
  socket.on("negotiation-needed", ({ offer, to }) => {
    io.to(to).emit("negotiation-accept", { offer, from: socket.id });
  });

  socket.on("nego-done", ({ to, answer }) => {
    io.to(to).emit("nego-final", answer);
  });

  socket.on("answer", ({ answer, to }) => {
    // console.log(answer);
    // const socketId = userToSocketMapping.get(targetUserId);
    io.to(to).emit("accepted-answer", answer);
  });

  socket.on("ice-candidate", (candidate, userId) => {
    socket.broadcast.to(roomId).emit("ice-candidate", candidate, userId);
  });

  socket.on("msg", (data) => {
    console.log(data);
    // socket.emit("msg", "Good Emit");
    socket.broadcast.to(socket.id).emit("msg", "Good Id is " + socket.id);
    // io.broadcast.t.emit("msg", "Good Broadcast");
  });
});

// mongoose
//   .connect("mongodb://localhost:27017/chatapp", {})
//   .then(() => {
//     console.log("Connected to database");
//   })
//   .catch((err) => {
//     console.log(err);
//   });

server.listen(3000, () => {
  console.log("Server is running on port 3000");
});

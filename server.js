import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer();

const io = new Server(server);

io.on("connection", (socket) => {
  console.log(`New Connection By ${socket.handshake.address}`);
  socket.on("message", (data) => {
    socket.emit("message", "This Server Emit Message");
  });
  socket.on("join_room", (room) => {
    socket.join(room);
    socket.emit("user_joined", "Your joined");
  });
});

server.listen(3000, () => {
  console.log("server is running on port 3000");
});

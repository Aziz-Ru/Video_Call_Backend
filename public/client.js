const socket = io("/");

const videoGrid = document.querySelector(".video-grid");
const localVideo = document.getElementById("localVideo");
const muteBtn = document.getElementById("muteBtn");
const videoBtn = document.getElementById("videoBtn");
const leaveBtn = document.getElementById("leaveBtn");
const shareBtn = document.getElementById("shareBtn");

const peers = {};

let localStream = null;
let screenStream = null;

const roomId = window.location.pathname.split("/")[2] || crypto.randomUUID();
const userId = crypto.randomUUID();

// const constraints = {
//   video: true,
//   audio: true,
// };

if (!window.location.pathname.split("/")[1]) {
  window.location.href = `/${roomId}`;
}

const configuration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    // Add your TURN server here for production
  ],
};

async function intializeStream() {
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localVideo.srcObject = localStream;
    socket.emit("join-room", { roomId, userId });
  } catch (error) {
    console.log(error);
  }
}

function createPeerConnection(targetUserId) {
  const peerConnection = new RTCPeerConnection(configuration);

  localStream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, localStream);
  });

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit("ice-candidate", {
        candidate: event.candidate,
        roomId,
        userId,
      });
    }
  };

  peerConnection.ontrack = (event) => {
    const video = document.createElement("video");
    video.id = `video-${targetUserId}`;
    video.autoplay = true;
    video.playsinline = true;
    video.srcObject = event.streams[0];
    videoGrid.appendChild(video);
  };
  return peerConnection;
}

socket.on("user-connected", async (targetUserId) => {
  console.log("userconnected");
  const peerConnection = createPeerConnection(targetUserId);
  peers[targetUserId] = peerConnection;

  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);
  socket.emit("offer", { offer, roomId, userId, targetUserId });
});

socket.on("user-disconnected", (userId) => {
  if (peers[userId]) {
    peers[userId].close();
    delete peers[userId];
  }
  const video = document.getElementById(`video-${userId}`);
  if (video) {
    video.remove();
  }
});

socket.on("offer", async (offer, targetUserId) => {
  const peerConnection = createPeerConnection(targetUserId);
  peers[targetUserId] = peerConnection;
  await peerConnection.setRemoteDescription(offer);
  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);
  socket.emit("answer", { answer, roomId, targetUserId, userId });
});

socket.on("answer", async (answer, targetUserId) => {
  await peers[targetUserId].setRemoteDescription(answer);
});

socket.on("ice-candidate", async (candidate, userId) => {
  try {
    await peers[userId].addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.log(error);
  }
});

muteBtn.addEventListener("click", () => {
  const audioTrack = localStream.getAudioTracks()[0];
  audioTrack.enabled = !audioTrack.enabled;
  muteBtn.innerText = audioTrack.enabled ? "Mute" : "Unmute";
});

videoBtn.addEventListener("click", () => {
  const videoTrack = localStream.getVideoTracks()[0];
  videoTrack.enabled = !videoTrack.enabled;
  videoBtn.innerText = videoTrack.enabled ? "Stop Video" : "Start Video";
});

leaveBtn.addEventListener("click", () => {
  for (const peerId in peers) {
    peers[peerId].close();
    delete peers[peerId];
  }
  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
  }

  localStream.getTracks().forEach((track) => track.stop());
  window.location.href = "/";
});

intializeStream();

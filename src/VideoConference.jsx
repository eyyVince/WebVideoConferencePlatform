import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './VideoConference.css';

const VideoConference = () => {
  // State
  const [roomId, setRoomId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [joined, setJoined] = useState(false);
  const [peers, setPeers] = useState({}); // { userId: { stream, connection } }
  const [localStream, setLocalStream] = useState(null);
  const [error, setError] = useState('');
  const [roomFull, setRoomFull] = useState(false);

  // Refs
  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const peerConnectionsRef = useRef({});

  const RTCConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  // Initialize socket connection on mount
  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SIGNAL_SERVER || 'http://localhost:3001';
    socketRef.current = io(socketUrl, { reconnection: true });

    socketRef.current.on('peers-in-room', handlePeersInRoom);
    socketRef.current.on('peer-joined', handlePeerJoined);
    socketRef.current.on('receive-offer', handleReceiveOffer);
    socketRef.current.on('receive-answer', handleReceiveAnswer);
    socketRef.current.on('receive-ice-candidate', handleReceiveIceCandidate);
    socketRef.current.on('peer-left', handlePeerLeft);
    socketRef.current.on('room-full', handleRoomFull);

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Join room and get local media
  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!roomId.trim() || !displayName.trim()) {
      setError('Room ID and name are required');
      return;
    }

    try {
      setError('');
      setRoomFull(false);

      // Get local video/audio stream
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true
      });

      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Notify server
      socketRef.current.emit('join-room', {
        roomId,
        userId: socketRef.current.id,
        displayName
      });

      setJoined(true);
    } catch (err) {
      setError(`Failed to access camera/mic: ${err.message}`);
      console.error(err);
    }
  };

  // Receive list of existing peers in the room
  const handlePeersInRoom = async (data) => {
    for (const peer of data.peers) {
      // Initiate connection to each existing peer
      await createAndSendOffer(peer.userId, peer.displayName);
    }
  };

  // New peer joined — respond with answer
  const handlePeerJoined = async (data) => {
    console.log(`${data.displayName} joined`);
    // Wait for their offer
  };

  // Received an offer from a peer
  const handleReceiveOffer = async (data) => {
    const { from, offer } = data;

    try {
      const peerConnection = new RTCPeerConnection(RTCConfig);
      peerConnectionsRef.current[from] = peerConnection;

      // Add local tracks to peer connection
      if (localStream) {
        localStream.getTracks().forEach(track => {
          peerConnection.addTrack(track, localStream);
        });
      }

      // Handle incoming tracks
      peerConnection.ontrack = (event) => {
        setPeers(prev => ({
          ...prev,
          [from]: { ...prev[from], stream: event.streams[0] }
        }));
      };

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit('send-ice-candidate', {
            candidate: event.candidate,
            roomId
          });
        }
      };

      peerConnection.onconnectionstatechange = () => {
        if (peerConnection.connectionState === 'failed' || 
            peerConnection.connectionState === 'disconnected') {
          handlePeerLeft({ userId: from });
        }
      };

      // Set remote description (their offer)
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      // Create and send answer
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      socketRef.current.emit('send-answer', {
        to: from,
        answer,
        roomId
      });
    } catch (err) {
      console.error('Error handling offer:', err);
    }
  };

  // Received an answer to our offer
  const handleReceiveAnswer = async (data) => {
    const { from, answer } = data;

    try {
      const peerConnection = peerConnectionsRef.current[from];
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      }
    } catch (err) {
      console.error('Error handling answer:', err);
    }
  };

  // Received an ICE candidate
  const handleReceiveIceCandidate = async (data) => {
    const { from, candidate } = data;

    try {
      const peerConnection = peerConnectionsRef.current[from];
      if (peerConnection && candidate) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (err) {
      console.error('Error adding ICE candidate:', err);
    }
  };

  // Peer left the room
  const handlePeerLeft = (data) => {
    const { userId } = data;
    
    if (peerConnectionsRef.current[userId]) {
      peerConnectionsRef.current[userId].close();
      delete peerConnectionsRef.current[userId];
    }

    setPeers(prev => {
      const newPeers = { ...prev };
      delete newPeers[userId];
      return newPeers;
    });
  };

  // Room is full
  const handleRoomFull = () => {
    setRoomFull(true);
    setError('Room is full (max 3 people)');
  };

  // Create offer and send to a peer
  const createAndSendOffer = async (peerId, peerName) => {
    try {
      const peerConnection = new RTCPeerConnection(RTCConfig);
      peerConnectionsRef.current[peerId] = peerConnection;

      // Add local tracks
      if (localStream) {
        localStream.getTracks().forEach(track => {
          peerConnection.addTrack(track, localStream);
        });
      }

      // Handle incoming tracks
      peerConnection.ontrack = (event) => {
        setPeers(prev => ({
          ...prev,
          [peerId]: { ...prev[peerId], stream: event.streams[0] }
        }));
      };

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit('send-ice-candidate', {
            candidate: event.candidate,
            roomId
          });
        }
      };

      peerConnection.onconnectionstatechange = () => {
        if (peerConnection.connectionState === 'failed' || 
            peerConnection.connectionState === 'disconnected') {
          handlePeerLeft({ userId: peerId });
        }
      };

      // Create and send offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      socketRef.current.emit('send-offer', {
        to: peerId,
        offer,
        roomId
      });

      // Register peer
      setPeers(prev => ({
        ...prev,
        [peerId]: { ...prev[peerId], connection: peerConnection }
      }));
    } catch (err) {
      console.error('Error creating offer:', err);
    }
  };

  // Leave room
  const handleLeaveRoom = () => {
    // Close all peer connections
    Object.values(peerConnectionsRef.current).forEach(pc => pc.close());
    peerConnectionsRef.current = {};

    // Stop local stream
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    // Notify server
    socketRef.current.emit('leave-room', {
      roomId,
      userId: socketRef.current.id
    });

    setPeers({});
    setJoined(false);
    setError('');
  };

  return (
    <div className="video-conference">
      <header className="header">
        <h1>🎥 Video Conference</h1>
        <p className="subtitle">Real-time peer-to-peer video calls</p>
      </header>

      {!joined ? (
        <div className="join-panel">
          <form onSubmit={handleJoinRoom} className="join-form">
            <div className="form-group">
              <label htmlFor="room-id">Room ID:</label>
              <input
                id="room-id"
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="Enter room ID (e.g., room-123)"
                disabled={roomFull}
              />
            </div>

            <div className="form-group">
              <label htmlFor="display-name">Your Name:</label>
              <input
                id="display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your display name"
                disabled={roomFull}
              />
            </div>

            {error && <div className="error-message">{error}</div>}
            {roomFull && <div className="error-message">This room is full. Try a different room.</div>}

            <button type="submit" className="btn btn-primary" disabled={roomFull}>
              Join Conference
            </button>
          </form>
        </div>
      ) : (
        <div className="conference-panel">
          <div className="video-grid">
            {/* Local video */}
            <div className="video-container local">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="video"
              />
              <div className="video-label">You ({displayName})</div>
            </div>

            {/* Remote videos */}
            {Object.entries(peers).map(([peerId, peerData]) => (
              <div key={peerId} className="video-container remote">
                <video
                  autoPlay
                  playsInline
                  srcObject={peerData.stream}
                  className="video"
                />
                <div className="video-label">Peer</div>
              </div>
            ))}
          </div>

          <div className="controls">
            <span className="room-info">
              Room: <strong>{roomId}</strong> • Users: <strong>{Object.keys(peers).length + 1}</strong>/3
            </span>
            <button onClick={handleLeaveRoom} className="btn btn-danger">
              Leave Conference
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoConference;

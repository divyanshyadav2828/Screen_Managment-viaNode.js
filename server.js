const express = require('express');
const http = require('http');
const https = require('https');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
const selfsigned = require('selfsigned');
const fileUpload = require('express-fileupload');

// Load environment variables
require('dotenv').config();

const app = express();

// Increase JSON limit for base64 image uploads
app.use(express.json({ limit: '10mb' }));

// Use express-fileupload for handling multipart uploads
app.use(fileUpload());

// Set up HTTPS Server
let server;
try {
  let pems;
  const keyPath = path.join(__dirname, 'cert', 'server.key');
  const certPath = path.join(__dirname, 'cert', 'server.crt');
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log("Using certificates from /cert folder...");
    pems = {
      private: fs.readFileSync(keyPath, 'utf8'),
      cert: fs.readFileSync(certPath, 'utf8')
    };
  } else {
    console.log("Generating temporary self-signed certificate for HTTPS...");
    const attrs = [{ name: 'commonName', value: 'localhost' }];
    pems = selfsigned.generate(attrs, { days: 365, keySize: 2048 });
  }
  server = https.createServer({ key: pems.private, cert: pems.cert }, app);
} catch (err) {
  console.error("HTTPS setup failed. Falling back to HTTP.", err);
  server = http.createServer(app);
}

const io = new Server(server, { cors: { origin: '*' } });

// Global State Object
const displayState = {
  cameraSourceType: process.env.CAMERA_SOURCE_TYPE || '1', // 1=System, 2=RTSP, 3=Mock
  screen1: {
    backgroundMedia: 'none', // can be 'camera1', 'camera2', 'video_file.mp4', 'image.jpg', or 'none'
    frameMedia: 'none',
    overlayVisible: true,
    overlayData: { title: 'Live Feed', subtitle: 'Camera A', icon: '' },
    videoStartedAt: 0 // Server timestamp when video started playing
  },
  screen2: {
    backgroundMedia: 'none',
    frameMedia: 'none',
    overlayVisible: true,
    overlayData: { title: 'Live Feed', subtitle: 'Camera B', icon: '' },
    videoStartedAt: 0
  }
};

app.use(express.static(path.join(__dirname, 'public')));
app.use('/media', express.static(path.join(__dirname, 'media')));

// Thumbnails are stored separately so they don't appear in the media library
const thumbDir = path.join(__dirname, '.thumbnails');
if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });
app.use('/thumbnails', express.static(thumbDir));

// API endpoint to load media files dynamically
app.get('/api/media', (req, res) => {
  const mediaPath = path.join(__dirname, 'media');
  const getFiles = (dir) => {
    try {
      const fullPath = path.join(mediaPath, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        return [];
      }
      return fs.readdirSync(fullPath).filter(file => fs.statSync(path.join(fullPath, file)).isFile());
    } catch(e) {
      return [];
    }
  };

  const ytLinksPath = path.join(__dirname, 'link.txt');
  let ytLinks = [];
  try {
    if (fs.existsSync(ytLinksPath)) {
      const content = fs.readFileSync(ytLinksPath, 'utf-8');
      ytLinks = content.split(/\r?\n/).map(l => l.trim()).filter(l => l);
    } else {
      fs.writeFileSync(ytLinksPath, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ\n');
      ytLinks = ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'];
    }
  } catch(e) {}
  
  res.json({
    videos: getFiles('videos'),
    images: getFiles('img'),
    frames: getFiles('frames'),
    htmls: getFiles('html'),
    ytLinks: ytLinks
  });
});

// API endpoint to save a captured thumbnail
app.post('/api/save-thumbnail', (req, res) => {
  const { filename, imageData } = req.body;
  if (!filename || !imageData) {
    return res.status(400).json({ error: 'Missing filename or imageData' });
  }

  try {
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, 'base64');
    const imgPath = path.join(thumbDir, filename);
    
    fs.writeFileSync(imgPath, buffer);
    console.log(`Saved thumbnail: ${filename}`);
    res.json({ success: true, path: `/thumbnails/${filename}` });
  } catch (err) {
    console.error('Failed to save thumbnail:', err);
    res.status(500).json({ error: 'Failed to save image' });
  }
});

// API endpoint to list available thumbnails
app.get('/api/thumbnails', (req, res) => {
  try {
    const files = fs.readdirSync(thumbDir).filter(f => fs.statSync(path.join(thumbDir, f)).isFile());
    res.json({ thumbnails: files });
  } catch (e) {
    res.json({ thumbnails: [] });
  }
});

// API endpoint to handle file uploads
app.post('/api/upload', (req, res) => {
  if (!req.files || Object.keys(req.files).length === 0) {
    return res.status(400).send('No files were uploaded.');
  }

  const { category } = req.body; // 'img', 'videos', or 'frames'
  const uploadedFile = req.files.file;
  
  if (!['img', 'videos', 'frames'].includes(category)) {
    return res.status(400).send('Invalid category.');
  }

  const uploadPath = path.join(__dirname, 'media', category, uploadedFile.name);

  uploadedFile.mv(uploadPath, (err) => {
    if (err) return res.status(500).send(err);
    res.json({ success: true, message: `File uploaded to ${category}/` });
  });
});

// API endpoint to add a new link
app.post('/api/add-link', (req, res) => {
  const { link } = req.body;
  if (!link) return res.status(400).send('No link provided.');

  const ytLinksPath = path.join(__dirname, 'link.txt');
  try {
    fs.appendFileSync(ytLinksPath, `\n${link}`);
    res.json({ success: true, message: 'Link added successfully.' });
  } catch (err) {
    res.status(500).send('Failed to add link.');
  }
});

// Routes
app.get('/controller', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'controller.html'));
});

app.get('/screen1', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'screen.html'));
});

app.get('/screen2', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'screen.html'));
});

app.get('/broadcaster', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'broadcaster.html'));
});

// Root redirects to controller
app.get('/', (req, res) => {
  res.redirect('/controller');
});

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // Send the current state immediately upon connection
  socket.emit('stateUpdate', displayState);

  // Listen for state updates from the controller
  socket.on('updateState', (updates) => {
    // Merge the updates into the global state
    if (updates.screen1) {
      // Stamp videoStartedAt when backgroundMedia changes to a video or YouTube
      if (updates.screen1.backgroundMedia && updates.screen1.backgroundMedia !== displayState.screen1.backgroundMedia) {
        if (updates.screen1.backgroundMedia.match(/\.(mp4|webm)$/i) || updates.screen1.backgroundMedia.startsWith('yt:')) {
          updates.screen1.videoStartedAt = Date.now();
        } else {
          updates.screen1.videoStartedAt = 0;
        }
      }
      displayState.screen1 = { ...displayState.screen1, ...updates.screen1 };
      if (updates.screen1.overlayData) {
        displayState.screen1.overlayData = { ...displayState.screen1.overlayData, ...updates.screen1.overlayData };
      }
    }
    if (updates.screen2) {
      // Stamp videoStartedAt when backgroundMedia changes to a video or YouTube
      if (updates.screen2.backgroundMedia && updates.screen2.backgroundMedia !== displayState.screen2.backgroundMedia) {
        if (updates.screen2.backgroundMedia.match(/\.(mp4|webm)$/i) || updates.screen2.backgroundMedia.startsWith('yt:')) {
          updates.screen2.videoStartedAt = Date.now();
        } else {
          updates.screen2.videoStartedAt = 0;
        }
      }
      displayState.screen2 = { ...displayState.screen2, ...updates.screen2 };
      if (updates.screen2.overlayData) {
        displayState.screen2.overlayData = { ...displayState.screen2.overlayData, ...updates.screen2.overlayData };
      }
    }
    
    // Broadcast the new state to all connected clients
    io.emit('stateUpdate', displayState);
  });

  // --- Time Sync ---
  socket.on('ping_sync', (clientTime, callback) => {
    callback({ serverTime: Date.now(), clientTime });
  });

  // --- WebRTC Signaling ---
  
  socket.on('viewer_request_stream', (data) => {
    // A screen is requesting a stream from the broadcaster
    socket.broadcast.emit('viewer_request_stream', { cameraId: data.cameraId, viewerId: socket.id });
  });

  socket.on('webrtc_offer', (data) => {
    // Broadcaster sends an offer to a specific viewer
    io.to(data.viewerId).emit('webrtc_offer', {
      offer: data.offer,
      broadcasterId: socket.id,
      cameraId: data.cameraId
    });
  });

  socket.on('webrtc_answer', (data) => {
    // Viewer sends an answer back to the broadcaster
    io.to(data.broadcasterId).emit('webrtc_answer', {
      answer: data.answer,
      viewerId: socket.id
    });
  });

  socket.on('webrtc_ice_candidate', (data) => {
    // Forward ICE candidate to the target peer
    io.to(data.target).emit('webrtc_ice_candidate', {
      candidate: data.candidate,
      from: socket.id
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`HTTPS Server listening on https://localhost:${PORT}`);
  console.log(`Also accessible on your network IP via HTTPS`);
});

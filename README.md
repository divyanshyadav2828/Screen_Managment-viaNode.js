# 🖥️ Screen Management System

A powerful, real-time multi-screen orchestration platform built with **Node.js**, **Socket.io**, and **WebRTC**. This system allows a central controller to manage content across multiple display screens with sub-second latency.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-ISC-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D14.x-brightgreen.svg)

---

## 🚀 Overview

The **Screen Management System** is designed for environments where dynamic content needs to be pushed to multiple displays simultaneously. Whether it's a digital signage network, a live event production, or a command center, this tool provides a seamless way to control what every screen shows in real-time.

### ✨ Key Features

*   **Dual Screen Control**: Independent management for `Screen 1` and `Screen 2`.
*   **Real-Time Synchronization**: Instant state updates across all connected clients via Socket.io.
*   **Versatile Media Support**:
    *   🎬 **Videos**: MP4 and WebM support with synchronized playback.
    *   🖼️ **Images**: High-quality static image displays.
    *   🔳 **Frames**: Custom transparent overlays/frames for branding.
    *   📺 **YouTube**: Direct integration for streaming YouTube content.
*   **Live WebRTC Broadcasting**: Stream local or RTSP camera feeds directly to screens with ultra-low latency.
*   **Interactive Overlays**: Customizable titles, subtitles, and icons that can be toggled on/off dynamically.
*   **Media Library**: Integrated file upload system to manage assets on the fly.
*   **Secure by Default**: Built-in HTTPS support with automatic self-signed certificate generation.

---

## 🛠️ Architecture

The system consists of three main components:

1.  **The Controller (`/controller`)**: The "Brain" of the operation. A dashboard where administrators select media, toggle overlays, and manage screen states.
2.  **The Screens (`/screen1`, `/screen2`)**: The "Displays". These are the endpoints that show the content. They respond instantly to commands from the controller.
3.  **The Broadcaster (`/broadcaster`)**: The "Source". Captures camera feeds and broadcasts them via WebRTC to any screen requesting a live feed.

---

## 📂 Project Structure

```text
├── cert/               # SSL Certificates (server.key, server.crt)
├── media/              # Media Library
│   ├── img/            # Static images
│   ├── videos/         # Video files
│   ├── frames/         # PNG/SVG Overlays
│   └── html/           # Custom HTML content
├── public/             # Frontend assets (HTML, CSS, JS)
├── .thumbnails/        # Auto-generated media previews
├── server.js           # Core Express & Socket.io server
├── package.json        # Dependencies and metadata
└── .env                # Environment configuration
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
*   [Node.js](https://nodejs.org/) (v14 or higher)
*   npm (comes with Node.js)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configuration
Create a `.env` file in the root directory:
```env
PORT=3000
CAMERA_SOURCE_TYPE=1 # 1=System, 2=RTSP, 3=Mock
```

### 4. Run the Server
```bash
node server.js
```
The server will start at `https://localhost:3000`.

> [!NOTE]
> Since the project uses self-signed certificates for WebRTC security, your browser may show a "Your connection is not private" warning. Click **Advanced** -> **Proceed to localhost** to enter.

---

## 📖 Usage Guide

### Managing Content
1.  Open the **Controller** at `https://localhost:3000/controller`.
2.  Use the **Upload** section to add new videos or images to the library.
3.  Select a screen (Screen 1 or Screen 2) and choose the desired media.
4.  Toggle **Overlays** to show live data or branding on top of the content.

### Live Broadcasting
1.  Navigate to `https://localhost:3000/broadcaster`.
2.  Grant camera permissions.
3.  Once the broadcaster is active, screens set to "Camera" mode will automatically receive the stream.

### Viewing Screens
*   **Screen 1**: `https://localhost:3000/screen1`
*   **Screen 2**: `https://localhost:3000/screen2`

---

## 🛡️ Technologies Used

*   **Backend**: Node.js, Express
*   **Real-time**: Socket.io
*   **Streaming**: WebRTC (Signaling via Socket.io)
*   **Security**: HTTPS/Self-signed Certificates
*   **Storage**: Local Filesystem with `express-fileupload`

---

## 📜 License

This project is licensed under the **ISC License**.

---
*Developed with ❤️ for seamless screen management.*

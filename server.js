const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
let PORT = process.env.PORT || 3000;

// Enable CORS for all routes
app.use(cors());

// Disable caching for development so changes appear immediately
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
});

// Serve static assets (audio, HTML, CSS, images)
app.use(express.static(path.join(__dirname)));
app.use('/public', express.static(path.join(__dirname, 'public')));

// Expanded Songs Data Store (Including Bajrang Bali Devotional Hits & Honey Singh)
const songs = require('./songs.json');
// API Endpoint: Get all songs
app.get('/api/songs', (req, res) => {
  res.json({
    status: 'success',
    results: songs.length,
    data: songs
  });
});

// API Endpoint: Get single song by ID
app.get('/api/songs/:id', (req, res) => {
  const songId = parseInt(req.params.id, 10);
  const song = songs.find(s => s.id === songId);

  if (!song) {
    return res.status(404).json({
      status: 'error',
      message: `Song with ID ${songId} not found`
    });
  }

  res.json({
    status: 'success',
    data: song
  });
});

// Enable JSON body parsing for API requests
app.use(express.json());

// In-Memory Playlists Data Store
let playlists = [
  {
    id: 1,
    name: "My Favorite Hits #1",
    description: "Your personalized playlist",
    songsCount: 3,
    createdAt: new Date().toISOString()
  }
];

// API Endpoint: Get all playlists
app.get('/api/playlists', (req, res) => {
  res.json({
    status: 'success',
    results: playlists.length,
    data: playlists
  });
});

// API Endpoint: Create new playlist
app.post('/api/playlists', (req, res) => {
  const { name, description } = req.body;
  const newPlaylist = {
    id: Date.now(),
    name: name || `My Playlist #${playlists.length + 1}`,
    description: description || "Created playlist • 0 songs",
    songsCount: 0,
    createdAt: new Date().toISOString()
  };

  playlists.push(newPlaylist);
  res.status(201).json({
    status: 'success',
    message: 'Playlist created successfully!',
    data: newPlaylist
  });
});

// API Endpoint: Delete playlist by ID
app.delete('/api/playlists/:id', (req, res) => {
  const playlistId = parseInt(req.params.id, 10);
  playlists = playlists.filter(p => p.id !== playlistId);
  res.json({
    status: 'success',
    message: `Playlist ${playlistId} deleted successfully`
  });
});

// -------------------------------------------------------------
// 1. Search API Endpoint: GET /api/search?q=query
// -------------------------------------------------------------
app.get('/api/search', (req, res) => {
  const query = (req.query.q || '').trim().toLowerCase();
  if (!query) {
    return res.json({ status: 'success', results: 0, data: [] });
  }

  const filteredSongs = songs.filter(s => 
    s.title.toLowerCase().includes(query) ||
    s.artist.toLowerCase().includes(query) ||
    s.album.toLowerCase().includes(query)
  );

  res.json({
    status: 'success',
    query,
    results: filteredSongs.length,
    data: filteredSongs
  });
});

// -------------------------------------------------------------
// 2. Likes API Endpoints: GET /api/likes, POST /api/likes, DELETE /api/likes/:songId
// -------------------------------------------------------------
let userLikes = [201, 101]; // In-memory Liked Song IDs

app.get('/api/likes', (req, res) => {
  const likedSongsList = songs.filter(s => userLikes.includes(s.id));
  res.json({
    status: 'success',
    results: likedSongsList.length,
    likedSongIds: userLikes,
    data: likedSongsList
  });
});

app.post('/api/likes', (req, res) => {
  const { songId } = req.body;
  const numericId = parseInt(songId, 10);
  if (!userLikes.includes(numericId)) {
    userLikes.push(numericId);
  }
  res.json({
    status: 'success',
    message: 'Song liked successfully',
    likedSongIds: userLikes
  });
});

app.delete('/api/likes/:songId', (req, res) => {
  const numericId = parseInt(req.params.songId, 10);
  userLikes = userLikes.filter(id => id !== numericId);
  res.json({
    status: 'success',
    message: 'Song unliked successfully',
    likedSongIds: userLikes
  });
});

// -------------------------------------------------------------
// 3. Library API Endpoint: GET /api/library
// -------------------------------------------------------------
app.get('/api/library', (req, res) => {
  const likedSongsList = songs.filter(s => userLikes.includes(s.id));
  res.json({
    status: 'success',
    data: {
      playlistsCount: playlists.length,
      playlists: playlists,
      likedSongsCount: likedSongsList.length,
      likedSongs: likedSongsList,
      savedAlbumsCount: 4
    }
  });
});

// -------------------------------------------------------------
// 4. User Profile API Endpoints: GET /api/user/profile, PUT /api/user/profile
// -------------------------------------------------------------
let userProfile = {
  id: 1001,
  username: "Yo Yo Spotify Fan",
  email: "user@spotifyclone.com",
  plan: "Premium Member",
  avatarUrl: "./asset/card1img.jpeg"
};

app.get('/api/user/profile', (req, res) => {
  res.json({
    status: 'success',
    data: userProfile
  });
});

app.put('/api/user/profile', (req, res) => {
  const { username, email } = req.body;
  if (username) userProfile.username = username;
  if (email) userProfile.email = email;
  res.json({
    status: 'success',
    message: 'User profile updated successfully',
    data: userProfile
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', serverTime: new Date().toISOString() });
});

function startServer(portToUse) {
  const server = app.listen(portToUse, () => {
    console.log(`\n🎵 Spotify Backend Server is running at http://localhost:${portToUse}`);
    console.log(`📡 Songs API Endpoint: http://localhost:${portToUse}/api/songs\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`⚠️ Port ${portToUse} is already in use. Trying port ${portToUse + 1}...`);
      startServer(portToUse + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(PORT);

// Spotify Web Player - Frontend Controller (Search, Likes, Library, User Profile & Playlists Backend)

if (typeof window === 'undefined' || typeof document === 'undefined') {
  console.log('ℹ️ Notice: app.js is the frontend browser music player script.');
  console.log('👉 To run the Express backend server, please use:');
  console.log('   node server.js   OR   npm start   OR   npx nodemon server.js');
} else {
  document.addEventListener('DOMContentLoaded', () => {
    // DOM Element References
    const albumImg = document.getElementById('album-img');
    const songTitleEl = document.getElementById('song-title');
    const songArtistEl = document.getElementById('song-artist');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const shuffleBtn = document.getElementById('shuffle-btn');
    const repeatBtn = document.getElementById('repeat-btn');
    const likeBtn = document.getElementById('like-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    const currTimeEl = document.getElementById('curr-time');
    const totTimeEl = document.getElementById('tot-time');
    const progressBar = document.getElementById('progress-bar');
    const volumeBar = document.getElementById('volume-bar');
    const volumeIcon = document.getElementById('volume-icon');
    const cards = document.querySelectorAll('.card');
    
    // Sidebar & Top Nav Elements
    const createPlaylistBtn = document.getElementById('create-playlist-btn');
    const addPlaylistPlus = document.getElementById('add-playlist-plus');
    const userPlaylistsSection = document.getElementById('user-playlists-section');
    const backendSearchInput = document.getElementById('backend-search-input');
    const searchNavBtn = document.getElementById('search-nav-btn');
    const homeNavBtn = document.getElementById('home-nav-btn');
    const likedSongsBtn = document.getElementById('liked-songs-btn');
    const yourLibraryBtn = document.getElementById('your-library-btn');
    const userProfileBtn = document.getElementById('user-profile-btn');

    // State Variables
    const audio = new Audio();
    let songsList = [];
    let likedSongIds = [201, 101];
    let userPlaylists = [];
    let currentTrackIndex = 0;
    let isPlaying = false;
    let isMuted = false;
    let isShuffle = false;
    let isRepeat = false;
    let previousVolume = 0.8;

    // ----------------------------------------------------------------
    // 1. Backend Songs Fetching
    // ----------------------------------------------------------------
    async function fetchSongsFromBackend() {
      try {
        const response = await fetch('/api/songs');
        if (response.ok) {
          const json = await response.json();
          if (json.data && json.data.length > 0) {
            songsList = json.data;
            console.log('✅ Loaded songs from Express backend API');
            return;
          }
        }
      } catch (err) {
        // GitHub Pages has no Express API
      }

      try {
        const localResponse = await fetch('songs.json');
        if (localResponse.ok) {
          songsList = await localResponse.json();
          console.log('ℹ️ Using local songs manifest');
        }
      } catch (err) {
        console.log('⚠️ Could not load songs catalog');
      }
    }

    // ----------------------------------------------------------------
    // 2. Search Backend API: GET /api/search?q=query
    // ----------------------------------------------------------------
    let searchDebounceTimeout = null;
    if (backendSearchInput) {
      backendSearchInput.addEventListener('input', (e) => {
        clearTimeout(searchDebounceTimeout);
        const query = e.target.value.trim();

        searchDebounceTimeout = setTimeout(async () => {
          if (!query) {
            // Reset cards visibility
            cards.forEach(card => card.style.display = 'block');
            return;
          }

          try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            if (response.ok) {
              const json = await response.json();
              const matchedSongIds = (json.data || []).map(s => s.id);
              
              cards.forEach(card => {
                const songId = parseInt(card.getAttribute('data-song-id'), 10);
                if (matchedSongIds.includes(songId)) {
                  card.style.display = 'block';
                  card.style.border = '2px solid #1bd760';
                } else {
                  card.style.display = 'none';
                  card.style.border = 'none';
                }
              });
              return;
            }
          } catch (err) {
            // Local fallback filter
          }

          cards.forEach(card => {
            const text = card.textContent.toLowerCase();
            card.style.display = text.includes(query.toLowerCase()) ? 'block' : 'none';
          });
        }, 300);
      });
    }

    if (searchNavBtn && backendSearchInput) {
      searchNavBtn.addEventListener('click', (e) => {
        e.preventDefault();
        backendSearchInput.focus();
        backendSearchInput.parentElement.style.borderColor = '#1bd760';
      });
    }

    if (homeNavBtn) {
      homeNavBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (backendSearchInput) backendSearchInput.value = '';
        cards.forEach(card => {
          card.style.display = 'block';
          card.style.border = 'none';
        });
      });
    }

    // ----------------------------------------------------------------
    // 3. Likes Backend API: GET, POST, DELETE /api/likes
    // ----------------------------------------------------------------
    async function fetchLikesFromBackend() {
      try {
        const response = await fetch('/api/likes');
        if (response.ok) {
          const json = await response.json();
          likedSongIds = json.likedSongIds || [];
          updateLikeButtonUI();
        }
      } catch (err) {}
    }

    async function toggleLikeCurrentTrack() {
      if (songsList.length === 0) return;
      const currentTrack = songsList[currentTrackIndex];
      const isAlreadyLiked = likedSongIds.includes(currentTrack.id);

      try {
        if (isAlreadyLiked) {
          const response = await fetch(`/api/likes/${currentTrack.id}`, { method: 'DELETE' });
          if (response.ok) {
            likedSongIds = likedSongIds.filter(id => id !== currentTrack.id);
          }
        } else {
          const response = await fetch('/api/likes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ songId: currentTrack.id })
          });
          if (response.ok) {
            likedSongIds.push(currentTrack.id);
          }
        }
      } catch (err) {
        // Fallback local toggle
        if (isAlreadyLiked) {
          likedSongIds = likedSongIds.filter(id => id !== currentTrack.id);
        } else {
          likedSongIds.push(currentTrack.id);
        }
      }
      updateLikeButtonUI();
    }

    function updateLikeButtonUI() {
      if (!likeBtn || songsList.length === 0) return;
      const currentTrack = songsList[currentTrackIndex];
      const isLiked = likedSongIds.includes(currentTrack.id);

      if (isLiked) {
        likeBtn.className = 'fa-solid fa-heart album-icon liked';
      } else {
        likeBtn.className = 'fa-regular fa-heart album-icon';
      }
    }

    if (likeBtn) likeBtn.addEventListener('click', toggleLikeCurrentTrack);

    if (likedSongsBtn) {
      likedSongsBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        await fetchLikesFromBackend();
        cards.forEach(card => {
          const songId = parseInt(card.getAttribute('data-song-id'), 10);
          if (likedSongIds.includes(songId)) {
            card.style.display = 'block';
            card.style.border = '1px solid #1bd760';
          } else {
            card.style.display = 'none';
          }
        });
        alert(`💚 Showing your ${likedSongIds.length} Liked Songs!`);
      });
    }

    // ----------------------------------------------------------------
    // 4. Your Library Backend API: GET /api/library
    // ----------------------------------------------------------------
    if (yourLibraryBtn) {
      yourLibraryBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
          const response = await fetch('/api/library');
          if (response.ok) {
            const json = await response.json();
            const lib = json.data;
            alert(`📚 YOUR SPOTIFY LIBRARY (Backend Connected)\n` +
                  `----------------------------------------\n` +
                  `• Created Playlists: ${lib.playlistsCount}\n` +
                  `• Liked Songs: ${lib.likedSongsCount}\n` +
                  `• Saved Albums: ${lib.savedAlbumsCount}`);
          }
        } catch (err) {
          alert(`📚 Your Library: ${userPlaylists.length} Playlists, ${likedSongIds.length} Liked Songs`);
        }
      });
    }

    // ----------------------------------------------------------------
    // 5. User Profile Backend API: GET & PUT /api/user/profile
    // ----------------------------------------------------------------
    if (userProfileBtn) {
      userProfileBtn.addEventListener('click', async () => {
        try {
          const response = await fetch('/api/user/profile');
          if (response.ok) {
            const json = await response.json();
            const prof = json.data;
            
            const newUsername = prompt(
              `👤 USER PROFILE (Backend Endpoint: /api/user/profile)\n` +
              `----------------------------------------\n` +
              `Plan: ${prof.plan}\n` +
              `Current Username: ${prof.username}\n` +
              `Current Email: ${prof.email}\n\n` +
              `Enter a new username to update profile (or click Cancel):`,
              prof.username
            );

            if (newUsername && newUsername.trim() !== "" && newUsername !== prof.username) {
              const updateRes = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: newUsername.trim() })
              });
              if (updateRes.ok) {
                const updatedJson = await updateRes.json();
                alert(`✅ Profile updated! New Username: "${updatedJson.data.username}"`);
              }
            }
          }
        } catch (err) {
          alert(`👤 User Profile: Premium Member`);
        }
      });
    }

    // ----------------------------------------------------------------
    // 6. Playlists Backend API
    // ----------------------------------------------------------------
    async function fetchPlaylistsFromBackend() {
      try {
        const response = await fetch('/api/playlists');
        if (response.ok) {
          const json = await response.json();
          userPlaylists = json.data || [];
          renderPlaylists();
        }
      } catch (err) {}
    }

    async function createNewPlaylist() {
      const playlistName = prompt("Enter a name for your new playlist:", `My Playlist #${userPlaylists.length + 1}`);
      if (!playlistName || playlistName.trim() === "") return;

      try {
        const response = await fetch('/api/playlists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: playlistName.trim(), description: 'Custom Playlist' })
        });
        
        if (response.ok) {
          const json = await response.json();
          userPlaylists.push(json.data);
          renderPlaylists();
          alert(`🎉 Playlist "${json.data.name}" created successfully!`);
        }
      } catch (err) {
        userPlaylists.push({ id: Date.now(), name: playlistName.trim(), description: 'Custom Playlist' });
        renderPlaylists();
      }
    }

    async function deletePlaylist(id, e) {
      e.stopPropagation();
      try {
        await fetch(`/api/playlists/${id}`, { method: 'DELETE' });
      } catch (err) {}
      userPlaylists = userPlaylists.filter(p => p.id !== id);
      renderPlaylists();
    }

    function renderPlaylists() {
      if (!userPlaylistsSection) return;
      userPlaylistsSection.innerHTML = '';
      if (userPlaylists.length === 0) return;

      userPlaylists.forEach(pl => {
        const div = document.createElement('div');
        div.className = 'playlist-item';
        div.innerHTML = `
          <div class="playlist-info">
            <span class="playlist-item-title"><i class="fa-solid fa-list-check" style="margin-right:6px;"></i>${pl.name}</span>
            <span class="playlist-item-desc">${pl.description || 'Playlist'}</span>
          </div>
          <i class="fa-solid fa-trash delete-playlist-btn" title="Delete playlist"></i>
        `;

        div.querySelector('.delete-playlist-btn').addEventListener('click', (e) => deletePlaylist(pl.id, e));
        div.addEventListener('click', () => {
          alert(`▶ Playing playlist "${pl.name}"`);
          loadTrack(0);
          playTrack();
        });

        userPlaylistsSection.appendChild(div);
      });
    }

    if (createPlaylistBtn) createPlaylistBtn.addEventListener('click', createNewPlaylist);
    if (addPlaylistPlus) addPlaylistPlus.addEventListener('click', createNewPlaylist);

    // ----------------------------------------------------------------
    // 7. Audio Player Functions
    // ----------------------------------------------------------------
    function formatTime(seconds) {
      if (isNaN(seconds) || seconds < 0) return "00:00";
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function loadTrack(index) {
      if (index < 0 || index >= songsList.length) return;
      currentTrackIndex = index;
      const track = songsList[currentTrackIndex];

      audio.src = track.audioUrl;
      albumImg.src = track.coverUrl;
      songTitleEl.textContent = track.title;
      songArtistEl.textContent = track.artist;
      progressBar.value = 0;
      currTimeEl.textContent = "00:00";
      totTimeEl.textContent = formatTime(track.duration || 0);

      cards.forEach(card => card.classList.remove('active-card'));
      const activeCards = document.querySelectorAll(`.card[data-song-id="${track.id}"]`);
      activeCards.forEach(c => c.classList.add('active-card'));

      updateLikeButtonUI();
    }

    function playTrack() {
      audio.play().then(() => {
        isPlaying = true;
        playPauseBtn.classList.remove('fa-circle-play');
        playPauseBtn.classList.add('fa-circle-pause');
      }).catch(err => {});
    }

    function pauseTrack() {
      audio.pause();
      isPlaying = false;
      playPauseBtn.classList.remove('fa-circle-pause');
      playPauseBtn.classList.add('fa-circle-play');
    }

    function togglePlay() {
      if (isPlaying) pauseTrack();
      else playTrack();
    }

    function nextTrack() {
      if (isShuffle) {
        let randomIndex = Math.floor(Math.random() * songsList.length);
        if (randomIndex === currentTrackIndex && songsList.length > 1) {
          randomIndex = (currentTrackIndex + 1) % songsList.length;
        }
        currentTrackIndex = randomIndex;
      } else {
        currentTrackIndex = (currentTrackIndex + 1) % songsList.length;
      }
      loadTrack(currentTrackIndex);
      playTrack();
    }

    function prevTrack() {
      currentTrackIndex = (currentTrackIndex - 1 + songsList.length) % songsList.length;
      loadTrack(currentTrackIndex);
      playTrack();
    }

    playPauseBtn.addEventListener('click', togglePlay);
    nextBtn.addEventListener('click', nextTrack);
    prevBtn.addEventListener('click', prevTrack);

    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        isShuffle = !isShuffle;
        shuffleBtn.classList.toggle('active-icon', isShuffle);
      });
    }

    if (repeatBtn) {
      repeatBtn.addEventListener('click', () => {
        isRepeat = !isRepeat;
        audio.loop = isRepeat;
        repeatBtn.classList.toggle('active-icon', isRepeat);
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          if (document.exitFullscreen) document.exitFullscreen();
        }
      });
    }

    cards.forEach(card => {
      card.addEventListener('click', () => {
        const songId = parseInt(card.getAttribute('data-song-id'), 10);
        const targetIndex = songsList.findIndex(s => s.id === songId);
        if (targetIndex !== -1) {
          if (currentTrackIndex === targetIndex && isPlaying) {
            pauseTrack();
          } else {
            loadTrack(targetIndex);
            playTrack();
          }
        }
      });
    });

    audio.addEventListener('timeupdate', () => {
      if (audio.duration) {
        const progressPercent = (audio.currentTime / audio.duration) * 100;
        progressBar.value = progressPercent;
        currTimeEl.textContent = formatTime(audio.currentTime);
        totTimeEl.textContent = formatTime(audio.duration);
      }
    });

    audio.addEventListener('ended', () => {
      if (!isRepeat) nextTrack();
    });

    audio.addEventListener('loadedmetadata', () => {
      totTimeEl.textContent = formatTime(audio.duration);
    });

    progressBar.addEventListener('input', (e) => {
      if (audio.duration) {
        const seekTime = (e.target.value / 100) * audio.duration;
        audio.currentTime = seekTime;
      }
    });

    volumeBar.addEventListener('input', (e) => {
      const vol = e.target.value / 100;
      audio.volume = vol;
      if (vol === 0) {
        volumeIcon.className = 'fa-solid fa-volume-xmark control-icon';
        isMuted = true;
      } else if (vol < 0.5) {
        volumeIcon.className = 'fa-solid fa-volume-low control-icon';
        isMuted = false;
      } else {
        volumeIcon.className = 'fa-solid fa-volume-high control-icon';
        isMuted = false;
      }
    });

    volumeIcon.addEventListener('click', () => {
      if (isMuted) {
        audio.volume = previousVolume;
        volumeBar.value = previousVolume * 100;
        volumeIcon.className = previousVolume > 0.5 ? 'fa-solid fa-volume-high control-icon' : 'fa-solid fa-volume-low control-icon';
        isMuted = false;
      } else {
        previousVolume = audio.volume || 0.8;
        audio.volume = 0;
        volumeBar.value = 0;
        volumeIcon.className = 'fa-solid fa-volume-xmark control-icon';
        isMuted = true;
      }
    });

    // ----------------------------------------------------------------
    // Initial Startup
    // ----------------------------------------------------------------
    fetchSongsFromBackend().then(() => {
      loadTrack(0);
      audio.volume = 0.8;
    });
    fetchLikesFromBackend();
    fetchPlaylistsFromBackend();
  });
}

/*
 * El Arco — Anuel AA Photoreal Cinematic World Engine
 * Zero-black-frame living video transitions (desktop & mobile),
 * era-synchronized audio crossfading, buttery WebGL2 boutique rack,
 * perspective vinyl crate lift, and unboxed editorial captions.
 */
(function () {
  const DATA = window.EL_ARCO_DATA;
  const CREW = window.EL_ARCO_CREW || [];

  const stage = document.getElementById("stage");
  const frame = document.getElementById("frame");
  const plate = document.getElementById("plate");
  const worldLayer = document.getElementById("world-layer");
  const wardrobeCanvas = document.getElementById("wardrobe-canvas");
  const wardrobeInspect = document.getElementById("wardrobe-inspect");
  const hookMarker = document.getElementById("hook-marker");

  const backBtn = document.getElementById("back-btn");
  const hubBtn = document.getElementById("hub-btn");
  const roomsBtn = document.getElementById("rooms-btn");
  const viewAllBtn = document.getElementById("view-all-btn");
  const audioBtn = document.getElementById("audio-btn");
  const monogramBtn = document.getElementById("monogram-btn");
  const hintEl = document.getElementById("hint");

  const capEl = document.getElementById("caption");
  const capEyebrow = document.getElementById("cap-eyebrow");
  const capTitle = document.getElementById("cap-title");
  const capNote = document.getElementById("cap-note");
  const capLinks = document.getElementById("cap-links");

  const coldOpenUI = document.getElementById("cold-open-ui");
  const phoneHandle = document.getElementById("phone-handle");
  const phonePrompt = document.getElementById("phone-prompt");
  const skipArchBtn = document.getElementById("skip-arch-btn");
  const skipHubBtn = document.getElementById("skip-hub-btn");
  const phoneBridge = document.getElementById("phone-bridge");
  const goldVeil = document.getElementById("gold-veil");
  const isTouchDevice = () =>
    (window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches) ||
    (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);
  if (isTouchDevice()) {
    document.documentElement.classList.add("is-touch");
  }

  const endCardUI = document.getElementById("end-card-ui");
  const playRhlm2Btn = document.getElementById("play-rhlm2-btn");
  const replayWorldBtn = document.getElementById("replay-world-btn");

  const drawer = document.getElementById("collection-drawer");
  const drawerGrid = document.getElementById("drawer-grid");
  const closeDrawerBtn = document.getElementById("close-drawer-btn");

  const roomDialog = document.getElementById("room-dialog");
  const closeDialogBtn = document.getElementById("close-dialog-btn");

  const state = {
    scene: "cold-open",
    activeVideo: null,
    wardrobe: null,
    crate: null,
    merchImages: null,
    panX: 0,
    panY: 0,
    maxPanX: 0,
    zoom: 1,
    audioUnlocked: false,
    muted: false,
    currentAudio: null,
    currentAudioUrl: "",
    hintShown: {},
    cutsceneTimer: null,
    bridgeTimer: null,
    streetArrived: false,
    arrivalPlayed: false,
    navToken: 0,
    onStreetWalkToArch: null,
    history: []
  };

  /* -------------------- Responsive 16:9 Frame Sizing -------------------- */
  function isMobile() {
    return window.innerWidth <= 760;
  }
  function isPortrait() { return window.innerHeight > window.innerWidth; }

  function layoutFrame() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = state.scene === "era-2" ? 4 / 3 : 16 / 9;
    let fw, fh;
    if (vw / vh >= aspect) {
      fw = vw;
      fh = vw / aspect;
    } else {
      fh = vh;
      fw = vh * aspect;
    }
    // On mobile portrait, allow smooth horizontal pan across the 16:9 filmed plate
    frame.style.width = Math.round(fw) + "px";
    frame.style.height = Math.round(fh) + "px";
    state.maxPanX = Math.max(0, (fw - vw) / 2);
    if (state.scene === "era-2") {
      // Favor the lower street on landscape screens, leaving room beneath the storefronts for captions.
      state.panY = fh > vh ? -Math.min((fh - vh) / 2, fh * 0.04) : 0;
    }
    state.panX = Math.max(-state.maxPanX, Math.min(state.maxPanX, state.panX));
    applyTransform();
    if (state.wardrobe) state.wardrobe.resize();
    if (state.crate) state.crate.resize();
  }

  function applyTransform() {
    frame.style.setProperty("--pan-x", state.panX.toFixed(1) + "px");
    frame.style.setProperty("--pan-y", state.panY.toFixed(1) + "px");
    frame.style.setProperty("--zoom", String(state.zoom));
  }

  function centerPlateX(normX) {
    const fw = frame.clientWidth || window.innerWidth;
    const offset = (0.5 - normX) * fw;
    state.panX = Math.max(-state.maxPanX, Math.min(state.maxPanX, offset));
    applyTransform();
  }

  window.addEventListener("resize", () => {
    layoutFrame();
    if (state.scene === "era-2") centerPlateX(isMobile() ? 0.163 : (isPortrait() ? 0.28 : 0.5));
    if (state.scene === "la-calle") centerPlateX((isMobile() || isPortrait()) ? 0.32 : 0.5);
  });

  /* -------------------- Era Audio Crossfader -------------------- */
  function fadeAudio(audio, targetVol, ms, onDone) {
    if (!audio) { if (onDone) onDone(); return; }
    const startVol = audio.volume;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / Math.max(1, ms));
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t < 1) {
        requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    }
    requestAnimationFrame(step);
  }

  function playTrack(url, opts) {
    opts = opts || {};
    if (!url || !state.audioUnlocked) return;
    if (state.currentAudioUrl === url && state.currentAudio && !state.currentAudio.paused) {
      if (!state.muted) fadeAudio(state.currentAudio, opts.volume || 0.42, 600);
      return;
    }
    const prev = state.currentAudio;
    if (prev) {
      fadeAudio(prev, 0, opts.fadeMs || 900, () => {
        try { prev.pause(); } catch (_) {}
      });
    }
    const next = new Audio(url);
    next.crossOrigin = "anonymous";
    next.loop = opts.loop !== false;
    next.volume = 0;
    state.currentAudio = next;
    state.currentAudioUrl = url;
    const target = state.muted ? 0 : (opts.volume || 0.42);
    next.play().then(() => {
      fadeAudio(next, target, opts.fadeMs || 1100);
    }).catch(() => {});
  }

  function toggleMute() {
    state.audioUnlocked = true;
    state.muted = !state.muted;
    audioBtn.textContent = state.muted ? "Sound Off" : "Sound On";
    audioBtn.setAttribute("aria-pressed", String(state.muted));
    if (state.currentAudio) {
      fadeAudio(state.currentAudio, state.muted ? 0 : 0.42, 350);
    } else if (!state.muted) {
      const isEra1 = state.scene === "la-calle" || state.scene === "la-tienda";
      playTrack(isEra1 ? DATA.audio.era1Primary.url : DATA.audio.era2Primary.url);
    }
  }
  audioBtn.addEventListener("click", toggleMute);

  /* -------------------- Editorial Captions & Hints -------------------- */
  function setCaption(cfg) {
    if (!cfg) {
      capEl.classList.remove("is-shown");
      return;
    }
    capEl.classList.toggle("is-era1", !!cfg.era1);
    capEyebrow.textContent = cfg.eyebrow || "";
    const prevMark = capEl.querySelector(".cap-brand-mark");
    if (prevMark) prevMark.remove();
    if (cfg.brandMark) {
      const m = document.createElement("img");
      m.className = "cap-brand-mark";
      m.src = cfg.brandMark;
      m.alt = cfg.brandMarkAlt || "Real Hasta la Muerte";
      capEl.insertBefore(m, capTitle);
    }
    capTitle.textContent = cfg.title || "";
    capNote.textContent = cfg.note || "";
    capLinks.innerHTML = "";
    (cfg.links || []).forEach((lnk) => {
      if (lnk.href) {
        const a = document.createElement("a");
        a.href = lnk.href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = lnk.label;
        capLinks.appendChild(a);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = lnk.label;
        btn.addEventListener("click", lnk.onClick);
        capLinks.appendChild(btn);
      }
    });
    requestAnimationFrame(() => capEl.classList.add("is-shown"));
  }

  function showHint(key, text) {
    if (state.hintShown[key]) return;
    state.hintShown[key] = true;
    hintEl.textContent = text;
    hintEl.classList.add("is-shown");
    clearTimeout(hintEl._t);
    hintEl._t = setTimeout(() => hintEl.classList.remove("is-shown"), 4200);
  }

  /* -------------------- Smooth Dual-Plate Crossfader -------------------- */
  function swapPlate(src, opts) {
    opts = opts || {};
    const token = opts.token != null ? opts.token : state.navToken;
    // Remove any superseded incoming overlays
    frame.querySelectorAll("img.plate-incoming").forEach((el) => {
      try { el.remove(); } catch (_) {}
    });

    if (opts.immediate || plate.getAttribute("src") === src) {
      plate.src = src;
      return;
    }

    const incoming = document.createElement("img");
    incoming.className = "plate plate-incoming";
    incoming.alt = "";
    incoming.src = src;

    let done = false;
    function commit() {
      if (done) return;
      done = true;
      if (token !== state.navToken) {
        try { incoming.remove(); } catch (_) {}
        return;
      }
      frame.insertBefore(incoming, plate.nextSibling);
      requestAnimationFrame(() => {
        if (token !== state.navToken) {
          try { incoming.remove(); } catch (_) {}
          return;
        }
        incoming.classList.add("is-visible");
        setTimeout(() => {
          if (token === state.navToken) {
            plate.src = src;
          }
          try { incoming.remove(); } catch (_) {}
        }, 460);
      });
    }

    if (incoming.decode) {
      incoming.decode().then(commit).catch(commit);
    } else {
      incoming.addEventListener("load", commit, { once: true });
      incoming.addEventListener("error", commit, { once: true });
    }
    setTimeout(commit, 350);
  }

  /* -------------------- Zero-Black-Frame Living Video Swapper -------------------- */
  function swapVideo(src, opts) {
    opts = opts || {};
    const token = opts.token != null ? opts.token : state.navToken;
    const prevVideos = Array.from(frame.querySelectorAll("video.scene-vid"));

    if (!src) {
      prevVideos.forEach((v) => {
        v.classList.remove("is-visible", "is-front");
        setTimeout(() => {
          try { v.pause(); v.remove(); } catch (_) {}
        }, 560);
      });
      state.activeVideo = null;
      return null;
    }

    const vid = document.createElement("video");
    vid.className = "scene-vid is-front";
    vid.src = src;
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    vid.autoplay = true;
    vid.loop = opts.loop !== false;
    vid.preload = "auto";
    if (opts.poster) vid.poster = opts.poster;

    frame.insertBefore(vid, wardrobeCanvas);
    state.activeVideo = vid;

    let revealed = false;
    function reveal() {
      if (revealed) return;
      revealed = true;
      if (token !== state.navToken) {
        try { vid.pause(); vid.remove(); } catch (_) {}
        return;
      }
      vid.classList.add("is-visible");
      prevVideos.forEach((v) => {
        if (v !== vid) {
          v.classList.remove("is-front");
          setTimeout(() => {
            try { v.pause(); v.remove(); } catch (_) {}
          }, 580);
        }
      });
      if (opts.plateAfterReveal) {
        const nextPlate = opts.plateAfterReveal;
        setTimeout(() => {
          if (token === state.navToken && state.activeVideo === vid) {
            plate.src = nextPlate;
          }
        }, 540);
      }
      if (opts.onReveal) opts.onReveal();
    }

    if (typeof vid.requestVideoFrameCallback === "function") {
      vid.requestVideoFrameCallback(() => reveal());
    }
    vid.addEventListener("loadeddata", () => requestAnimationFrame(reveal), { once: true });
    vid.addEventListener("canplay", () => requestAnimationFrame(reveal), { once: true });
    setTimeout(reveal, 650);

    if (opts.onEnded) {
      vid.addEventListener("ended", () => {
        if (token === state.navToken) opts.onEnded();
      }, { once: true });
    }

    vid.play().catch(() => { reveal(); });
    return vid;
  }

  /* -------------------- Hotspot Helper -------------------- */
  function clearWorld() {
    worldLayer.innerHTML = "";
    if (state.wardrobe) {
      state.wardrobe.unmount();
      state.wardrobe = null;
    }
    if (state.crate) {
      state.crate.unmount();
      state.crate = null;
    }
    stage.classList.remove("is-inspecting");
    viewAllBtn.hidden = true;
    closeDrawer();
    clearTimeout(state.cutsceneTimer);
    hintEl.classList.remove("is-shown");
    clearTimeout(hintEl._t);
  }

  let touchTapAt = null;

  function addHotspot(cfg) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hotspot" + (cfg.blue ? " is-blue" : "");
    btn.style.left = (cfg.x * 100) + "%";
    btn.style.top = (cfg.y * 100) + "%";
    btn.style.width = (cfg.w * 100) + "%";
    btn.style.height = (cfg.h * 100) + "%";
    btn.setAttribute("aria-label", cfg.label);
    if (cfg.beacon !== false) {
      const b = document.createElement("span");
      b.className = "beacon";
      btn.appendChild(b);
      if (cfg.bx != null) {
        const lx = ((cfg.bx - cfg.x) / cfg.w) * 100;
        const ly = ((cfg.by - cfg.y) / cfg.h) * 100;
        b.style.left = lx.toFixed(2) + "%";
        b.style.top = ly.toFixed(2) + "%";
      }
      const l = document.createElement("span");
      l.className = "spot-label" + (cfg.signed ? " is-signed-label" : "");
      l.textContent = cfg.label;
      btn.appendChild(l);
      if (cfg.signed) btn.classList.add("is-signed");
      if (cfg.labelAbove) l.classList.add("is-above");
      if (cfg.labelLift) l.classList.add("is-lifted");
      if (cfg.labelPlaque) l.classList.add("is-plaque");
      if (cfg.labelAlign === "end") l.classList.add("is-end");
      if (cfg.bx != null) {
        l.style.left = (((cfg.bx - cfg.x) / cfg.w) * 100).toFixed(2) + "%";
        const ly = ((cfg.by - cfg.y) / cfg.h) * 100;
        if (cfg.labelAbove) l.style.bottom = "calc(" + (100 - ly).toFixed(2) + "% + 14px)";
        else l.style.top = "calc(" + ly.toFixed(2) + "% + 14px)";
      }
    }
    let lastFiredAt = 0;
    let tapStart = null;
    const fireHotspot = (e) => {
      const now = performance.now();
      if (now - lastFiredAt < 420) return;
      lastFiredAt = now;
      if (e) e.stopPropagation();
      cfg.onClick();
    };
    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      }
    }, { passive: true });
    btn.addEventListener("pointerup", (e) => {
      // Touch taps are handled by the click that follows. Acting here navigated
      // before the compatibility click, which then landed on whatever the new
      // room had under the finger (wrong item, or Back -> La Llamada intro card).
      if ((e.pointerType === "touch" || e.pointerType === "pen") && tapStart) {
        const dist = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
        tapStart = null;
        if (dist < 22) touchTapAt = { x: e.clientX, y: e.clientY, t: performance.now(), btn };
      }
    });
    btn.addEventListener("pointercancel", () => { tapStart = null; });
    btn.addEventListener("click", (e) => {
      fireHotspot(e);
    });
    worldLayer.appendChild(btn);
    return btn;
  }

  /* -------------------- Preload Garment WebPs -------------------- */
  function loadMerchImages() {
    if (state.merchImages) return Promise.resolve(state.merchImages);
    return Promise.all(
      DATA.merch.map((item) => new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ item, image: img });
        img.onerror = () => resolve({ item, image: null });
        img.src = item.img;
      }))
    ).then((loaded) => {
      state.merchImages = loaded;
      return loaded;
    });
  }

  /* -------------------- Boutique Drawer -------------------- */
  function buildDrawer() {
    drawerGrid.innerHTML = "";
    DATA.merch.forEach((m, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "drawer-card";
      card.innerHTML = `<img src="${m.img}" alt="${m.title}" /><span class="d-title">${m.title}</span><span class="d-meta">${m.eyebrow}</span>`;
      card.addEventListener("click", () => {
        closeDrawer();
        if (state.wardrobe) {
          state.wardrobe.inspect(idx);
          const item = DATA.merch[idx];
          if (item) showGarmentCaption(item);
          stage.classList.add("is-inspecting");
        }
      });
      drawerGrid.appendChild(card);
    });
  }
  function openDrawer() {
    buildDrawer();
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  }
  viewAllBtn.addEventListener("click", openDrawer);
  closeDrawerBtn.addEventListener("click", closeDrawer);

  function showGarmentCaption(item) {
    setCaption({
      eyebrow: item.eyebrow,
      title: item.title,
      note: item.note,
      links: [
        {
          label: "Shop",
          href: item.shopUrl || "https://music.amazon.com/merch/artists/B00XV6QBPI"
        },
        {
          label: "Return to rack",
          onClick: () => {
            if (state.wardrobe) state.wardrobe.returnToRack();
            stage.classList.remove("is-inspecting");
            setBoutiqueDefaultCaption();
          }
        }
      ]
    });
  }

  function inspectGarment(index) {
    if (!state.wardrobe) return;
    state.wardrobe.inspect(index);
    const item = DATA.merch[index];
    if (item) showGarmentCaption(item);
    stage.classList.add("is-inspecting");
  }

  function setBoutiqueDefaultCaption() {
    setCaption({
      eyebrow: "Era II · Real Hasta la Muerte Boutique",
      title: "Real Hasta la Muerte Boutique",
      note: "The 2018 hoodie reborn as a luxury house. Slide horizontally to glide through the rail, or pull down on any garment to inspect and shop.",
      links: [
        { label: "Shop Official RHLM2 Merch Store ↗", href: "https://music.amazon.com/merch/artists/B00XV6QBPI" }
      ]
    });
  }

  /* -------------------- Scene Router -------------------- */
  function hideBridge() {
    if (state.bridgeTimer) {
      clearTimeout(state.bridgeTimer);
      state.bridgeTimer = null;
    }
    if (phoneBridge) {
      phoneBridge.classList.remove("is-active");
      phoneBridge.setAttribute("aria-hidden", "true");
    }
  }

  function openRoomDialog() {
    roomDialog.classList.add("is-open");
    roomDialog.setAttribute("aria-hidden", "false");
    roomDialog.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.classList.toggle("is-current", btn.dataset.goto === state.scene);
    });
  }

  if (hubBtn) {
    hubBtn.addEventListener("click", () => {
      state.audioUnlocked = true;
      go("era-2");
    });
  }
  if (roomsBtn) {
    roomsBtn.addEventListener("click", openRoomDialog);
  }

  function go(sceneName, opts) {
    opts = opts || {};
    // Aliases for removed or renamed rooms so any deep link still lands cleanly
    if (sceneName === "la-mesa") sceneName = "rhlm2-sessions";
    if (sceneName === "el-mural") sceneName = "era-2";
    if (sceneName === "mirror") sceneName = "era-2";

    if (!opts.fromPhoneBridge) {
      hideBridge();
    } else {
      setTimeout(hideBridge, 260);
    }

    const prev = state.scene;
    if (!opts.fromBack && prev && prev !== sceneName) {
      state.history.push(prev);
      if (state.history.length > 20) state.history.shift();
    }

    state.navToken += 1;
    const token = state.navToken;
    state.onStreetWalkToArch = null;

    clearWorld();
    state.scene = sceneName;
    stage.dataset.scene = sceneName;
    capEl.classList.toggle("is-estudio", sceneName === "el-estudio");
    state.panX = 0;
    state.panY = 0;
    state.zoom = 1;
    if ((prev === "era-2") !== (sceneName === "era-2")) {
      frame.style.transition = "none";
      layoutFrame();
      void frame.offsetWidth;
      requestAnimationFrame(() => { frame.style.transition = ""; });
    }
    applyTransform();

    coldOpenUI.classList.toggle("is-hidden", sceneName !== "cold-open");
    endCardUI.classList.toggle("is-shown", sceneName === "end-card");
    endCardUI.setAttribute("aria-hidden", String(sceneName !== "end-card"));

    if (sceneName === "cold-open") {
      backBtn.hidden = true;
      swapPlate("assets/plates/cold-open-phone.jpg", { token });
      swapVideo(null, { token });
      setCaption(null);
      return;
    }

    if (sceneName === "la-calle") {
      backBtn.hidden = false;
      backBtn.textContent = "← La Llamada";
      backBtn.onclick = () => go("cold-open", { fromBack: true });
      playTrack(DATA.audio.era1Primary.url, { volume: 0.42 });

      function showStreetInteractive(fromSettle) {
        if (token !== state.navToken) return;
        clearWorld();
        if (fromSettle) {
          plate.src = "assets/plates/era1-street-hold.jpg";
        } else {
          swapPlate("assets/plates/era1-street-hold.jpg", { token });
        }
        swapVideo(null, { token });

        const glow = document.createElement("div");
        glow.className = "arch-sign-glow";
        glow.setAttribute("aria-hidden", "true");
        worldLayer.appendChild(glow);

        layoutFrame();
        centerPlateX((isMobile() || isPortrait()) ? 0.32 : 0.5);

        addHotspot({
          x: 0.01, y: 0.10, w: 0.29, h: 0.66,
          label: "La Tienda de Discos",
          bx: 0.145, by: 0.42,
          blue: true,
          onClick: () => go("la-tienda")
        });
        addHotspot({
          x: 0.54, y: 0.12, w: 0.23, h: 0.44,
          label: "Walk Through El Arco → 2026",
          bx: 0.655, by: 0.32,
          onClick: () => walkToArch()
        });

        setCaption({
          era1: true,
          eyebrow: "Era I · Carolina, Puerto Rico · 2018",
          title: "La Calle",
          note: "Release night on a humid blue street. Anuel holds mid-street between La Tienda de Discos and the glowing Real Hasta la Muerte 2 arch.",
          links: [
            { label: "La Tienda de Discos", onClick: () => go("la-tienda") },
            { label: "Walk Through El Arco → 2026", onClick: () => walkToArch() }
          ]
        });
        showHint("la-calle", isTouchDevice() ? "Tap La Tienda de Discos or El Arco · Swipe to look around" : "Click La Tienda de Discos or El Arco to walk through into 2026");
      }

      function walkToArch() {
        if (state.scene !== "la-calle") return;
        state.navToken += 1;
        const walkToken = state.navToken;
        state.onStreetWalkToArch = null;
        clearWorld();
        playTrack(DATA.audio.era2Primary.url, { volume: 0.48, fadeMs: 1800 });
        // Center the mobile viewport on Anuel and El Arco during the forward walk
        centerPlateX(0.5);
        // Keep era1-street-hold.jpg as the plate until street-walk-to-arch.mp4 has revealed (zero arch flash!)
        setCaption({
          eyebrow: "El Arco · 2018 → 2026",
          title: "Walking Into the Gold",
          note: "Following Anuel down Carolina straight into Real Hasta la Muerte II.",
          links: [
            { label: "Skip to El Arco →", onClick: () => go("arch-cross") }
          ]
        });
        let done = false;
        const finish = () => {
          if (done || walkToken !== state.navToken) return;
          done = true;
          if (goldVeil) {
            goldVeil.classList.add("is-bloom");
            setTimeout(() => {
              if (walkToken !== state.navToken) {
                goldVeil.classList.remove("is-bloom");
                return;
              }
              go("arch-cross", { fromArchWalk: true });
              setTimeout(() => goldVeil.classList.remove("is-bloom"), 180);
            }, 220);
          } else {
            go("arch-cross", { fromArchWalk: true });
          }
        };
        swapVideo("assets/video/street-walk-to-arch.mp4", {
          token: walkToken,
          loop: false,
          poster: "assets/plates/era1-street-hold.jpg",
          plateAfterReveal: "assets/plates/arch-front-rhlm2.jpg",
          onEnded: finish
        });
        state.cutsceneTimer = setTimeout(finish, 6000);
      }

      state.onStreetWalkToArch = walkToArch;

      if (!state.streetArrived && !opts.fromBack) {
        state.streetArrived = true;
        // Start on era1-street-branded.jpg (matches street-walk-hold.mp4 frame 0, MAD=2.4)
        swapPlate("assets/plates/era1-street-branded.jpg", { token, immediate: !!opts.fromPhoneBridge });
        layoutFrame();
        centerPlateX((isMobile() || isPortrait()) ? 0.32 : 0.5);
        setCaption({
          era1: true,
          eyebrow: "Era I · Carolina, Puerto Rico · 2018",
          title: "La Calle",
          note: "Release night on a humid blue street — Anuel walks toward the Real Hasta la Muerte 2 arch.",
          links: [
            { label: "La Tienda de Discos", onClick: () => go("la-tienda") },
            { label: "Walk Through El Arco → 2026", onClick: () => walkToArch() }
          ]
        });
        let settled = false;
        const settle = () => {
          if (settled || token !== state.navToken) return;
          settled = true;
          showStreetInteractive(true);
        };
        swapVideo("assets/video/street-walk-hold.mp4", {
          token,
          loop: false,
          poster: "assets/plates/era1-street-branded.jpg",
          plateAfterReveal: "assets/plates/era1-street-hold.jpg",
          onEnded: settle
        });
        state.cutsceneTimer = setTimeout(settle, 5200);
      } else {
        showStreetInteractive(false);
      }
      return;
    }

    if (sceneName === "la-tienda") {
      backBtn.hidden = false;
      backBtn.textContent = "← La Calle";
      backBtn.onclick = () => go("la-calle", { fromBack: true });
      swapPlate("assets/plates/era1-record-shop.jpg", { token });
      swapVideo(null, { token });
      playTrack(DATA.audio.era1Primary.url, { volume: 0.34 });

      const crate = new window.AnuelCrate();
      const mobile = isMobile();
      crate.mount(worldLayer, {
        mobile,
        albums: DATA.albums,
        slots: mobile ? DATA.crateGeometry.slotsMobile : DATA.crateGeometry.slotsDesktop,
        well: DATA.crateGeometry.well,
        lip: DATA.crateGeometry.lip,
        plateSrc: "assets/plates/era1-record-shop.jpg"
      });
      state.crate = crate;

      setCrateDefaultCaption();
      showHint("la-tienda", "Tap or pull up a record · Swipe sideways to browse crate");
      return;
    }

    if (sceneName === "arch-cross") {
      backBtn.hidden = false;
      const cameFromCourtyard = prev === "era-2";
      backBtn.textContent = cameFromCourtyard ? "← El Patio" : "← La Calle";
      layoutFrame();
      centerPlateX(0.5);
      backBtn.onclick = () => go(cameFromCourtyard ? "era-2" : "la-calle", { fromBack: true });

      if (opts.fromArchWalk) {
        // Outgoing street-walk-to-arch.mp4 is already covering the frame on the exact matching arch end frame
        plate.src = "assets/plates/arch-front-rhlm2.jpg";
      } else {
        swapPlate("assets/plates/arch-front-rhlm2.jpg", { token });
      }
      swapVideo("assets/video/arch-living-loop.mp4", {
        token,
        loop: true,
        poster: "assets/plates/arch-front-rhlm2.jpg",
        plateAfterReveal: "assets/plates/arch-front-rhlm2.jpg"
      });
      playTrack(DATA.audio.era2Primary.url, { volume: 0.48, fadeMs: 1800 });

      const enterCourtyard = () => go("era-2", { playArrival: !state.arrivalPlayed });

      addHotspot({
        x: 0.34, y: 0.30, w: 0.32, h: 0.62,
        label: "Enter El Patio de Oro →",
        bx: 0.50, by: 0.62,
        onClick: enterCourtyard
      });

      setCaption({
        eyebrow: "El Arco · 2018 → 2026",
        brandMark: "assets/brand/rhlm-solid-gold.png",
        brandMarkAlt: "Real Hasta la Muerte",
        title: "Eight Years, One Vow",
        note: "The cold cobalt of 2018 Carolina opens straight into the gold of El Patio de Oro — boutique, studio, RHLM II sessions, and his Cybertruck arriving inside.",
        links: [
          { label: "Walk Through into El Patio →", onClick: enterCourtyard },
          { label: "← Back to 2018 Street", onClick: () => go("la-calle", { fromBack: true }) }
        ]
      });
      showHint("arch-cross", isTouchDevice() ? "Tap the golden archway to enter El Patio de Oro" : "Click through the golden archway into El Patio de Oro");
      return;
    }

    if (sceneName === "era-2") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Arco";
      backBtn.onclick = () => go("arch-cross", { fromBack: true });
      playTrack(DATA.audio.era2Primary.url, { volume: 0.42 });

      layoutFrame();
      centerPlateX(isMobile() ? 0.163 : (isPortrait() ? 0.28 : 0.5));

      function showCourtyardHub(immediatePlate) {
        if (token !== state.navToken) return;
        clearWorld();
        centerPlateX(isMobile() ? 0.163 : (isPortrait() ? 0.28 : 0.5));
        if (immediatePlate) {
          plate.src = "assets/plates/era2-courtyard-cybertruck-full.jpg";
        } else {
          swapPlate("assets/plates/era2-courtyard-cybertruck-full.jpg", { token });
        }
        swapVideo(null, { token });

        addHotspot({ x: 0.06, y: 0.31, w: 0.21, h: 0.40, label: "Real Hasta la Muerte Boutique", signed: true, onClick: () => go("la-boutique") });
        addHotspot({ x: 0.350, y: 0.36, w: 0.13, h: 0.34, label: "El Estudio", signed: true, onClick: () => go("el-estudio") });
        addHotspot({ x: 0.535, y: 0.39, w: 0.16, h: 0.275, label: "RHLM II · Sessions", bx: 0.60, by: 0.48, signed: true, onClick: () => go("rhlm2-sessions") });
        addHotspot({ x: 0.75, y: 0.23, w: 0.15, h: 0.32, label: "El Arco · 2018 → 2026", bx: 0.825, by: 0.40, onClick: () => go("arch-cross") });
        addHotspot({ x: 0.585, y: 0.55, w: 0.335, h: 0.205, label: "Tesla Cybertruck · Finale", bx: 0.88, by: 0.62, labelAlign: "end", onClick: () => go("finale") });

        setCaption({
          eyebrow: "Era II · Real Hasta La Muerte II · 2026",
          title: "El Patio de Oro",
          note: "Same island, eight years later. Every doorway around El Arco holds what the vow built — the boutique, the studio, the RHLM II sessions, and his Cybertruck parked at the curb.",
          links: [
            { label: "RHLM Boutique", onClick: () => go("la-boutique") },
            { label: "El Estudio", onClick: () => go("el-estudio") },
            { label: "RHLM II Sessions", onClick: () => go("rhlm2-sessions") },
            { label: "Cybertruck Finale", onClick: () => go("finale") }
          ]
        });
        showHint("era-2", isTouchDevice() ? "Tap any glowing doorway or the Cybertruck · Swipe across courtyard" : "Enter any storefront, step through El Arco, or tap the Cybertruck");
      }

      if (opts.playArrival && !state.arrivalPlayed) {
        state.arrivalPlayed = true;
        let arrived = false;
        const skipToHub = () => {
          if (arrived || token !== state.navToken) return;
          arrived = true;
          if (state.cutsceneTimer) { clearTimeout(state.cutsceneTimer); state.cutsceneTimer = null; }
          showCourtyardHub(true);
        };
        const arrivalShots = [
          {
            src: "assets/video/courtyard-arrival-pullup.mp4",
            mobileX: 0.72,
            poster: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            plateAfterReveal: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            maxMs: 4900,
            eyebrow: "El Patio de Oro · Arrival · 2026",
            title: "The Cybertruck Pulls Up",
            note: "Pulling smoothly into the curb outside El Estudio and the RHLM II Sessions."
          },
          {
            src: "assets/video/courtyard-arrival-stepout.mp4",
            mobileX: 0.52,
            poster: "assets/plates/finale-cybertruck.jpg",
            plateAfterReveal: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            maxMs: 4200,
            eyebrow: "El Patio de Oro · Arrival · 2026",
            title: "Anuel Steps Out",
            note: "The Cybertruck stays parked at the curb as Anuel steps out in a tailored black suit."
          },
          {
            src: "assets/video/courtyard-arrival-walkin.mp4",
            mobileX: 0.50,
            poster: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            plateAfterReveal: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            maxMs: 5800,
            eyebrow: "El Patio de Oro · Arrival · 2026",
            title: "El Patio de Oro",
            note: "Anuel heads inside El Estudio while the Cybertruck stays parked at the curb — pick any doorway to explore."
          }
        ];
        function runArrivalShot(idx) {
          if (arrived || token !== state.navToken) return;
          if (idx >= arrivalShots.length) {
            arrived = true;
            showCourtyardHub(true);
            return;
          }
          const shot = arrivalShots[idx];
          if ((isMobile() || isPortrait()) && shot.mobileX != null) centerPlateX(shot.mobileX);
          let advanced = false;
          const next = () => {
            if (advanced || arrived || token !== state.navToken) return;
            advanced = true;
            if (state.cutsceneTimer) { clearTimeout(state.cutsceneTimer); state.cutsceneTimer = null; }
            runArrivalShot(idx + 1);
          };
          setCaption({
            eyebrow: shot.eyebrow,
            title: shot.title,
            note: shot.note,
            links: [
              { label: "Skip to El Patio Hub →", onClick: skipToHub },
              { label: "Enter El Estudio →", onClick: () => { arrived = true; go("el-estudio"); } }
            ]
          });
          swapVideo(shot.src, {
            token,
            loop: false,
            poster: shot.poster,
            plateAfterReveal: shot.plateAfterReveal,
            onEnded: next
          });
          state.cutsceneTimer = setTimeout(next, shot.maxMs);
        }
        runArrivalShot(0);
      } else {
        showCourtyardHub(false);
      }
      return;
    }

    if (sceneName === "la-boutique") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Patio";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      viewAllBtn.hidden = false;
      swapPlate("assets/plates/era2-boutique-rail.jpg", { token });
      swapVideo(null, { token });
      playTrack(DATA.audio.era2Primary.url, { volume: 0.36 });

      const w = new window.AnuelWardrobe();
      w.mount(wardrobeCanvas, wardrobeInspect, {
        marker: hookMarker,
        mobile: isMobile() || isPortrait(),
        rail: DATA.boutiqueRail
      });
      w.setRail(DATA.boutiqueRail);
      state.wardrobe = w;
      loadMerchImages().then((loaded) => {
        if (token === state.navToken && state.wardrobe === w) w.load(loaded);
      });

      setBoutiqueDefaultCaption();
      showHint("la-boutique", "Drag sideways to glide rack · Pull down or tap to inspect");
      return;
    }

    if (sceneName === "el-estudio") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Patio";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      if (opts.fromArrival) {
        plate.src = "assets/plates/studio-plaques-47.jpg";
      } else {
        swapPlate("assets/plates/studio-plaques-47.jpg", { token });
      }
      swapVideo("assets/video/studio-living-loop.mp4", {
        token,
        loop: true,
        poster: "assets/plates/studio-plaques-47.jpg",
        plateAfterReveal: "assets/plates/studio-plaques-47.jpg"
      });
      playTrack(DATA.audio.era2Studio.url, { volume: 0.44 });

      function setStudioDefaultCaption() {
        setCaption({
          eyebrow: "Era II · El Estudio · 2026",
          title: "Still Working",
          note: "The prison phone is now a Neumann condenser. Behind him hang verified RIAA Multi-Platinum certifications and his fifth No. 1 Billboard Top Latin Albums plaque. Tap any plaque or the mic."
        });
      }

      DATA.studioEchoes.forEach((echo) => {
        addHotspot({
          x: echo.hit.x, y: echo.hit.y, w: echo.hit.w, h: echo.hit.h,
          label: echo.title,
          bx: echo.beacon ? echo.beacon[0] : undefined,
          by: echo.beacon ? echo.beacon[1] : undefined,
          labelAbove: !echo.labelBelow,
          labelLift: echo.id === "echo-mic",
          labelPlaque: !!echo.isPlaque,
          onClick: () => {
            if (isMobile() && echo.isPlaque) centerPlateX(echo.hit.x + echo.hit.w / 2);
            setCaption({
              eyebrow: echo.eyebrow,
              title: echo.title,
              note: echo.note,
              links: [
                { label: "← Studio Overview", onClick: () => { centerPlateX(0.5); setStudioDefaultCaption(); } },
                { label: "← Back to El Patio", onClick: () => go("era-2", { fromBack: true }) }
              ]
            });
          }
        });
      });

      setStudioDefaultCaption();
      showHint("el-estudio", "Tap any RIAA plaque, the mic, or Anuel to inspect");
      return;
    }

    if (sceneName === "rhlm2-sessions") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Patio";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      swapPlate("assets/plates/rhlm2-sessions.jpg", { token });
      swapVideo("assets/video/sessions-living-loop.mp4", {
        token,
        loop: true,
        poster: "assets/plates/rhlm2-sessions.jpg",
        plateAfterReveal: "assets/plates/rhlm2-sessions.jpg"
      });
      playTrack(DATA.audio.era2Primary.url, { volume: 0.38 });

      function setSessionsDefaultCaption() {
        const stationLinks = CREW.map((st) => ({
          label: st.name.split(" (")[0],
          onClick: () => focusSession(st)
        }));
        stationLinks.push({ label: "Stream Full Album ↗", href: "https://open.spotify.com/album/4Gqg391dMB9BA7pPW331Ag" });
        setCaption({
          eyebrow: "Era II · Real Hasta La Muerte II · 23 Tracks",
          title: "RHLM II · The Sessions",
          note: "Inside the live listening room for his No. 1 album — tap any collaborator or station below to stream their verified RHLM II tracks.",
          links: stationLinks
        });
      }

      function focusSession(station) {
        centerPlateX(station.headX);
        if (station.trackKey && DATA.audio[station.trackKey]) {
          playTrack(DATA.audio[station.trackKey].url, { volume: 0.42, fadeMs: 900 });
        }
        const trackLinks = (station.tracks || []).map((t) => ({ label: t.label, href: t.href }));
        trackLinks.push({ label: "← All Stations", onClick: () => { centerPlateX(0.5); setSessionsDefaultCaption(); } });
        setCaption({
          eyebrow: station.slotLabel,
          title: station.name,
          note: station.role + " — " + station.note,
          links: trackLinks
        });
      }

      CREW.forEach((station) => {
        addHotspot({
          x: station.hit.x, y: station.hit.y, w: station.hit.w, h: station.hit.h,
          label: station.name,
          onClick: () => focusSession(station)
        });
      });

      setSessionsDefaultCaption();
      showHint("rhlm2-sessions", "Tap any active studio station to stream their RHLM II tracks");
      return;
    }

    if (sceneName === "finale") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Patio";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      swapPlate("assets/plates/finale-cybertruck.jpg", { token });
      swapVideo(null, { token });
      playTrack(DATA.audio.era2Finale.url, { volume: 0.48 });
      setCaption({
        eyebrow: "El Garaje · 2026",
        title: "The Promise Kept",
        note: "Eight years from the prison payphone to the stainless-steel Cybertruck parked outside his own courtyard — Real Hasta la Muerte II at No. 1.",
        links: [
          { label: "End Card →", onClick: () => go("end-card") },
          { label: "← Back to El Patio", onClick: () => go("era-2", { fromBack: true }) }
        ]
      });
      showHint("finale", "Step to the End Card or return to El Patio de Oro");
      return;
    }

    if (sceneName === "end-card") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Garaje";
      backBtn.onclick = () => go("finale", { fromBack: true });
      swapPlate("assets/plates/end-card-bg.jpg", { token });
      swapVideo(null, { token });
      setCaption(null);
      return;
    }
  }

  /* -------------------- Cold Open Receiver Interaction -------------------- */
  let phoneDrag = null;
  function answerPhone() {
    if (state.bridgeTimer) return;
    state.audioUnlocked = true;
    phonePrompt.textContent = "Connected · Real Hasta la Muerte (2018)";
    // Crossfade straight into 2018 Quiere Beber as the receiver lifts
    playTrack(DATA.audio.era1Primary.url, { volume: 0.46, fadeMs: 900 });
    // Subtle zoom pull into the receiver + short cinematic title bridge straight onto 2018 Carolina street
    state.zoom = 1.08;
    applyTransform();
    coldOpenUI.classList.add("is-hidden");
    if (phoneBridge) {
      phoneBridge.classList.add("is-active");
      phoneBridge.setAttribute("aria-hidden", "false");
    }
    state.bridgeTimer = setTimeout(() => {
      state.bridgeTimer = null;
      go("la-calle", { fromPhoneBridge: true });
    }, 2050);
  }

  if (isTouchDevice() && phonePrompt) {
    phonePrompt.textContent = "Tap the phone or drag up to answer";
  }
  coldOpenUI.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".cold-open-skip")) return;
    phoneDrag = { x0: e.clientX, y0: e.clientY, answered: false };
  });
  coldOpenUI.addEventListener("pointermove", (e) => {
    if (!phoneDrag || phoneDrag.answered) return;
    if (e.clientY - phoneDrag.y0 < -22) {
      phoneDrag.answered = true;
      answerPhone();
    }
  });
  coldOpenUI.addEventListener("pointerup", (e) => {
    if (e.target.closest(".cold-open-skip")) { phoneDrag = null; return; }
    if (phoneDrag && !phoneDrag.answered) {
      const dist = Math.hypot(e.clientX - phoneDrag.x0, e.clientY - phoneDrag.y0);
      if (dist < 28) {
        phoneDrag.answered = true;
        answerPhone();
      }
    }
    phoneDrag = null;
  });
  coldOpenUI.addEventListener("pointercancel", () => { phoneDrag = null; });
  phoneHandle.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") answerPhone();
  });
  if (skipArchBtn) {
    skipArchBtn.addEventListener("click", () => {
      state.audioUnlocked = true;
      go("arch-cross");
    });
  }
  if (skipHubBtn) {
    skipHubBtn.addEventListener("click", () => {
      state.audioUnlocked = true;
      go("era-2");
    });
  }

  /* -------------------- End Card Buttons -------------------- */
  playRhlm2Btn.addEventListener("click", () => {
    state.audioUnlocked = true;
    state.muted = false;
    audioBtn.textContent = "Sound On";
    playTrack(DATA.audio.era2Primary.url, { volume: 0.52, fadeMs: 600 });
    playRhlm2Btn.textContent = "♫ Playing · Neblina (RHLM II)";
  });
  replayWorldBtn.addEventListener("click", () => go("era-2"));

  /* -------------------- Room Dialog (Bottom-Right Monogram) -------------------- */
  monogramBtn.addEventListener("click", openRoomDialog);
  function closeDialog() {
    roomDialog.classList.remove("is-open");
    roomDialog.setAttribute("aria-hidden", "true");
  }
  closeDialogBtn.addEventListener("click", closeDialog);
  roomDialog.addEventListener("click", (e) => {
    if (e.target === roomDialog) closeDialog();
  });
  roomDialog.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.audioUnlocked = true;
      const target = btn.dataset.goto;
      closeDialog();
      if (target === state.scene) return;
      if (state.scene === "la-calle" && target === "arch-cross" && typeof state.onStreetWalkToArch === "function") {
        state.onStreetWalkToArch();
        return;
      }
      go(target);
    });
  });

  /* -------------------- Unified Pointer & Wheel Gestures -------------------- */
  let drag = null;

  stage.addEventListener("pointerdown", (e) => {
    const onHotspot = !!e.target.closest(".hotspot");
    if (!onHotspot && e.target.closest("button, a, #collection-drawer, #room-dialog, #cold-open-ui, #end-card-ui")) return;
    if (onHotspot && !(state.maxPanX > 4)) return;
    const rect = frame.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    drag = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      velX: 0,
      pan0: state.panX,
      mode: null,
      hitGarment: -1,
      hitCrateSlot: -1,
      isTouch: e.pointerType === "touch",
      onHotspot
    };

    if (state.scene === "la-boutique" && state.wardrobe) {
      // Benny rack mechanics: garment drag, empty-rack drag while inspecting, otherwise look/pan.
      const index = state.wardrobe.pick(px, py);
      drag.lx = e.clientX;
      if (index >= 0) {
        drag.hitGarment = index;
        drag.mode = state.wardrobe.inspecting === index ? "twist" : "pending";
        drag.slot0 = state.wardrobe.items[index].slot;
      } else if (state.wardrobe.inspecting != null) {
        drag.mode = "garment-empty";
      }
    } else if (state.scene === "la-tienda" && state.crate) {
      const sleeve = e.target.closest(".shop-sleeve");
      if (sleeve) drag.hitCrateSlot = Number(sleeve.dataset.slot);
    }

    stage.classList.add("is-dragging");
  });

  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    const now = performance.now();
    const dt = Math.max(0.008, (now - drag.lastT) / 1000);
    drag.prevX = drag.lastX;
    const instVel = (e.clientX - drag.lastX) / dt;
    drag.velX = drag.velX * 0.6 + instVel * 0.4;
    drag.lastX = e.clientX;
    drag.lastT = now;

    // Boutique gestures — Benny's rack mechanics, strictly separated by direction
    if (state.scene === "la-boutique" && state.wardrobe) {
      const w = state.wardrobe;
      if (drag.hitGarment >= 0 && (drag.mode === "twist" || drag.mode === "pending" || drag.mode === "slide" || drag.mode === "inspect" || drag.mode === "return")) {
        const adx = Math.abs(dx);
        const ady = Math.abs(dy);
        if (drag.mode === "twist") {
          w.twistBy(e.clientX - drag.lx);
          drag.lx = e.clientX;
          if (dy < -28) drag.mode = "return";
          return;
        }
        if (drag.mode === "pending") {
          if (adx >= 15 && adx > ady * 1.2) {
            drag.mode = "slide";
            w.beginSlide(drag.hitGarment);
          } else if (Math.abs(dy) >= 16 && ady > adx) {
            drag.mode = "inspect";
            inspectGarment(drag.hitGarment);
          }
        }
        if (drag.mode === "slide") {
          const rr = w.rackGeometry();
          const t = drag.slot0 + dx / Math.max(1, frame.clientWidth * (rr.b.x - rr.a.x));
          w.slideTo(drag.hitGarment, t);
          return;
        }
        if (drag.mode === "inspect" || drag.mode === "return") {
          if (w.inspecting != null) w.twistBy(e.clientX - drag.lx);
          drag.lx = e.clientX;
          return;
        }
        return;
      }
      if (drag.mode === "garment-empty") return;
      // Empty rail: pan the filmed plate on narrow screens, otherwise glide the rack.
      if (state.maxPanX > 4 && window.innerWidth <= 760) {
        state.panX = Math.max(-state.maxPanX, Math.min(state.maxPanX, drag.pan0 + dx));
        applyTransform();
      }
      return;
    }

    // Record shop crate gestures
    if (state.scene === "la-tienda" && state.crate) {
      if (!drag.mode && Math.hypot(dx, dy) >= 24) {
        if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 36) {
          drag.mode = "done";
          state.crate.browse(dx > 0 ? -1 : 1);
          stage.classList.remove("is-inspecting");
          setCrateDefaultCaption();
        } else if (dy < -28 && drag.hitCrateSlot >= 0) {
          drag.mode = "done";
          const alb = state.crate.lift(drag.hitCrateSlot);
          if (alb) onAlbumLifted(alb);
        }
      }
      return;
    }

    if (drag.onHotspot) {
      if (Math.hypot(dx, dy) > (drag.isTouch ? 18 : 8)) drag.moved = true;
      if (!drag.moved) return;
    }

    // Standard scene horizontal pan (especially smooth on mobile portrait courtyard)
    if (state.maxPanX > 4) {
      const gain = state.scene === "era-2" && isMobile() ? 1.35 : 1;
      state.panX = Math.max(-state.maxPanX, Math.min(state.maxPanX, drag.pan0 + dx * gain));
      applyTransform();
    }
  });

  function setCrateDefaultCaption() {
    const albumLinks = DATA.albums.map((alb, idx) => ({
      label: alb.shortTitle || alb.title,
      onClick: () => {
        if (!state.crate) return;
        const lifted = state.crate.liftAlbumByIndex(idx);
        if (lifted) onAlbumLifted(lifted);
      }
    }));
    setCaption({
      era1: true,
      eyebrow: "Discografía · 2018 → 2026 · 6 Studio Albums",
      title: "La Tienda de Discos",
      note: "Tap any record in the crate or pick an album below to lift it, hear a preview, and stream on Spotify or Apple Music.",
      links: albumLinks
    });
  }

  function onAlbumLifted(alb) {
    stage.classList.add("is-inspecting");
    if (alb.preview) playTrack(alb.preview, { volume: 0.48, fadeMs: 500 });
    const links = [];
    if (alb.spotify) links.push({ label: "Spotify ↗", href: alb.spotify });
    if (alb.apple) links.push({ label: "Apple Music ↗", href: alb.apple });
    links.push({
      label: "← Prev Album",
      onClick: () => {
        if (!state.crate) return;
        const next = state.crate.stepAlbum(-1);
        if (next) onAlbumLifted(next);
      }
    });
    links.push({
      label: "Next Album →",
      onClick: () => {
        if (!state.crate) return;
        const next = state.crate.stepAlbum(1);
        if (next) onAlbumLifted(next);
      }
    });
    links.push({
      label: "Return to crate",
      onClick: () => {
        if (state.crate) state.crate.returnLifted();
        stage.classList.remove("is-inspecting");
        setCrateDefaultCaption();
      }
    });
    setCaption({
      era1: alb.id === "rhlm-2018",
      eyebrow: alb.eyebrow,
      title: alb.title,
      note: alb.note,
      links
    });
  }

  window.addEventListener("keydown", (e) => {
    if (state.scene !== "la-tienda" || !state.crate) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = state.crate.stepAlbum(1);
      if (next) onAlbumLifted(next);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = state.crate.stepAlbum(-1);
      if (next) onAlbumLifted(next);
    } else if (e.key === "Escape" && state.crate.lifted) {
      state.crate.returnLifted();
      stage.classList.remove("is-inspecting");
      setCrateDefaultCaption();
    }
  });

  function finishPointer(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    const tapLimit = drag.isTouch ? 18 : 8;
    const isTap = Math.hypot(dx, dy) < tapLimit;

    if (state.scene === "la-boutique" && state.wardrobe) {
      const w = state.wardrobe;
      const tapSlop = drag.isTouch ? 12 : 7;
      const dist = Math.hypot(dx, dy);
      if (drag.hitGarment >= 0) {
        if (drag.mode === "slide") {
          w.endSlide(drag.hitGarment);
        } else if (drag.mode === "pending" && dist < tapSlop) {
          inspectGarment(drag.hitGarment);
        } else if (drag.mode === "inspect" || drag.mode === "twist" || drag.mode === "return") {
          const rect = frame.getBoundingClientRect();
          const py = e.clientY - rect.top;
          const g = w.items[drag.hitGarment];
          const railY = w.railPoint(g ? g.slot : 0.5).y * frame.clientHeight;
          if (py < railY + 36 && dy < -20) {
            const t = w.slotAtX((e.clientX - rect.left) / Math.max(1, rect.width));
            w.placeOnHook(t);
            stage.classList.remove("is-inspecting");
            setBoutiqueDefaultCaption();
          }
        } else if (drag.mode === "pending" && dy >= 16) {
          inspectGarment(drag.hitGarment);
        }
      } else if (drag.mode === "garment-empty" && dist < tapSlop) {
        w.returnToRack();
        stage.classList.remove("is-inspecting");
        setBoutiqueDefaultCaption();
      }
    } else if (state.scene === "la-tienda" && state.crate && isTap) {
      if (drag.hitCrateSlot >= 0) {
        const alb = state.crate.lift(drag.hitCrateSlot);
        if (alb) onAlbumLifted(alb);
      } else if (state.crate.lifted) {
        state.crate.returnLifted();
        stage.classList.remove("is-inspecting");
        setCrateDefaultCaption();
      }
    }

    if (drag.onHotspot && drag.moved) suppressClickUntil = performance.now() + 400;

    stage.classList.remove("is-dragging");
    drag = null;
  }

  let suppressClickUntil = 0;
  stage.addEventListener("click", (e) => {
    if (performance.now() < suppressClickUntil && e.target.closest(".hotspot")) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickUntil = 0;
    }
  }, true);

  window.addEventListener("pointerup", finishPointer);
  // Fallback for touch browsers that suppress the click after a tap on a hotspot.
  window.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
    const tap = touchTapAt;
    if (!tap) return;
    setTimeout(() => {
      if (touchTapAt !== tap) return;
      touchTapAt = null;
      if (tap.btn.isConnected) tap.btn.click();
    }, 360);
  });
  document.addEventListener("click", () => { touchTapAt = null; }, true);
  window.addEventListener("pointercancel", finishPointer);

  // Trackpad two-finger horizontal scroll / mouse wheel glide on Boutique Rack & Crate!
  stage.addEventListener("wheel", (e) => {
    if (e.target.closest("#collection-drawer, #room-dialog")) return;
    if (state.scene === "la-boutique" && state.wardrobe && state.wardrobe.inspecting == null) {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      state.wardrobe.scrollRack(delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1));
    } else if (state.scene === "la-tienda" && state.crate) {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 22 && !stage._crateWheelLock) {
        stage._crateWheelLock = true;
        state.crate.browse(delta > 0 ? 1 : -1);
        stage.classList.remove("is-inspecting");
        setCrateDefaultCaption();
        setTimeout(() => { stage._crateWheelLock = false; }, 320);
      }
    }
  }, { passive: false });

  /* -------------------- Boot -------------------- */
  layoutFrame();
  go("cold-open");

  // Expose lightweight debug hook for Playwright QA verification
  window.__EL_ARCO__ = { go, state };
})();

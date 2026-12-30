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
    history: []
  };

  /* -------------------- Responsive 16:9 Frame Sizing -------------------- */
  function isMobile() {
    return window.innerWidth <= 760;
  }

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
    if (state.scene === "era-2") centerPlateX(isMobile() ? 0.163 : 0.5);
    if (state.scene === "la-calle") centerPlateX(isMobile() ? 0.30 : 0.5);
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

  /* -------------------- Zero-Black-Frame Living Video Swapper -------------------- */
  function swapVideo(src, opts) {
    opts = opts || {};
    const outgoing = state.activeVideo;

    if (!src) {
      if (outgoing) {
        outgoing.classList.remove("is-visible", "is-front");
        setTimeout(() => {
          try { outgoing.pause(); outgoing.remove(); } catch (_) {}
        }, 560);
        state.activeVideo = null;
      }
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
      vid.classList.add("is-visible");
      if (outgoing && outgoing !== vid) {
        outgoing.classList.remove("is-front");
        setTimeout(() => {
          try { outgoing.pause(); outgoing.remove(); } catch (_) {}
        }, 620);
      }
    }

    if (typeof vid.requestVideoFrameCallback === "function") {
      vid.requestVideoFrameCallback(() => reveal());
    }
    vid.addEventListener("loadeddata", () => requestAnimationFrame(reveal), { once: true });
    vid.addEventListener("canplay", () => requestAnimationFrame(reveal), { once: true });
    // Safety fallback so poster/video never stalls
    setTimeout(reveal, 700);

    if (opts.onEnded) {
      vid.addEventListener("ended", opts.onEnded, { once: true });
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
      if (!cfg.signed) {
        // Rooms whose doorways carry their own lit signage pass signed:true —
        // the dot alone marks them, no label repeating the sign.
        const l = document.createElement("span");
        l.className = "spot-label";
        l.textContent = cfg.label;
        btn.appendChild(l);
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
      } else {
        btn.classList.add("is-signed");
      }
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      cfg.onClick();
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
          const item = state.wardrobe.inspect(idx);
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
          label: item.shopLabel || "Shop Official RHLM2 Merch ↗",
          href: item.shopUrl || "https://music.amazon.com/merch/artists/B00XV6QBPI"
        },
        {
          label: "Return to rail",
          onClick: () => {
            if (state.wardrobe) state.wardrobe.closeInspect();
            stage.classList.remove("is-inspecting");
            setBoutiqueDefaultCaption();
          }
        }
      ]
    });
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
    // Aliases for removed or renamed rooms so any deep link still lands cleanly
    if (sceneName === "la-mesa") sceneName = "rhlm2-sessions";
    if (sceneName === "el-mural") sceneName = "era-2";
    if (sceneName === "mirror") sceneName = "era-2";

    hideBridge();
    const prev = state.scene;
    if (!(opts && opts.fromBack) && prev && prev !== sceneName) {
      state.history.push(prev);
      if (state.history.length > 20) state.history.shift();
    }

    clearWorld();
    state.scene = sceneName;
    stage.dataset.scene = sceneName;
    capEl.classList.toggle("is-estudio", sceneName === "el-estudio");
    state.panX = 0;
    state.panY = 0;
    state.zoom = 1;
    if ((prev === "era-2") !== (sceneName === "era-2")) {
      // Match the frame to the incoming plate so the whole courtyard stays visible.
      frame.style.transition = "none";
      layoutFrame();
      void frame.offsetWidth;
      requestAnimationFrame(() => { frame.style.transition = ""; });
    }
    applyTransform();

    coldOpenUI.classList.toggle("is-hidden", sceneName !== "cold-open");
    endCardUI.classList.toggle("is-shown", sceneName === "end-card");
    endCardUI.setAttribute("aria-hidden", String(sceneName !== "end-card"));

    // Always-visible 1-click Courtyard Hub button everywhere except when already in the hub
    if (hubBtn) {
      const backIsHub = ["era-2", "la-boutique", "el-estudio", "rhlm2-sessions", "finale", "end-card"].includes(sceneName);
      hubBtn.hidden = backIsHub;
    }

    if (sceneName === "cold-open") {
      backBtn.hidden = true;
      plate.src = "assets/plates/cold-open-phone.jpg";
      swapVideo(null);
      setCaption(null);
      return;
    }

    if (sceneName === "la-calle") {
      backBtn.hidden = false;
      backBtn.textContent = "← La Llamada";
      backBtn.onclick = () => go("cold-open", { fromBack: true });
      playTrack(DATA.audio.era1Primary.url, { volume: 0.42 });

      function showStreetInteractive() {
        clearWorld();
        plate.src = "assets/plates/era1-street-hold.jpg";
        swapVideo(null);

        const glow = document.createElement("div");
        glow.className = "arch-sign-glow";
        glow.setAttribute("aria-hidden", "true");
        worldLayer.appendChild(glow);

        layoutFrame();
        centerPlateX(isMobile() ? 0.30 : 0.5);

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
            { label: "Walk Through El Arco → 2026", onClick: () => walkToArch() },
            { label: "El Patio Hub →", onClick: () => go("era-2") }
          ]
        });
        showHint("la-calle", isMobile() ? "Swipe to look around · Tap La Tienda de Discos or El Arco" : "Click La Tienda de Discos or El Arco to walk through into 2026");
      }

      function walkToArch() {
        clearWorld();
        playTrack(DATA.audio.era2Primary.url, { volume: 0.48, fadeMs: 1800 });
        plate.src = "assets/plates/arch-front-rhlm2.jpg";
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
          if (done || state.scene !== "la-calle") return;
          done = true;
          go("arch-cross");
        };
        swapVideo("assets/video/street-walk-to-arch.mp4", {
          loop: false,
          poster: "assets/plates/era1-street-hold.jpg",
          onEnded: finish
        });
        state.cutsceneTimer = setTimeout(finish, 6200);
      }

      if (!state.streetArrived && !(opts && opts.fromBack)) {
        state.streetArrived = true;
        plate.src = "assets/plates/era1-street-hold.jpg";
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
          if (settled || state.scene !== "la-calle") return;
          settled = true;
          showStreetInteractive();
        };
        swapVideo("assets/video/street-walk-hold.mp4", {
          loop: false,
          poster: "assets/plates/era1-street-branded.jpg",
          onEnded: settle
        });
        state.cutsceneTimer = setTimeout(settle, 6000);
      } else {
        showStreetInteractive();
      }
      return;
    }

    if (sceneName === "la-tienda") {
      backBtn.hidden = false;
      backBtn.textContent = "← La Calle";
      backBtn.onclick = () => go("la-calle", { fromBack: true });
      plate.src = "assets/plates/era1-record-shop.jpg";
      swapVideo(null);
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
      backBtn.textContent = "← La Calle";
      backBtn.onclick = () => go("la-calle", { fromBack: true });
      plate.src = "assets/plates/arch-front-rhlm2.jpg";
      swapVideo("assets/video/arch-living-loop.mp4", { loop: true, poster: plate.src });
      // Crossfade into Real Hasta La Muerte II (2026) as you face the monumental arch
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
      showHint("arch-cross", "Click through the golden archway into El Patio de Oro");
      return;
    }

    if (sceneName === "era-2") {
      backBtn.hidden = false;
      backBtn.textContent = "← El Arco";
      backBtn.onclick = () => go("arch-cross", { fromBack: true });
      plate.src = "assets/plates/era2-courtyard-cybertruck-full.jpg";
      playTrack(DATA.audio.era2Primary.url, { volume: 0.42 });

      // Frame the whole boutique sign and the parked Cybertruck between the safe edges.
      layoutFrame();
      centerPlateX(isMobile() ? 0.163 : 0.5);

      function showCourtyardHub() {
        clearWorld();
        swapVideo(null);
        plate.src = "assets/plates/era2-courtyard-cybertruck-full.jpg";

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
        showHint("era-2", isMobile() ? "Swipe across courtyard · Tap any doorway or the Cybertruck" : "Enter any storefront, step through El Arco, or tap the Cybertruck");
      }

      if (opts && opts.playArrival && !state.arrivalPlayed) {
        state.arrivalPlayed = true;
        let arrived = false;
        const skipToHub = () => {
          if (arrived || state.scene !== "era-2") return;
          arrived = true;
          if (state.cutsceneTimer) { clearTimeout(state.cutsceneTimer); state.cutsceneTimer = null; }
          showCourtyardHub();
        };
        const arrivalShots = [
          {
            src: "assets/video/courtyard-arrival-pullup.mp4",
            poster: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            maxMs: 5200,
            eyebrow: "El Patio de Oro · Arrival · 2026",
            title: "The Cybertruck Pulls Up",
            note: "Pulling smoothly into the curb outside El Estudio and the RHLM II Sessions."
          },
          {
            src: "assets/video/courtyard-arrival-stepout.mp4",
            poster: "assets/plates/finale-cybertruck.jpg",
            maxMs: 5000,
            eyebrow: "El Patio de Oro · Arrival · 2026",
            title: "Anuel Steps Out",
            note: "Black tailored suit, dark shades, stainless steel at the curb."
          },
          {
            src: "assets/video/courtyard-arrival-walkin.mp4",
            poster: "assets/plates/era2-courtyard-cybertruck-full.jpg",
            maxMs: 6000,
            eyebrow: "El Patio de Oro · Entering El Estudio",
            title: "Walking Into the Studio",
            note: "The Cybertruck stays parked at the curb as Anuel heads straight into El Estudio."
          }
        ];
        function runArrivalShot(idx) {
          if (arrived || state.scene !== "era-2") return;
          if (idx >= arrivalShots.length) {
            arrived = true;
            go("el-estudio");
            return;
          }
          const shot = arrivalShots[idx];
          let advanced = false;
          const next = () => {
            if (advanced || arrived || state.scene !== "era-2") return;
            advanced = true;
            if (state.cutsceneTimer) { clearTimeout(state.cutsceneTimer); state.cutsceneTimer = null; }
            runArrivalShot(idx + 1);
          };
          setCaption({
            eyebrow: shot.eyebrow,
            title: shot.title,
            note: shot.note,
            links: [
              { label: "Skip to Courtyard →", onClick: skipToHub },
              { label: "Enter El Estudio →", onClick: () => { arrived = true; go("el-estudio"); } },
              { label: "RHLM II Sessions →", onClick: () => { arrived = true; go("rhlm2-sessions"); } }
            ]
          });
          swapVideo(shot.src, {
            loop: false,
            poster: shot.poster,
            onEnded: next
          });
          state.cutsceneTimer = setTimeout(next, shot.maxMs);
        }
        runArrivalShot(0);
      } else {
        showCourtyardHub();
      }
      return;
    }

    if (sceneName === "la-boutique") {
      backBtn.hidden = false;
      backBtn.textContent = "← Courtyard";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      viewAllBtn.hidden = false;
      plate.src = "assets/plates/era2-boutique-rail.jpg";
      swapVideo(null);
      playTrack(DATA.audio.era2Primary.url, { volume: 0.36 });

      const w = new window.AnuelWardrobe();
      w.mount(wardrobeCanvas, wardrobeInspect, {
        marker: hookMarker,
        mobile: isMobile(),
        rail: DATA.boutiqueRail
      });
      state.wardrobe = w;
      loadMerchImages().then((loaded) => {
        if (state.wardrobe === w) w.load(loaded);
      });

      setBoutiqueDefaultCaption();
      showHint("la-boutique", "Drag sideways to glide rack · Pull down or tap to inspect");
      return;
    }

    if (sceneName === "el-estudio") {
      backBtn.hidden = false;
      backBtn.textContent = "← Courtyard";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      plate.src = "assets/plates/studio-plaques-47.jpg";
      swapVideo("assets/video/studio-living-loop.mp4", { loop: true, poster: plate.src });
      playTrack(DATA.audio.era2Studio.url, { volume: 0.44 });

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
                { label: "← Back to Courtyard", onClick: () => go("era-2", { fromBack: true }) }
              ]
            });
          }
        });
      });

      setCaption({
        eyebrow: "Era II · El Estudio · 2026",
        title: "Still Working",
        note: "The prison phone is now a Neumann condenser. Behind him hang verified RIAA Multi-Platinum certifications and his fifth No. 1 Billboard Top Latin Albums plaque. Tap any plaque or the mic."
      });
      showHint("el-estudio", "Tap any RIAA plaque, the mic, or Anuel to inspect");
      return;
    }

    if (sceneName === "rhlm2-sessions") {
      backBtn.hidden = false;
      backBtn.textContent = "← Courtyard";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      plate.src = "assets/plates/rhlm2-sessions.jpg";
      swapVideo("assets/video/sessions-living-loop.mp4", { loop: true, poster: plate.src });
      playTrack(DATA.audio.era2Primary.url, { volume: 0.38 });

      function focusSession(station) {
        centerPlateX(station.headX);
        if (station.trackKey && DATA.audio[station.trackKey]) {
          playTrack(DATA.audio[station.trackKey].url, { volume: 0.42, fadeMs: 900 });
        }
        const trackLinks = (station.tracks || []).map((t) => ({ label: t.label, href: t.href }));
        trackLinks.push({ label: "← Back to Courtyard", onClick: () => go("era-2", { fromBack: true }) });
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

      setCaption({
        eyebrow: "Era II · Real Hasta La Muerte II · 23 Tracks",
        title: "RHLM II · The Sessions",
        note: "Inside the live listening room for his No. 1 album — tap any musician or station below to stream their verified RHLM II tracks.",
        links: [
          { label: "Production Decks", onClick: () => focusSession(CREW[0]) },
          { label: "Guitars & Synths", onClick: () => focusSession(CREW[1]) },
          { label: "Blessd & Wisin", onClick: () => focusSession(CREW[2]) },
          { label: "Island Royalty", onClick: () => focusSession(CREW[3]) },
          { label: "Stream Full Album ↗", href: "https://open.spotify.com/album/4Gqg391dMB9BA7pPW331Ag" }
        ]
      });
      showHint("rhlm2-sessions", "Tap any active studio station to stream their RHLM II tracks");
      return;
    }

    if (sceneName === "finale") {
      backBtn.hidden = false;
      backBtn.textContent = "← Courtyard";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      // Parked photoreal Tesla Cybertruck still — zero looping video
      plate.src = "assets/plates/finale-cybertruck.jpg";
      swapVideo(null);
      playTrack(DATA.audio.era2Finale.url, { volume: 0.48 });
      setCaption({
        eyebrow: "El Garaje · 2026",
        title: "The Promise Kept",
        note: "Eight years from the prison payphone to the stainless-steel Cybertruck parked outside his own courtyard — Real Hasta la Muerte II at No. 1.",
        links: [
          { label: "End Card →", onClick: () => go("end-card") },
          { label: "← Back to Courtyard", onClick: () => go("era-2", { fromBack: true }) }
        ]
      });
      showHint("finale", "Step to the End Card or return to El Patio de Oro");
      return;
    }

    if (sceneName === "end-card") {
      backBtn.hidden = false;
      backBtn.textContent = "← Courtyard";
      backBtn.onclick = () => go("era-2", { fromBack: true });
      plate.src = "assets/plates/end-card-bg.jpg";
      swapVideo(null);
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
      go("la-calle");
    }, 2050);
  }

  phoneHandle.addEventListener("pointerdown", (e) => {
    phoneDrag = { y0: e.clientY, answered: false };
    phoneHandle.setPointerCapture(e.pointerId);
  });
  phoneHandle.addEventListener("pointermove", (e) => {
    if (!phoneDrag || phoneDrag.answered) return;
    if (e.clientY - phoneDrag.y0 < -22) {
      phoneDrag.answered = true;
      answerPhone();
    }
  });
  phoneHandle.addEventListener("pointerup", () => {
    if (phoneDrag && !phoneDrag.answered) {
      phoneDrag.answered = true;
      answerPhone();
    }
    phoneDrag = null;
  });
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
      closeDialog();
      go(btn.dataset.goto);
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
      if (state.wardrobe.inspecting != null) {
        drag.mode = "inspect-twist";
      } else {
        drag.hitGarment = state.wardrobe.hitTest(px, py);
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

    // Boutique gestures (strictly separated by direction)
    if (state.scene === "la-boutique" && state.wardrobe) {
      const rect = frame.getBoundingClientRect();
      if (drag.mode === "inspect-twist") {
        if (dy < -48) {
          state.wardrobe.closeInspect();
          stage.classList.remove("is-inspecting");
          setBoutiqueDefaultCaption();
          drag.mode = "done";
        } else {
          state.wardrobe.setTwist((dx / Math.max(160, rect.width * 0.25)) * 0.64);
        }
        return;
      }
      if (!drag.mode && Math.hypot(dx, dy) >= 12) {
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          if (drag.hitGarment >= 0) {
            drag.mode = "rack-slide";
            state.wardrobe.startSlide(drag.hitGarment);
          } else {
            drag.mode = "rack-wave";
          }
        } else if (dy >= 16 && drag.hitGarment >= 0) {
          drag.mode = "done";
          const item = state.wardrobe.inspect(drag.hitGarment);
          if (item) showGarmentCaption(item);
          stage.classList.add("is-inspecting");
        }
      }
      if (drag.mode === "rack-slide") {
        const normX = (e.clientX - rect.left) / Math.max(1, rect.width);
        const railSpan = Math.max(0.1, (DATA.boutiqueRail[1][0] - DATA.boutiqueRail[0][0]) * rect.width);
        state.wardrobe.moveSlide(drag.hitGarment, normX, drag.velX / railSpan);
        return;
      }
      if (drag.mode === "rack-wave") {
        if (state.maxPanX > 4 && window.innerWidth <= 760) {
          // Mobile portrait: empty-rail drag pans the filmed plate so every garment can be reached.
          // Desktop windows can be slightly narrower than the 16:9 plate too, but there the rail itself should glide.
          state.panX = Math.max(-state.maxPanX, Math.min(state.maxPanX, drag.pan0 + dx));
          applyTransform();
          return;
        }
        const step = (e.clientX - drag.prevX) / Math.max(240, rect.width * 0.6);
        state.wardrobe.nudgeAll(step);
        return;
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
      if (Math.hypot(dx, dy) > (drag.isTouch ? 12 : 8)) drag.moved = true;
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
    const tapLimit = drag.isTouch ? 12 : 8;
    const isTap = Math.hypot(dx, dy) < tapLimit;

    if (state.scene === "la-boutique" && state.wardrobe) {
      if (drag.mode === "rack-slide") {
        const rect = frame.getBoundingClientRect();
        const railSpan = Math.max(0.1, (DATA.boutiqueRail[1][0] - DATA.boutiqueRail[0][0]) * rect.width);
        state.wardrobe.endSlide(drag.hitGarment, drag.velX / railSpan);
      } else if (drag.mode === "inspect-twist") {
        if (isTap) {
          state.wardrobe.closeInspect();
          stage.classList.remove("is-inspecting");
          setBoutiqueDefaultCaption();
        } else {
          state.wardrobe.setTwist(0);
        }
      } else if (isTap && drag.hitGarment >= 0) {
        const item = state.wardrobe.inspect(drag.hitGarment);
        if (item) showGarmentCaption(item);
        stage.classList.add("is-inspecting");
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
  window.addEventListener("pointercancel", finishPointer);

  // Trackpad two-finger horizontal scroll / mouse wheel glide on Boutique Rack & Crate!
  stage.addEventListener("wheel", (e) => {
    if (e.target.closest("#collection-drawer, #room-dialog")) return;
    if (state.scene === "la-boutique" && state.wardrobe && state.wardrobe.inspecting == null) {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      state.wardrobe.nudgeAll(-delta * 0.00055);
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

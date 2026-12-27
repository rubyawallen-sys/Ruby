/* Ruby and Jürgen wedding invitation: postcard, game, film, RSVP. */
(function () {
  class Invitation {
    constructor() {
      this.state = {
        entered: false,
        intro: "envelope",
        guestName: "Lucy",
        islandTime: "Right now on Nusa Lembongan",
        islandHour: 12,
        won: false,
        muted: false,
        playing: false,
      };
      this.dead = false;
      this.musicStoppedByUser = false;
      this.musicFallbackArmed = false;
    }

    isEntered() {
      return !!(this.state && this.state.entered);
    }

    setState(partial) {
      const next = typeof partial === "function" ? partial(this.state) : partial;
      this.state = Object.assign({}, this.state, next);
      this.render();
    }

    render() {
      const st = this.state;
      const entered = !!st.entered;
      const intro = st.intro || "envelope";
      const showTrip = !entered && intro === "trip";
      const showPostcard = !entered && intro !== "trip";
      const opening = intro === "opening";

      const introEl = document.getElementById("intro");
      const invitation = document.getElementById("invitation");
      const postcard = document.getElementById("postcard");
      const trip = document.getElementById("trip");
      const envelope = document.getElementById("envelope");
      const front = document.getElementById("postcard-front");
      const back = document.getElementById("postcard-back");
      const card = document.querySelector(".landing-card");
      if (introEl) introEl.hidden = entered;
      if (invitation) invitation.hidden = !entered;
      if (postcard) postcard.hidden = !showPostcard;
      if (trip) trip.hidden = !showTrip;
      if (envelope) {
        envelope.hidden = intro !== "envelope" && !opening;
        envelope.classList.toggle("is-open", opening);
        envelope.disabled = opening;
      }
      if (card) {
        card.classList.toggle("is-opening", opening);
        card.classList.toggle("is-tall", intro === "front" || intro === "back" || opening);
      }
      if (front) {
        front.hidden = intro !== "front" && !opening;
        front.classList.toggle("slide-out", opening);
      }
      if (back) back.hidden = intro !== "back";

      document.querySelectorAll("[data-guest-name]").forEach((el) => {
        el.textContent = st.guestName || "Lucy";
      });

      const timeEl = document.getElementById("island-time");
      if (timeEl) timeEl.textContent = st.islandTime || "Right now on Nusa Lembongan";
      const hour = st.islandHour == null ? 12 : st.islandHour;
      const day = hour >= 6 && hour < 18;
      const sun = document.getElementById("clock-sun");
      const moon = document.getElementById("clock-moon");
      if (sun) sun.hidden = !day;
      if (moon) moon.hidden = day;

      const muted = !!st.muted;
      const soundBtn = document.getElementById("toggle-sound");
      const soundLabel = document.getElementById("sound-label");
      const soundOn = document.getElementById("sound-on-icon");
      const soundOff = document.getElementById("sound-off-icon");
      if (soundBtn) soundBtn.setAttribute("aria-pressed", muted ? "false" : "true");
      if (soundLabel) soundLabel.textContent = muted ? "Sound off" : "Sound on";
      if (soundOn) soundOn.hidden = muted;
      if (soundOff) soundOff.hidden = !muted;

      const help = document.getElementById("trip-help");
      const openBtn = document.getElementById("open-invitation");
      if (help) help.hidden = !!st.won;
      if (openBtn) openBtn.hidden = !st.won;

      const playing = !!st.playing;
      const musicBtn = document.getElementById("toggle-music");
      const musicLabel = document.getElementById("music-label");
      if (musicBtn) {
        musicBtn.setAttribute("aria-pressed", playing ? "true" : "false");
        musicBtn.style.setProperty("--fill", playing ? "#2A2926" : "#fff");
        musicBtn.style.color = playing ? "#fff" : "#2A2926";
      }
      if (musicLabel) musicLabel.textContent = playing ? "Pause gamelan" : "Play gamelan";
      if (window.paintJuergenFrames) {
        window.paintJuergenFrames();
        requestAnimationFrame(() => window.paintJuergenFrames && window.paintJuergenFrames());
        setTimeout(() => window.paintJuergenFrames && window.paintJuergenFrames(), 700);
      }
    }

    bind() {
      const on = (id, event, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(event, fn);
      };
      on("envelope", "click", () => this.openEnvelope());
      on("turn-over", "click", () => this.setState({ intro: "back" }));
      on("start-trip", "click", () => {
        this.setState({ intro: "trip" });
        setTimeout(() => {
          const g = document.querySelector(".gameframe");
          if (g && g.focus) g.focus();
          this.setup();
        }, 60);
      });
      document.querySelectorAll("[data-enter]").forEach((el) => {
        el.addEventListener("click", () => {
          this.initAudio();
          this.enterSite();
        });
      });
      on("toggle-sound", "click", () => {
        const muted = !this.state.muted;
        this.setState({ muted });
        const a = document.getElementById("gamelan-audio");
        if (a) {
          a.muted = muted;
          if (!muted && this.ac && a.paused) {
            const p = a.play();
            if (p && p.catch) p.catch(() => {});
          }
        }
      });
      on("toggle-music", "click", () => {
        const a = document.getElementById("gamelan-audio");
        if (!a) return;
        a.muted = false;
        if (a.paused) {
          this.musicStoppedByUser = false;
          a.volume = 0.55;
          const p = a.play();
          if (p && p.catch) p.catch(() => this.setState({ playing: false }));
          this.setState({ playing: true, muted: false });
        } else {
          this.musicStoppedByUser = true;
          a.pause();
          this.setState({ playing: false });
        }
      });
      const canvas = document.getElementById("trip-canvas");
      if (canvas) {
        canvas.addEventListener("pointerdown", (e) => {
          if (e && e.preventDefault) e.preventDefault();
          this.tap();
        });
      }
      const frame = document.getElementById("gameframe");
      if (frame) {
        frame.addEventListener("keydown", (e) => {
          if (e.key === " " || e.key === "ArrowUp" || e.key === "Enter") {
            e.preventDefault();
            this.tap();
          }
        });
      }
      this.bindRsvp();
    }

    bindRsvp() {
      const form = document.getElementById("rsvp-form");
      if (!form) return;
      const declined = document.getElementById("rsvp-declined");
      const boxes = Array.from(form.querySelectorAll('input[name="days"]'));
      boxes.forEach((box) => {
        box.addEventListener("change", () => {
          if (box === declined && declined.checked) {
            boxes.forEach((other) => {
              if (other !== declined) other.checked = false;
            });
          } else if (box !== declined && box.checked && declined) {
            declined.checked = false;
          }
        });
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const status = document.getElementById("rsvp-status");
        const send = document.getElementById("rsvp-send");
        const name = (document.getElementById("rsvp-name") || {}).value || "";
        const email = (document.getElementById("rsvp-email") || {}).value || "";
        const days = boxes.filter((box) => box.checked).map((box) => box.value);
        if (!name.trim()) {
          if (status) {
            status.textContent = "Please add your name.";
            status.classList.add("error");
          }
          return;
        }
        if (!email.trim()) {
          if (status) {
            status.textContent = "Please add your email.";
            status.classList.add("error");
          }
          return;
        }
        if (!days.length) {
          if (status) {
            status.textContent = "Please tell us which days you can join, or that you can't make it.";
            status.classList.add("error");
          }
          return;
        }
        if (status) {
          status.textContent = "Sending...";
          status.classList.remove("error");
        }
        if (send) send.disabled = true;
        try {
          const res = await fetch("/api/rsvp", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              name,
              email,
              phone: (document.getElementById("rsvp-phone") || {}).value || "",
              days,
              arriving: (document.getElementById("rsvp-arriving") || {}).value || "",
              leaving: (document.getElementById("rsvp-leaving") || {}).value || "",
              postalAddress: (document.getElementById("rsvp-postal") || {}).value || "",
              accommodation: (document.getElementById("rsvp-accommodation") || {}).value || "",
              dietary: (document.getElementById("rsvp-dietary") || {}).value || "",
              song: (document.getElementById("rsvp-song") || {}).value || "",
              website: (document.getElementById("rsvp-website") || {}).value || "",
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "We couldn't save that just now. Please try again.");
          form.hidden = true;
          if (status) status.textContent = "";
          const thanks = document.getElementById("rsvp-thanks");
          const copy = document.getElementById("rsvp-thanks-copy");
          if (copy) {
            const conciergeEmail = "concierge@rubyandjuergen.com";
            const base = days.includes("declined")
              ? "Thank you for letting us know. We'll miss you, and we're glad you wrote. Island Concierge can still help if anything changes."
              : "We've got your reply, and we can't wait to see you on Lembongan. Island Concierge will be in touch to help book your water shuttle and accommodation.";
            let extra = " A confirmation email will follow once mail is connected.";
            if (data.emailSent) extra = " We've sent a confirmation to your email.";
            else if (data.emailConfigured) extra = " We couldn't send the confirmation email just now.";
            copy.textContent = "";
            copy.append(document.createTextNode(`${base} You can also write to `));
            const mail = document.createElement("a");
            mail.href = `mailto:${conciergeEmail}`;
            mail.textContent = conciergeEmail;
            copy.append(mail, document.createTextNode(`.${extra}`));
          }
          if (thanks) thanks.hidden = false;
        } catch (err) {
          if (status) {
            status.textContent = err && err.message ? err.message : "We couldn't save that just now. Please try again.";
            status.classList.add("error");
          }
          if (send) send.disabled = false;
        }
      });
    }

    openEnvelope() {
      if (!this.state || this.state.intro !== "envelope") return;
      this.startPostcardMusic();
      this.setState({ intro: "opening" });
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(() => {
        if (this.state && this.state.intro === "opening") this.setState({ intro: "front" });
      }, reduce ? 80 : 980);
    }

    readGuest() {
      let name = "";
      try {
        const params = new URLSearchParams(window.location.search);
        name = params.get("to") || params.get("guest") || "";
        if (!name) {
          const shown = document.querySelector("[data-guest-name]");
          if (shown && shown.textContent && shown.textContent.trim().toLowerCase() !== "lucy") {
            name = shown.textContent.trim();
          }
        }
        if (!name) {
          const hash = new URLSearchParams((window.location.hash || "").replace(/^#/, ""));
          name = hash.get("to") || hash.get("guest") || "";
        }
      } catch (e) {}
      name = String(name || "").replace(/[^\p{L}\p{M} '&.-]/gu, "").trim().slice(0, 40);
      if (name) {
        this.setState({ guestName: name });
        const input = document.getElementById("rsvp-name");
        if (input && !input.value) input.value = name;
      }
    }

    tickClock() {
      try {
        const d = new Date();
        const t = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Makassar",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(d).replace(/\s/g, "");
        const h = parseInt(
          new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Makassar",
            hour: "numeric",
            hourCycle: "h23",
          }).format(d),
          10,
        );
        this.setState({ islandTime: "It's " + t + " on Nusa Lembongan right now", islandHour: h });
      } catch (e) {}
    }

    enterSite() {
if (this.state && this.state.entered) return;
this.dead = true; if (this.raf) cancelAnimationFrame(this.raf);
const a = document.getElementById('gamelan-audio');
const muted = !!(this.state && this.state.muted);
let playing = false;
if (a && !muted && !this.musicStoppedByUser) {
if (a.paused) {
a.volume = Math.max(a.volume || 0, 0.45);
const p = a.play();
if (p && p.catch) p.catch(() => {});
}
playing = true;
let v = a.volume;
const iv = setInterval(() => { v = Math.min(0.55, v + 0.04); a.volume = v; if (v >= 0.55) clearInterval(iv); }, 90);
}
this.setState({ entered: true, playing: playing });
this.startFilm();
try { window.scrollTo(0, 0); } catch (e) {}
}
    startWaterLoop() {
      const video = document.getElementById("water-loop");
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
      const sync = () => {
        if (mq && mq.matches) {
          video.pause();
          return;
        }
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
      };
      sync();
      if (mq && mq.addEventListener) mq.addEventListener("change", sync);
    }
    startPostcardMusic() {
      if (this.musicStoppedByUser || (this.state && this.state.muted)) return;
      const a = document.getElementById("gamelan-audio");
      if (!a) return;
      a.muted = false;
      a.volume = 0.45;
      const markPlaying = () => this.setState({ playing: true, muted: false });
      const armFallback = () => {
        if (this.musicFallbackArmed) return;
        this.musicFallbackArmed = true;
        const start = () => {
          document.removeEventListener("pointerdown", start, true);
          document.removeEventListener("click", start, true);
          document.removeEventListener("keydown", start, true);
          if (this.musicStoppedByUser || (this.state && this.state.muted)) return;
          a.muted = false;
          const p = a.play();
          if (p && p.then) p.then(markPlaying).catch(() => {});
          else markPlaying();
        };
        document.addEventListener("pointerdown", start, true);
        document.addEventListener("click", start, true);
        document.addEventListener("keydown", start, true);
      };
      const p = a.play();
      if (p && p.then) p.then(markPlaying).catch(armFallback);
      else if (a.paused) armFallback();
      else markPlaying();
    }
startFilm(tries) {
const n = tries || 0;
const vids = Array.from(document.querySelectorAll('video.clip'));
if (!vids.length) { if (n < 40) setTimeout(() => this.startFilm(n + 1), 150); return; }
const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const still = () => !!(mq && mq.matches);
vids.forEach((v) => { v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true; });
const play = (v) => { if (still()) return; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
if (this.filmIO) this.filmIO.disconnect();
if ('IntersectionObserver' in window) {
this.filmIO = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) play(e.target); else e.target.pause(); }); }, { rootMargin: '100px' });
vids.forEach((v) => this.filmIO.observe(v));
} else vids.forEach(play);
if (mq && mq.addEventListener && !this.filmMq) {
this.filmMq = () => { if (mq.matches) vids.forEach((v) => v.pause()); else this.startFilm(); };
mq.addEventListener('change', this.filmMq);
}
}
// ---------- sound: gamelan-style bronze tones ----------
initAudio(delay) {
if (this.ac) return;
const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
this.ac = new AC();
this.master = this.ac.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ac.destination);
const a = document.getElementById('gamelan-audio');
if (a) {
a.volume = 0.45; a.muted = !!(this.state && this.state.muted);
const go = () => { if (this.dead && !(this.state && this.state.entered)) return; const p = a.play(); if (p && p.catch) p.catch(() => {}); };
if (delay) setTimeout(go, delay); else go();
}
}
bell(f, when, dur, vol, shimmer) {
const ac = this.ac; if (!ac || (this.state && this.state.muted)) return;
const t0 = ac.currentTime + (when || 0);
const parts = [[1, 1, 1], [2.76, 0.3, 0.45], [5.4, 0.1, 0.25]];
for (const [r, a, d] of parts) {
for (const det of (shimmer === false ? [0] : [0, 5])) {
const o = ac.createOscillator(), g = ac.createGain();
o.type = 'sine'; o.frequency.value = f * r + det * Math.sqrt(r);
g.gain.setValueAtTime(0.0001, t0);
g.gain.exponentialRampToValueAtTime(vol * a, t0 + 0.006);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * d);
o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur * d + 0.05);
}
}
}
gongSound(f, when, dur, vol) {
const ac = this.ac; if (!ac || (this.state && this.state.muted)) return;
const t0 = ac.currentTime + (when || 0);
for (const [r, a] of [[1, 1], [2.01, 0.45], [2.98, 0.18]]) {
const o = ac.createOscillator(), g = ac.createGain();
o.type = 'sine'; o.frequency.setValueAtTime(f * r * 1.02, t0); o.frequency.exponentialRampToValueAtTime(f * r, t0 + 0.4);
g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol * a, t0 + 0.03);
g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
}
}
sfx(kind) {
if (!this.ac) return;
const sc = [290, 312, 345, 425, 455];
if (kind === 'jump') { this.jumpN = ((this.jumpN || 0) + 1) % 5; this.bell(sc[this.jumpN] * 2, 0, 0.6, 0.22); }
else if (kind === 'flap') { this.jumpN = ((this.jumpN || 0) + 1) % 5; this.bell(sc[this.jumpN] * 2, 0, 0.35, 0.12, false); }
else if (kind === 'hit') { this.gongSound(110, 0, 0.9, 0.5); this.bell(sc[0], 0.02, 0.4, 0.18, false); this.bell(sc[1], 0.02, 0.4, 0.14, false); }
else if (kind === 'stage') { [0, 1, 2, 3, 4].forEach((n, i) => this.bell(sc[n] * 2, i * 0.11, 0.9, 0.2)); this.bell(sc[0] * 4, 0.6, 1.4, 0.16); }
else if (kind === 'oops') { [4, 3, 2, 1].forEach((n, i) => this.bell(sc[n], i * 0.14, 0.7, 0.2)); }
else if (kind === 'win') {
this.gongSound(68, 0, 6, 0.8);
[0, 1, 2, 3, 4, 0, 1, 2, 3, 4].forEach((n, i) => this.bell(sc[n] * (i < 5 ? 2 : 4), 0.15 + i * 0.09, 1.2, 0.18));
}
}

stages() {
return [
{ name: 'Flying to Bali', mode: 'fly', len: 3400, speed: 250, obs: ['bird'], sign: 'BALI', hint: 'Tap to fly up' },
{ name: 'Scooter to Sanur', mode: 'ride', len: 4000, speed: 300, obs: ['pothole', 'chicken', 'offering', 'dog'], sign: 'SANUR HARBOUR', hint: 'Tap to jump' },
{ name: 'Boat to Lembongan', mode: 'boat', len: 3400, speed: 230, obs: ['wave', 'wave', 'driftwood'], sign: 'LEMBONGAN', hint: 'Tap to jump the waves' },
{ name: 'Across Lembongan to Sandy Bay', mode: 'island', len: 4600, speed: 300, obs: ['seaweed', 'crab', 'coconut', 'offering', 'crab'], sign: 'SANDY BAY', hint: 'Mangroves, Yellow Bridge, Devil\'s Tear' }
];
}

setup() {
if (this.isEntered() || this.c) return;
const c = document.getElementById('trip-canvas');
if (!c) { this.raf = requestAnimationFrame(() => this.setup()); return; }
this.c = c; this.ctx = c.getContext('2d');
const load = (src) => { const i = new Image(); i.src = src; return i; };
this.img = {
L: load('/assets/6af99b2cd2276e1ff3dece9d21d512c2.png'),
R: load('/assets/4b4cd9652fdd892b15de099aabfd829e.png'),
sun: load('/assets/1c2a749a0dddb8bffef23cf632ef1b0d.png'),
heart: load('/assets/c43f8ec45037325b9d16804b53f9f8c5.png')
};
if (document.fonts && document.fonts.load) document.fonts.load('40px "Ruby Jurgen Hand"'); document.fonts.load('700 40px "Ruby Jurgen Hand"');
this.mode = 'title'; this.t = 0; this.seed = 1; this.lastBoil = 0; this.scroll = 0;
this.stageIdx = 0; this.lives = 3; this.obs = []; this.dist = 0;
this.px = 190; this.py = 440; this.vy = 0; this.inv = 0;
this.last = performance.now();
const loop = (now) => {
if (this.dead || this.isEntered()) return;
const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
this.update(dt, now); this.draw();
this.raf = requestAnimationFrame(loop);
};
this.raf = requestAnimationFrame(loop);
}

ground(mode) { return mode === 'boat' ? 432 : 440; }

startStage(i, msg) {
const st = this.stages()[i];
this.stageIdx = i; this.dist = 0; this.obs = []; this.sign = null; this.nextSpawn = 520;
this.lives = 3; this.inv = 0; this.vy = 0;
this.py = st.mode === 'fly' ? 250 : this.ground(st.mode);
this.card = { title: msg || ((i + 1) + '. ' + st.name), sub: st.hint };
this.mode = 'card'; this.cardT = 2.0;
}

tap() {
if (!this.c) return;
const first = this.mode === 'title';
this.initAudio(first ? 1700 : 0);
if (this.ac && this.ac.state === 'suspended' && this.ac.resume) this.ac.resume();
if (first) { this.mode = 'gong'; this.gongT = 0; this.gongSound(62, 0, 6, 0.95); this.bell(290, 0.05, 2.4, 0.12); this.bell(580, 0.08, 2, 0.08); return; }
if (this.mode === 'gong') return;
if (this.mode === 'card') { if (this.cardT < 1.6) this.cardT = 0; return; }
if (this.mode !== 'play') return;
const st = this.stages()[this.stageIdx];
if (st.mode === 'fly') { this.vy = -330; this.sfx('flap'); return; }
const g = this.ground(st.mode);
const jv = st.mode === 'boat' ? -700 : -650;
if (this.py >= g - 1) { this.vy = jv; this.sfx('jump'); } else this.buffer = 0.2;
}

rand(a, b) { return a + Math.random() * (b - a); }

spawn(st) {
const type = st.obs[Math.floor(Math.random() * st.obs.length)];
const o = { type: type, x: 1010, ph: Math.random() * 6 };
o.y = type === 'bird' ? this.rand(80, 430) : this.ground(st.mode);
this.obs.push(o);
}

box(o) {
const B = {
bird: [-18, -10, 18, 8], pothole: [-22, -8, 22, 0], chicken: [-16, -36, 18, 0], offering: [-14, -14, 14, 0],
dog: [-28, -24, 34, 0], wave: [-16, -24, 16, 0], driftwood: [-26, -12, 26, 0], seaweed: [-28, -22, 28, 0], coconut: [-12, -24, 12, 0], crab: [-18, -20, 18, 0]
}[o.type];
return [o.x + B[0], o.y + B[1], o.x + B[2], o.y + B[3]];
}

playerBox(mode) {
const x = this.px, y = this.py;
if (mode === 'fly') return [x - 70, y - 16, x + 78, y + 16];
if (mode === 'boat') return [x - 30, y - 40, x + 40, y - 10];
return [x - 44, y - 92, x + 40, y - 4];
}

update(dt, now) {
if (now - this.lastBoil > 140) { this.seed = (this.seed % 997) + 1; this.lastBoil = now; }
this.t += dt;
if (this.mode === 'title') { this.scroll += 60 * dt; return; }
if (this.mode === 'gong') { this.scroll += 60 * dt; this.gongT += dt; if (this.gongT > 1.7) { this.playTime = 0; this.startStage(0); } return; }
if (this.mode === 'play' || this.mode === 'card') this.playTime = (this.playTime || 0) + dt;
if (this.mode === 'won' || this.mode === 'zoom') {
this.scroll += 30 * dt; this.movePetals(dt);
if (this.mode === 'won') { this.wonT += dt; if (this.wonT > 3.4) { this.mode = 'zoom'; this.zt = 0; } return; }
this.zt += dt;
const a = document.getElementById('gamelan-audio'); if (a) a.volume = Math.max(0, 0.45 * (1 - this.zt / 1.4));
if (this.zt >= 1.5 && !this.navigated) {
this.navigated = true;
this.enterSite();
}
return;
}
if (this.mode === 'card') { this.cardT -= dt; if (this.cardT <= 0) this.mode = 'play'; return; }
const st = this.stages()[this.stageIdx];
const sp = st.speed;
this.scroll += sp * dt; this.dist += sp * dt;
if (st.mode === 'fly') {
this.vy = Math.min(280, this.vy + 900 * dt); this.py += this.vy * dt;
if (this.py < 60) { this.py = 60; this.vy = 0; }
if (this.py > 470) { this.py = 470; this.vy = 0; }
} else {
const g = this.ground(st.mode);
this.vy += (st.mode === 'boat' ? 1500 : 1900) * dt; this.py += this.vy * dt;
if (this.py >= g) {
this.py = g; this.vy = 0;
if (this.buffer > 0) { this.vy = st.mode === 'boat' ? -700 : -650; this.buffer = 0; this.sfx('jump'); }
}
if (this.buffer > 0) this.buffer -= dt;
}
for (const o of this.obs) o.x -= sp * dt;
this.obs = this.obs.filter((o) => o.x > -120);
if (!this.sign && this.dist + 900 > st.len) this.sign = { x: 1060 };
else if (!this.sign && this.dist >= this.nextSpawn) { this.spawn(st); this.nextSpawn = this.dist + (st.mode === 'boat' ? this.rand(480, 720) : this.rand(st.mode === 'fly' ? 300 : 340, 580)); }
if (this.sign) {
this.sign.x -= sp * dt;
if (this.sign.x < this.px - 20) {
if (this.stageIdx === 3) { this.mode = 'won'; this.wonT = 0; this.obs = []; this.makePetals(); this.setState({ won: true }); this.sfx('win'); }
else { this.sfx('stage'); this.startStage(this.stageIdx + 1); }
return;
}
}
if (this.inv > 0) this.inv -= dt;
else {
const p = this.playerBox(st.mode);
for (const o of this.obs) {
const b = this.box(o);
if (p[0] < b[2] && p[2] > b[0] && p[1] < b[3] && p[3] > b[1]) {
this.lives -= 1; this.inv = 1.3; o.hit = true;
if (this.lives <= 0) { this.sfx('oops'); this.startStage(this.stageIdx, 'Oops! Try again'); } else this.sfx('hit');
break;
}
}
}
}

// ---------- hand-drawn helpers ----------
rnd() { const s = Math.sin((this.n++) * 12.9898 + this.seed * 78.233) * 43758.5453; return s - Math.floor(s); }
j(a) { return (this.rnd() - 0.5) * 2 * (a || 1.6); }
path(pts, opt) {
const o = opt || {}; const ctx = this.ctx;
const q = pts.map((p) => [p[0] + this.j(o.j), p[1] + this.j(o.j)]);
ctx.beginPath();
if (o.sharp || q.length < 3) {
ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
if (o.closed) ctx.closePath();
} else if (o.closed) {
const n = q.length; const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const m0 = mid(q[n - 1], q[0]); ctx.moveTo(m0[0], m0[1]);
for (let i = 0; i < n; i++) { const m = mid(q[i], q[(i + 1) % n]); ctx.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]); }
ctx.closePath();
} else {
ctx.moveTo(q[0][0], q[0][1]);
for (let i = 1; i < q.length - 1; i++) { const xc = (q[i][0] + q[i + 1][0]) / 2, yc = (q[i][1] + q[i + 1][1]) / 2; ctx.quadraticCurveTo(q[i][0], q[i][1], xc, yc); }
ctx.lineTo(q[q.length - 1][0], q[q.length - 1][1]);
}
if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
if (o.stroke !== false) { ctx.lineWidth = o.w || 4; ctx.strokeStyle = '#2A2926'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
}
ell(cx, cy, rx, ry, opt) {
const pts = []; const n = Math.max(10, Math.min(22, Math.round((rx + ry) / 3)));
for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
this.path(pts, Object.assign({ closed: true }, opt || {}));
}
fitText(s, x, y, size, maxW) {
const ctx = this.ctx; ctx.font = '700 ' + size + 'px "Ruby Jurgen Hand"';
const w = ctx.measureText(String(s).toUpperCase()).width;
const sz = w > maxW ? size * maxW / w : size;
this.text(s, x, y, sz); return Math.min(w, maxW) * (sz / size) / (w > maxW ? sz / size : 1);
}
panel(lines, cy) {
const ctx = this.ctx, ui = this.ui || 1, maxW = 860;
const items = lines.map(([t, sz]) => {
let size = sz * ui; ctx.font = '700 ' + size + 'px "Ruby Jurgen Hand"';
let w = ctx.measureText(String(t).toUpperCase()).width;
if (w > maxW) { size = size * maxW / w; w = maxW; }
return { t: t, size: size, w: w };
});
const bw = Math.max(...items.map((i) => i.w)) + 80;
const gap = 14 * ui;
const bh = items.reduce((a, i) => a + i.size, 0) + gap * (items.length - 1) + 56 * ui;
const x0 = 480 - bw / 2, y0 = cy ? Math.max(12, cy - bh / 2) : Math.max(60, 250 - bh / 2);
this.path([[x0, y0], [x0 + bw, y0], [x0 + bw, y0 + bh], [x0, y0 + bh]], { closed: true, sharp: true, w: 4, fill: '#fff' });
let y = y0 + 28 * ui;
for (const i of items) { this.text(i.t, 480, y + i.size / 2, i.size); y += i.size + gap; }
}
text(s, x, y, size, align) {
const ctx = this.ctx; ctx.fillStyle = '#2A2926'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
ctx.font = '700 ' + size + 'px "Ruby Jurgen Hand"'; ctx.fillText(String(s).toUpperCase(), x + this.j(0.6), y + this.j(0.6));
}
head(which, x, y, h, flip) {
const img = this.img[which]; if (!img || !img.complete || !img.naturalWidth) return;
const cr = which === 'L' ? [0, 0, 400, 620] : [375, 0, 445, 620];
const w = h * cr[2] / cr[3]; const ctx = this.ctx;
ctx.save(); ctx.translate(x + this.j(0.5), y + this.j(0.5)); if (flip) ctx.scale(-1, 1);
ctx.drawImage(img, cr[0], cr[1], cr[2], cr[3], -w / 2, -h, w, h); ctx.restore();
}
heartShape(x, y, s, filled) {
this.path([[x, y + s * 0.9], [x - s, y], [x - s * 0.8, y - s * 0.7], [x - s * 0.2, y - s * 0.7], [x, y - s * 0.3], [x + s * 0.2, y - s * 0.7], [x + s * 0.8, y - s * 0.7], [x + s, y]], { closed: true, w: 3, fill: filled ? '#111' : '#fff', j: 0.8 });
}

// ---------- scenery ----------
cloud(x, y, s) {
this.path([[x - 50 * s, y + 10 * s], [x - 55 * s, y - 8 * s], [x - 30 * s, y - 22 * s], [x - 6 * s, y - 34 * s], [x + 22 * s, y - 26 * s], [x + 46 * s, y - 14 * s], [x + 54 * s, y + 6 * s], [x + 20 * s, y + 14 * s], [x - 20 * s, y + 14 * s]], { closed: true, w: 3, fill: '#fff' });
}
palm(x, g, s) {
const tx = x + 22 * s, ty = g - 120 * s;
this.path([[x, g], [x + 6 * s, g - 40 * s], [x + 14 * s, g - 80 * s], [tx, ty]], { w: 5 });
const fr = [[-60, 10], [-40, -20], [0, -30], [40, -18], [62, 14]];
for (const f of fr) this.path([[tx, ty], [tx + f[0] * 0.5 * s, ty + f[1] * s - 14 * s], [tx + f[0] * s, ty + f[1] * s + 18 * s]], { w: 3 });
this.ell(tx - 4 * s, ty + 6 * s, 5 * s, 5 * s, { w: 2, fill: '#111' });
}
gate(x, g) {
for (const side of [-1, 1]) {
const b = x + side * 34;
const pts = side < 0
? [[b, g], [b - 60, g], [b - 60, g - 50], [b - 50, g - 50], [b - 50, g - 90], [b - 38, g - 90], [b - 38, g - 125], [b - 26, g - 125], [b - 26, g - 150], [b, g - 150]]
: [[b, g], [b + 60, g], [b + 60, g - 50], [b + 50, g - 50], [b + 50, g - 90], [b + 38, g - 90], [b + 38, g - 125], [b + 26, g - 125], [b + 26, g - 150], [b, g - 150]];
this.path(pts, { closed: true, sharp: true, w: 3, fill: '#fff' });
}
}
sea(y, amp) {
const pts = []; for (let x = -20; x <= 980; x += 30) pts.push([x, y + Math.sin(x * 0.045 + this.t * 2.2) * amp]);
this.path(pts, { w: 3 });
for (let k = 0; k < 7; k++) {
const wx = ((k * 170 - this.scroll * 0.9) % 1190 + 1190) % 1190 - 100, wy = y + 30 + (k % 3) * 26;
this.path([[wx, wy], [wx + 12, wy - 6], [wx + 24, wy], [wx + 36, wy - 6]], { w: 2 });
}
}
sky() {
if (this.mode === 'won' || this.mode === 'zoom') return;
const s = this.img.sun; if (s && s.complete && s.naturalWidth) this.ctx.drawImage(s, 820 + this.j(0.6), 26 + this.j(0.6), 96, 77);
for (let k = 0; k < 5; k++) {
const cx = ((k * 290 - this.scroll * 0.18) % 1450 + 1450) % 1450 - 150;
this.cloud(cx, 90 + (k % 3) * 40, 0.7 + (k % 2) * 0.3);
}
}
land(scroll) {
const pts = []; for (let x = -20; x <= 980; x += 40) pts.push([x, 350 + 22 * Math.sin((x + scroll * 0.15) * 0.008) + 12 * Math.sin((x + scroll * 0.15) * 0.021)]);
this.path(pts, { w: 3 });
for (let k = 0; k < 4; k++) { const px = ((k * 420 - scroll * 0.55) % 1680 + 1680) % 1680 - 200; this.palm(px, 440, k % 2 ? 0.9 : 1.1); }
const gx = ((900 - scroll * 0.55) % 2100 + 2100) % 2100 - 200; this.gate(gx, 440);
this.path([[-10, 440], [970, 440]], { w: 4 });
for (let k = 0; k < 13; k++) { const dx = ((k * 80 - scroll) % 1040 + 1040) % 1040 - 60; this.path([[dx, 482], [dx + 32, 482]], { w: 3 }); }
}

islandScene(st) {
const sc = this.scroll, d = this.dist, L = st.len, t = this.t;
const wrap = (v, m) => ((v % m) + m) % m;
// Nusa Penida on the horizon
this.path([[560, 372], [600, 334], [660, 322], [860, 320], [930, 332], [980, 352]], { w: 3 });
// sea
const sp = []; for (let x = -20; x <= 980; x += 30) sp.push([x, 372 + Math.sin(x * 0.05 + t * 2) * 2]);
this.path(sp, { w: 3 });
for (let k = 0; k < 8; k++) { const wx = wrap(k * 150 - sc * 0.35, 1200) - 120, wy = 384 + (k % 3) * 14; this.path([[wx, wy], [wx + 10, wy - 4], [wx + 20, wy], [wx + 30, wy - 4]], { w: 2 }); }
// seaweed farm plots, with a farmer now and then
for (let k = 0; k < 6; k++) {
const px = wrap(k * 260 - sc * 0.4, 1560) - 160, py = 398 + (k % 2) * 10;
this.path([[px, py], [px + 120, py], [px + 110, py + 12], [px - 10, py + 12]], { closed: true, sharp: true, w: 2 });
for (let m = 0; m < 6; m++) this.path([[px + 4 + m * 20, py - 3], [px + 2 + m * 20, py + 15]], { w: 2 });
if (k % 3 === 1) {
const fx = px + 60, fy = py - 2;
this.path([[fx, fy], [fx + 6, fy - 20], [fx + 16, fy - 30]], { w: 3 });
this.path([[fx + 6, fy - 20], [fx + 22, fy - 10]], { w: 2 });
this.path([[fx + 6, fy - 40], [fx + 18, fy - 48], [fx + 30, fy - 40]], { closed: true, sharp: true, w: 3, fill: '#fff' });
this.ell(fx + 18, fy - 36, 5, 5, { w: 2 });
}
}
// mangroves at the start
const mx0 = 960 + (L * 0.02 - d) * 0.7;
for (let k = 0; k < 5; k++) {
const mx = mx0 + k * 150; if (mx < -120 || mx > 1080) continue;
this.path([[mx - 50, 408], [mx - 30, 360], [mx - 6, 352]], { w: 3 }); this.path([[mx + 40, 410], [mx + 22, 362], [mx, 352]], { w: 3 });
this.path([[mx - 18, 412], [mx - 10, 372], [mx, 352]], { w: 3 });
this.path([[mx - 62, 334], [mx - 66, 312], [mx - 46, 296], [mx - 30, 280], [mx - 4, 276], [mx + 18, 282], [mx + 40, 288], [mx + 62, 306], [mx + 60, 330], [mx + 40, 344], [mx + 10, 350], [mx - 30, 348]], { closed: true, w: 3, fill: '#fff' });
for (let q = 0; q < 4; q++) this.path([[mx - 40 + q * 26, 318], [mx - 32 + q * 26, 312], [mx - 24 + q * 26, 318]], { w: 2 });
}
if (mx0 > -100 && mx0 < 700) this.text('Mangroves', mx0 + 300, 262, 20);
// the Yellow Bridge across the channel
const bx = 1000 + (L * 0.3 - d) * 0.6;
if (bx > -620 && bx < 1100) {
const Y = '#F2C53D', bw = 520, deck = 392;
this.path([[bx - 60, 400], [bx - 10, 380], [bx + 10, deck]], { w: 3 }); this.path([[bx + bw - 10, deck], [bx + bw + 10, 380], [bx + bw + 60, 400]], { w: 3 });
for (const tx of [bx + 20, bx + bw - 30]) this.path([[tx, deck], [tx, deck - 74], [tx + 12, deck - 74], [tx + 12, deck]], { closed: true, sharp: true, w: 3, fill: Y });
this.path([[bx + 26, deck - 72], [bx + bw / 2, deck - 14], [bx + bw - 24, deck - 72]], { w: 2 });
for (let h = 1; h < 12; h++) { const hx = bx + 26 + h * (bw - 50) / 12; const cy = deck - 72 + 58 * Math.sin(h / 12 * Math.PI); this.path([[hx, cy], [hx, deck - 4]], { w: 1.5 }); }
this.path([[bx + 10, deck - 4], [bx + bw - 10, deck - 4], [bx + bw - 10, deck + 4], [bx + 10, deck + 4]], { closed: true, sharp: true, w: 3, fill: Y });
if (bx > 0 && bx < 700) this.text('Yellow Bridge', bx + bw / 2, deck - 92, 20);
}
// Devil's Tear: rocks and sea spray near the end
const rx = 1000 + (L * 0.62 - d) * 0.8;
if (rx > -400 && rx < 1100) {
this.path([[rx - 80, 412], [rx - 60, 380], [rx - 30, 372], [rx, 360], [rx + 40, 368], [rx + 90, 384], [rx + 140, 380], [rx + 200, 412]], { w: 4, fill: '#fff' });
const ph = (t % 2.4) / 2.4;
if (ph < 0.55) {
const hgt = Math.sin(ph / 0.55 * Math.PI) * 120;
for (let k = -3; k <= 3; k++) this.path([[rx + 20 + k * 6, 362], [rx + 20 + k * 14, 362 - hgt * (1 - Math.abs(k) * 0.12)]], { w: 2 });
for (let k = 0; k < 9; k++) this.ell(rx + 20 + (k - 4) * 16, 362 - hgt * (0.6 + (k % 3) * 0.15), 3, 3, { w: 2 });
}
if (rx > 0 && rx < 800) this.text("Devil's Tear", rx + 40, 336 - (ph < 0.55 ? Math.sin(ph / 0.55 * Math.PI) * 120 : 0) - 14, 20);
}
// palms and the road
for (let k = 0; k < 3; k++) { const px = wrap(k * 560 - sc * 0.6, 1680) - 200; this.palm(px, 440, k % 2 ? 0.95 : 1.15); }
this.path([[-10, 440], [970, 440]], { w: 4 });
for (let k = 0; k < 13; k++) { const dx = wrap(k * 80 - sc, 1040) - 60; this.path([[dx, 482], [dx + 32, 482]], { w: 3 }); }
}
partySign(st) {
const sx = this.sign.x;
this.path([[sx - 60, 440], [sx - 60, 300]], { w: 4 }); this.path([[sx + 160, 440], [sx + 160, 300]], { w: 4 });
this.path([[sx - 60, 300], [sx + 50, 330], [sx + 160, 300]], { w: 2 });
for (let k = 1; k < 8; k++) { const lx = sx - 60 + k * 27.5; this.ell(lx, 302 + Math.sin(k / 8 * Math.PI) * 28 + 8, 4, 5, { w: 2, fill: k % 2 ? '#111' : '#fff' }); }
this.signpost(sx + 50, 440, st.sign);
}

// ---------- players ----------
scooter(x, y) {
const t = this.t;
for (let k = 1; k <= 3; k++) { const a = (t * 3 + k * 0.33) % 1; this.ell(x - 62 - a * 50, y - 20 - a * 10, 4 + a * 6, 3 + a * 5, { w: 2 }); }
this.ell(x - 34, y - 15, 15, 15, { w: 4, fill: '#fff' }); this.ell(x - 34, y - 15, 4, 4, { w: 3 });
this.ell(x + 36, y - 15, 15, 15, { w: 4, fill: '#fff' }); this.ell(x + 36, y - 15, 4, 4, { w: 3 });
this.path([[x - 54, y - 22], [x - 44, y - 40], [x, y - 42], [x + 16, y - 30], [x + 24, y - 22], [x - 54, y - 22]], { closed: true, w: 4, fill: '#fff' });
this.path([[x - 48, y - 45], [x + 2, y - 47]], { w: 7 });
this.path([[x + 36, y - 15], [x + 26, y - 66]], { w: 4, sharp: true });
this.path([[x + 18, y - 68], [x + 38, y - 72]], { w: 4 });
this.path([[x - 34, y - 48], [x - 34, y - 70]], { w: 4 }); this.path([[x - 34, y - 62], [x - 12, y - 60]], { w: 3 });
this.path([[x - 6, y - 48], [x - 6, y - 72]], { w: 4 }); this.path([[x - 6, y - 64], [x + 22, y - 68]], { w: 3 });
this.head('L', x - 36, y - 66, 58, false);
this.head('R', x - 4, y - 68, 62, true);
}
plane(x, y) {
const ctx = this.ctx; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-0.3, Math.min(0.3, this.vy * 0.0012))); ctx.translate(-x, -y);
for (let k = 0; k < 3; k++) this.path([[x - 150 - k * 6, y - 10 + k * 10], [x - 118 - k * 6, y - 10 + k * 10]], { w: 2 });
this.path([[x - 78, y - 8], [x - 106, y - 50], [x - 88, y - 50], [x - 56, y - 14]], { closed: true, sharp: true, w: 4, fill: '#fff' });
this.ell(x, y, 96, 24, { w: 4, fill: '#fff' });
this.path([[x + 70, y - 14], [x + 82, y - 8], [x + 88, y - 2]], { w: 3 });
for (const wx of [-12, -36, -60]) this.ell(x + wx, y - 4, 6, 6, { w: 2 });
for (const [wx, k] of [[20, 'L'], [52, 'R']]) {
this.ell(x + wx, y - 4, 14, 14, { w: 3, fill: '#fff' });
ctx.save(); ctx.beginPath(); ctx.arc(x + wx, y - 4, 13, 0, Math.PI * 2); ctx.clip();
this.head(k, x + wx, y + 14, 30, k === 'R'); ctx.restore();
}
this.path([[x - 10, y + 6], [x - 44, y + 42], [x - 24, y + 42], [x + 26, y + 8]], { closed: true, sharp: true, w: 4, fill: '#fff' });
ctx.restore();
}
boat(x, y) {
const b = Math.sin(this.t * 3) * 3; y += b;
this.path([[x - 112, y + 6], [x + 112, y + 6]], { w: 3 });
this.path([[x - 40, y - 14], [x - 76, y - 26], [x - 106, y + 4]], { w: 3 });
this.path([[x + 40, y - 14], [x + 76, y - 26], [x + 106, y + 4]], { w: 3 });
this.path([[x - 92, y - 24], [x - 70, y - 4], [x, y + 2], [x + 80, y - 6], [x + 102, y - 32], [x + 40, y - 22], [x - 40, y - 22]], { closed: true, w: 4, fill: '#fff' });
this.ell(x + 78, y - 14, 5, 5, { w: 2 }); this.ell(x + 79, y - 14, 1.5, 1.5, { w: 2, fill: '#111' });
this.path([[x + 4, y - 18], [x + 8, y - 142]], { w: 4, sharp: true });
this.path([[x + 8, y - 140], [x - 72, y - 30], [x + 72, y - 26]], { closed: true, sharp: true, w: 4, fill: '#fff' });
this.text('Ruby', x + 8, y - 96, 15); this.heartShape(x + 6, y - 78, 6, true); this.text('Jürgen', x + 6, y - 60, 15);
this.head('L', x - 50, y - 8, 36, false);
this.head('R', x + 52, y - 8, 36, true);
}

titleScene() {
this.sea(440, 4);
this.path([[560, 476], [600, 452], [690, 440], [980, 438], [980, 560], [560, 560]], { closed: true, w: 3, fill: '#fff' });
this.palm(932, 446, 0.95);
const bx = Math.min(300, -170 + this.t * 85);
this.boat(bx, 432);
this.gong(760, 196);
}
gong(cx, top) {
const ctx = this.ctx, g = this.gongT || 0, hit = this.mode === 'gong';
this.path([[cx - 118, 446], [cx - 112, top - 4]], { w: 5 });
this.path([[cx + 118, 446], [cx + 112, top - 4]], { w: 5 });
this.path([[cx - 140, top + 6], [cx - 128, top - 10], [cx, top - 2], [cx + 128, top - 10], [cx + 140, top + 6]], { w: 6 });
this.path([[cx - 140, top + 6], [cx - 150, top - 14], [cx - 136, top - 22]], { w: 3 });
this.path([[cx + 140, top + 6], [cx + 150, top - 14], [cx + 136, top - 22]], { w: 3 });
const sw = hit ? Math.sin(g * 11) * 0.09 * Math.exp(-g * 1.6) : Math.sin(this.t * 1.4) * 0.012;
ctx.save(); ctx.translate(cx, top); ctx.rotate(sw); ctx.translate(-cx, -top);
const gy = top + 98, r = 70;
this.path([[cx - 30, top], [cx - 26, gy - r + 6]], { w: 2.5 }); this.path([[cx + 30, top], [cx + 26, gy - r + 6]], { w: 2.5 });
const sh = hit ? Math.sin(g * 40) * 2.5 * Math.exp(-g * 2) : 0;
this.ell(cx + sh, gy, r, r, { w: 4, fill: '#fff' });
this.ell(cx + sh, gy, r - 14, r - 14, { w: 2 });
this.ell(cx + sh, gy, 22, 22, { w: 3, fill: '#111' });
this.ell(cx + sh - 6, gy - 7, 5, 5, { w: 1.5, fill: '#fff', j: 0.4 });
ctx.restore();
if (hit) {
for (let k = 0; k < 3; k++) {
const p = g * 0.9 - k * 0.22; if (p <= 0 || p >= 1) continue;
ctx.globalAlpha = 1 - p; this.ell(cx, gy, r + 20 + p * 190, r + 20 + p * 150, { w: 3 }); ctx.globalAlpha = 1;
}
} else {
const bob = Math.abs(Math.sin(this.t * 3)) * 10;
this.path([[cx - 150, gy + 30 - bob], [cx - 96, gy + 6 - bob]], { w: 4 });
this.path([[cx - 104, gy - 4 - bob], [cx - 96, gy + 6 - bob], [cx - 108, gy + 10 - bob]], { w: 4 });
}
}

// ---------- obstacles ----------
obstacle(o) {
const x = o.x, y = o.y, t = this.t + o.ph;
switch (o.type) {
case 'bird': { const f = Math.sin(t * 10) * 7; this.path([[x - 18, y + f * 0.3], [x - 9, y - 6 - f], [x, y], [x + 9, y - 6 - f], [x + 18, y + f * 0.3]], { w: 3 }); break; }
case 'pothole': this.ell(x, y - 3, 24, 6, { w: 3, fill: '#111' }); break;
case 'chicken': {
const h = Math.abs(Math.sin(t * 6)) * 3;
this.path([[x - 12, y - 24 - h], [x - 24, y - 38 - h], [x - 16, y - 22 - h], [x - 26, y - 28 - h]], { w: 3 });
this.ell(x, y - 20 - h, 14, 11, { w: 3, fill: '#fff' });
this.ell(x + 13, y - 33 - h, 6, 6, { w: 3, fill: '#fff' });
this.path([[x + 18, y - 35 - h], [x + 25, y - 32 - h], [x + 18, y - 30 - h]], { w: 2, sharp: true });
this.path([[x + 9, y - 39 - h], [x + 12, y - 44 - h], [x + 15, y - 39 - h]], { w: 2 });
this.path([[x - 3, y - 10], [x - 4, y]], { w: 2 }); this.path([[x + 4, y - 10], [x + 6, y]], { w: 2 });
break;
}
case 'offering':
this.path([[x - 13, y - 8], [x + 13, y - 8], [x + 11, y], [x - 11, y]], { closed: true, sharp: true, w: 3, fill: '#fff' });
for (const fx of [-6, 0, 6]) this.ell(x + fx, y - 12, 3, 3, { w: 2 });
this.path([[x + 4, y - 10], [x + 10, y - 30]], { w: 2 });
this.path([[x + 10, y - 32], [x + 6, y - 40], [x + 12, y - 48], [x + 8, y - 56]], { w: 1.5 });
break;
case 'dog':
this.ell(x, y - 10, 26, 10, { w: 3, fill: '#fff' });
this.ell(x + 26, y - 16, 10, 9, { w: 3, fill: '#fff' });
this.path([[x + 22, y - 24], [x + 26, y - 32], [x + 30, y - 23]], { w: 2, sharp: true });
this.path([[x - 24, y - 12], [x - 36, y - 18]], { w: 3 });
this.path([[x + 30, y - 40], [x + 38, y - 40], [x + 30, y - 32], [x + 38, y - 32]], { w: 2, sharp: true });
break;
case 'wave':
this.path([[x - 22, y], [x - 12, y - 14], [x + 2, y - 28], [x + 15, y - 25], [x + 9, y - 18], [x + 4, y - 21], [x + 22, y]], { w: 4, fill: '#fff' });
break;
case 'driftwood':
this.path([[x - 30, y - 6], [x + 30, y - 10]], { w: 10 }); this.path([[x + 8, y - 10], [x + 18, y - 22]], { w: 4 });
break;
case 'seaweed':
this.path([[x - 28, y], [x - 20, y - 14], [x - 8, y - 20], [x + 6, y - 18], [x + 18, y - 22], [x + 28, y]], { w: 3, fill: '#fff' });
for (const sx of [-14, 0, 14]) this.path([[x + sx, y - 2], [x + sx + 4, y - 8], [x + sx - 2, y - 14]], { w: 2 });
break;
case 'crab': {
const dx = Math.sin(t * 8) * 3, cx = x + dx;
for (const sd of [-1, 1]) for (const k of [0, 1, 2]) this.path([[cx + sd * 8, y - 8], [cx + sd * (16 + k * 3), y - 10 + k * 2], [cx + sd * (18 + k * 4), y]], { w: 2 });
this.ell(cx, y - 10, 13, 8, { w: 3, fill: '#fff' });
this.path([[cx - 4, y - 16], [cx - 6, y - 24]], { w: 2 }); this.path([[cx + 4, y - 16], [cx + 6, y - 24]], { w: 2 });
this.ell(cx - 6, y - 25, 2, 2, { w: 2, fill: '#111' }); this.ell(cx + 6, y - 25, 2, 2, { w: 2, fill: '#111' });
this.path([[cx - 11, y - 12], [cx - 18, y - 18]], { w: 3 }); this.ell(cx - 20, y - 20, 5, 4, { w: 2, fill: '#fff' });
this.path([[cx + 11, y - 12], [cx + 18, y - 18]], { w: 3 }); this.ell(cx + 20, y - 20, 5, 4, { w: 2, fill: '#fff' });
break;
}
case 'coconut':
this.ell(x, y - 12, 12, 12, { w: 3, fill: '#fff' }); for (const [dx, dy] of [[-3, -16], [3, -16], [0, -10]]) this.ell(x + dx, y + dy, 1.8, 1.8, { w: 2, fill: '#111' });
break;
}
}
signpost(x, g, label) {
const ctx = this.ctx; ctx.font = '700 28px "Ruby Jurgen Hand"';
const hw = Math.max(70, ctx.measureText(label).width / 2 + 22);
this.path([[x, g], [x, g - 108]], { w: 5 });
this.path([[x - hw, g - 150], [x + hw, g - 150], [x + hw, g - 108], [x - hw, g - 108]], { closed: true, sharp: true, w: 4, fill: '#fff' });
this.text(label, x, g - 128, 28);
}
island(x, g, volcano) {
const pts = volcano
? [[x - 300, g], [x - 220, g - 40], [x - 120, g - 90], [x - 60, g - 170], [x - 30, g - 172], [x + 40, g - 70], [x + 160, g - 30], [x + 260, g]]
: [[x - 260, g], [x - 180, g - 30], [x - 60, g - 46], [x + 80, g - 40], [x + 200, g - 18], [x + 260, g]];
this.path(pts, { w: 4, fill: '#fff' });
if (!volcano) { this.palm(x - 120, g - 36, 0.8); this.palm(x + 60, g - 42, 0.9); }
}

// ---------- frame ----------
draw() {
const c = this.c, ctx = this.ctx; if (!ctx) return;
const dpr = Math.min(2, window.devicePixelRatio || 1);
if (c.width !== 960 * dpr) { c.width = 960 * dpr; c.height = 540 * dpr; }
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const cw = c.clientWidth || 960; this.ui = Math.max(1, Math.min(1.9, 620 / cw));
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 960, 540);
this.n = 0;
const st = this.stages()[this.stageIdx];
const mode = (this.mode === 'title' || this.mode === 'gong') ? 'title' : (this.mode === 'won' || this.mode === 'zoom') ? 'party' : st.mode;
let zk = 0;
if (this.mode === 'zoom') {
zk = Math.min(1, this.zt / 1.4);
const zs = 1 + Math.pow(zk, 3) * 22, fx = 474, fy = 292;
ctx.translate(fx, fy); ctx.scale(zs, zs); ctx.translate(-fx, -fy);
}

this.sky();
if (mode === 'title') {
this.titleScene();
} else if (mode === 'fly') {
this.sea(505, 3);
if (this.sign) { this.island(this.sign.x + 120, 500, true); this.signpost(this.sign.x + 120, 470, st.sign); }
} else if (mode === 'boat') {
this.path([[520, 432], [660, 330], [700, 326], [840, 432]], { w: 3 });
if (this.sign) { this.island(this.sign.x + 140, 432, false); this.signpost(this.sign.x + 60, 400, st.sign); }
this.sea(432, 4);
} else if (mode === 'island') {
this.islandScene(st);
if (this.sign) this.partySign(st);
} else if (mode === 'party') {
this.path([[-10, 470], [970, 470]], { w: 4 });
this.path([[40, 470], [40, 60]], { w: 4 }); this.path([[920, 470], [920, 60]], { w: 4 });
this.path([[40, 60], [480, 90], [920, 60]], { w: 2 });
for (let k = 1; k < 16; k++) { const lx = 40 + k * 55; const ly = 60 + Math.sin(k / 16 * Math.PI) * 30 + 8; this.ell(lx, ly, 5, 6, { w: 2, fill: (k + Math.floor(this.t * 3)) % 2 ? '#111' : '#fff' }); }
this.palm(110, 470, 1.1); this.palm(800, 470, 1.2);
} else {
this.land(this.scroll);
if (this.sign) {
if (this.stageIdx === 3) {
const sx = this.sign.x;
this.path([[sx - 60, 440], [sx - 60, 300]], { w: 4 }); this.path([[sx + 160, 440], [sx + 160, 300]], { w: 4 });
this.path([[sx - 60, 300], [sx + 50, 330], [sx + 160, 300]], { w: 2 });
for (let k = 1; k < 8; k++) { const lx = sx - 60 + k * 27.5; this.ell(lx, 302 + Math.sin(k / 8 * Math.PI) * 28 + 8, 4, 5, { w: 2, fill: k % 2 ? '#111' : '#fff' }); }
this.signpost(sx + 50, 440, st.sign);
} else {
this.signpost(this.sign.x, 440, st.sign);
this.path([[this.sign.x + 120, 440], [this.sign.x + 960, 440]], { w: 6 });
}
}
}

for (const o of this.obs) this.obstacle(o);

const blink = this.inv > 0 && Math.floor(this.inv * 10) % 2 === 0;
if (!blink && mode !== 'title' && this.mode !== 'won' && this.mode !== 'zoom') {
if (mode === 'fly') this.plane(this.px, this.py);
else if (mode === 'boat') this.boat(this.px, this.py);
else this.scooter(this.px, this.py);
}

if (this.mode === 'play' || this.mode === 'card') {
const hu = this.ui || 1;
for (let k = 0; k < 3; k++) this.heartShape(34 * hu + k * 34 * hu, 36 * hu, 12 * hu, k < this.lives);
const prog = (this.stageIdx + Math.min(1, this.dist / st.len)) / 4;
this.path([[360, 34], [600, 34]], { w: 3 });
for (let k = 0; k <= 4; k++) this.path([[360 + k * 60, 26], [360 + k * 60, 42]], { w: 3 });
this.ell(360 + 240 * prog, 34, 8, 8, { w: 3, fill: '#111' });
this.text((this.stageIdx + 1) + '/4', 616 + 24 * hu, 36 * hu, 22 * hu, 'left');
}

if (this.mode === 'title') {
this.panel([['Get to the party', 40], [Math.floor(this.t * 2) % 2 === 0 ? 'Tap the gong to begin' : ' ', 28]], 96);
}
if (this.mode === 'gong') {
this.panel([['Get to the party', 40], ['Plane, scooter, boat, scooter', 26]], 96);
}
if (this.mode === 'card') {
this.panel([[this.card.title, 44], [this.card.sub, 26]]);
}
if (this.mode === 'won' || this.mode === 'zoom') {
const h = this.img.heart; const s = 1 + Math.max(0, Math.sin(this.t * 4)) * 0.05;
if (h && h.complete && h.naturalWidth) { const H = 240 * s, W = H * 820 / 1020; ctx.drawImage(h, 480 - W / 2 + this.j(0.8), 455 - H + this.j(0.8), W, H); }
ctx.globalAlpha = Math.max(0, 1 - zk * 3);
const us = Math.min(1.3, this.ui || 1);
this.fitText('You made it!', 480, 140 - (us - 1) * 40, 52 * us, 900);
this.fitText(this.playTime ? ('In ' + Math.max(1, Math.round(this.playTime)) + ' seconds. See you on Lembongan') : 'See you on Lembongan', 480, 186 - (us - 1) * 10, 26 * us, 900);
ctx.globalAlpha = 1;
for (const p of this.petals || []) this.flower(p.x, p.y, p.s, p.r);
if (this.mode === 'zoom') {
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, Math.min(1, (zk - 0.45) / 0.5)) + ')';
ctx.fillRect(0, 0, 960, 540);
ctx.globalAlpha = Math.max(0, Math.min(1, (zk - 0.6) / 0.3));
this.fitText('Opening your invitation', 480, 270, 40 * (this.ui || 1), 900);
ctx.globalAlpha = 1;
}
}
}
makePetals() {
this.petals = [];
for (let i = 0; i < 26; i++) this.petals.push({ x: Math.random() * 960, y: -40 - Math.random() * 500, vx: (Math.random() - 0.5) * 40, vy: 50 + Math.random() * 70, s: 7 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 2 });
}
movePetals(dt) {
for (const p of this.petals || []) {
p.x += (p.vx + Math.sin(this.t * 2 + p.r) * 20) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
if (this.mode === 'won' && p.y > 560) { p.y = -30; p.x = Math.random() * 960; }
}
}
flower(x, y, s, rot) {
for (let i = 0; i < 5; i++) {
const a = rot + i * Math.PI * 2 / 5, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
this.path([[x + ca * s * 0.15, y + sa * s * 0.15], [x + ca * s * 0.7 + px * s * 0.4, y + sa * s * 0.7 + py * s * 0.4], [x + ca * s * 1.15, y + sa * s * 1.15], [x + ca * s * 0.8 - px * s * 0.25, y + sa * s * 0.8 - py * s * 0.25]], { closed: true, w: 1.6, fill: '#fff', j: 0.5 });
}
this.ell(x, y, s * 0.18, s * 0.18, { w: 1.5, fill: '#111', j: 0.3 });
}


  }

  function boot() {
    if (window.__invitationBooted) return;
    window.__invitationBooted = true;
    const app = new Invitation();
    window.__invitation = app;
    app.bind();
    app.render();
    app.readGuest();
    app.startWaterLoop();
    app.startPostcardMusic();
    app.tickClock();
    app.clockIv = setInterval(() => app.tickClock(), 20000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

import * as THREE from "three";
import { Engine } from "./physic/Engine.js";
import PhysicsTable from "./physic/Table.js";
import { PhysicsBall } from "./physic/Ball.js";
import { Vector3 } from "./physic/Vector3.js";

const PX_TO_M = 0.005;
const PHYS_BALL_RADIUS = 0.06;

const cueAudio = new Audio("./assets/sounds/cueHit.wav");
const ballHitAudio = new Audio("./assets/sounds/ballHit2.wav");
const cushionAudio = new Audio("./assets/sounds/cushionHit.wav");
const pocketAudio = new Audio("./assets/sounds/pocketHit.wav");

[cueAudio, ballHitAudio, cushionAudio, pocketAudio].forEach((audio) => {
  audio.load();
  audio.preload = "auto";
});

let soundEnabled = true;
function playSoundEffect(soundObj, volume = 0.5) {
  if (!soundEnabled) return;
  try {
    soundObj.currentTime = 0;
    soundObj.volume = volume;
    soundObj.play().catch((e) => console.log("Sound play failed:", e));
  } catch (e) {
    console.log("Sound error:", e);
  }
}

export function renderBalls(tableElement, scaleFactor = 1) {
  if (!tableElement) return { setPlayerTurn: () => {} };

  const width = 800 * scaleFactor;
  const height = 450 * scaleFactor;
  const ballRadiusPx = 11.5 * scaleFactor;
  const playMinXPx = 65 * scaleFactor,
    playMaxXPx = 735 * scaleFactor;
  const playMinYPx = 55 * scaleFactor,
    playMaxYPx = 395 * scaleFactor;
  const extraMarginPx = 7 * scaleFactor;

  const oldCanvas = tableElement.querySelector("canvas");
  if (oldCanvas) oldCanvas.remove();

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, width, height, 0, 1, 1000);
  camera.position.z = 100;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.domElement.style.position = "absolute";
  renderer.domElement.style.zIndex = "3"; 
  tableElement.appendChild(renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(
    150 * scaleFactor,
    -100 * scaleFactor,
    350 * scaleFactor,
  );
  dirLight.castShadow = true;
  scene.add(dirLight);
  const fillLight = new THREE.DirectionalLight(0xccaa88, 0.4);
  fillLight.position.set(
    -200 * scaleFactor,
    150 * scaleFactor,
    100 * scaleFactor,
  );
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
  rimLight.position.set(-100, 0, 200);
  scene.add(rimLight);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(
      playMaxXPx - playMinXPx + 40,
      playMaxYPx - playMinYPx + 40,
    ),
    new THREE.ShadowMaterial({
      opacity: 0.25,
      color: 0x000000,
      transparent: true,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(
    (playMinXPx + playMaxXPx) / 2,
    (playMinYPx + playMaxYPx) / 2,
    0.01,
  );
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);


  const physTable = new PhysicsTable();
  physTable.minX = playMinXPx * PX_TO_M;
  physTable.maxX = playMaxXPx * PX_TO_M;
  physTable.minZ = playMinYPx * PX_TO_M;
  physTable.maxZ = playMaxYPx * PX_TO_M;
  physTable.frictionCoefficient = 0.08;
  physTable.gravity = 9.81;

  if (typeof physTable.updatePockets === "function") {
    physTable.updatePockets();
  }
  if (!physTable.pockets || physTable.pockets.length === 0) {
    const left = physTable.minX;
    const right = physTable.maxX;
    const top = physTable.minZ;
    const bottom = physTable.maxZ;
    const midX = (left + right) / 2;
    physTable.pockets = [
      { position: new Vector3(left, 0, top), radius: 0.05 },
      { position: new Vector3(midX, 0, top), radius: 0.05 },
      { position: new Vector3(right, 0, top), radius: 0.05 },
      { position: new Vector3(left, 0, bottom), radius: 0.05 },
      { position: new Vector3(midX, 0, bottom), radius: 0.05 },
      { position: new Vector3(right, 0, bottom), radius: 0.05 },
    ];
  } else {
    physTable.pockets.forEach((p) => (p.radius = 0.05));
  }

  if (typeof physTable.isBallInPocket !== "function") {
    physTable.isBallInPocket = function (ball) {
      for (const pocket of this.pockets) {
        const dx = ball.position.x - pocket.position.x;
        const dz = ball.position.z - pocket.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < pocket.radius - ball.radius * 0.8) {
          return true;
        }
      }
      return false;
    };
  }

  const engine = new Engine(physTable);
  window.engine = engine;

  const ballsMap = new Map();
  let whiteBallId = null;
  let fallingBalls = [];

  let currentTurn = 1;
  let shotInProgress = false;
  let ballsPocketedThisTurn = 0;
  let whitePocketedThisTurn = false;
  let gameOver = false;
  let winner = null;
  let playerGroup = { 1: null, 2: null };
  let pocketedBallsDetails = { 1: [], 2: [] };

  const spriteImage = new Image();
  spriteImage.src = "./assets/spotSpriteSheet.png";

  function generateBilliardTexture(ballNumber, isStriped, baseColor) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    ctx.imageSmoothingEnabled = false;

    if (isStriped) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, canvas.height * 0.25, canvas.width, canvas.height * 0.5);
    } else {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const centerX = canvas.width / 2,
      centerY = canvas.height / 2;
    if (spriteImage.complete && spriteImage.naturalWidth > 0) {
      const cols = 4,
        rows = 4;
      let index = ballNumber !== "" ? parseInt(ballNumber) : 0;
      const col = index % cols,
        row = Math.floor(index / cols);
      const sw = spriteImage.width / cols,
        sh = spriteImage.height / rows;
      const dw = canvas.width * 0.18,
        dh = canvas.height * 0.3;
      ctx.drawImage(
        spriteImage,
        col * sw,
        row * sh,
        sw,
        sh,
        centerX - dw / 2,
        centerY - dh / 2,
        dw,
        dh,
      );
    } else if (ballNumber !== "") {
      const r = canvas.width * 0.13;
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.fillStyle = "#000000";
      ctx.font = `bold ${canvas.width * 0.24}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ballNumber.toString(), centerX, centerY);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    if (renderer) {
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }
    return texture;
  }

  function createBall(number, isStriped, colorHex, xPx, yPx) {
    const geometry = new THREE.SphereGeometry(ballRadiusPx, 128, 128);
    const texture = generateBilliardTexture(number, isStriped, colorHex);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.05,
      envMapIntensity: 0.3,
      transparent: true, 
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(xPx, yPx, 0.12);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { number, isStriped, colorHex };
    mesh.rotation.y = 4.7;
    scene.add(mesh);

    const id = number === "" ? "white" : `ball_${number}`;
    const physX = xPx * PX_TO_M;
    const physZ = yPx * PX_TO_M;
    const pos = new Vector3(physX, 0, physZ);
    const vel = new Vector3(0, 0, 0);
    const physBall = new PhysicsBall(id, pos, vel);
    physBall.radius = PHYS_BALL_RADIUS;
    physBall.mass = 0.17;
    physBall.resistance_coeff = 0.98;
    physBall.userData = { mesh, number, isStriped, colorHex };
    engine.addBall(physBall);
    ballsMap.set(id, mesh);
    if (number === "") whiteBallId = id;
    return mesh;
  }

  const x0 = 540 * scaleFactor,
    y0 = 225 * scaleFactor;
  const d = ballRadiusPx * 2,
    dx = d * 0.866;
  const poolRack = [
    { num: 1, striped: false, color: "#ffd700", row: 0, col: 0 },
    { num: 9, striped: true, color: "#ffd700", row: 1, col: 0 },
    { num: 2, striped: false, color: "#0000ff", row: 1, col: 1 },
    { num: 10, striped: true, color: "#0000ff", row: 2, col: 0 },
    { num: 8, striped: false, color: "#000000", row: 2, col: 1 },
    { num: 3, striped: false, color: "#ff0000", row: 2, col: 2 },
    { num: 11, striped: true, color: "#ff0000", row: 3, col: 0 },
    { num: 4, striped: false, color: "#800080", row: 3, col: 1 },
    { num: 12, striped: true, color: "#800080", row: 3, col: 2 },
    { num: 5, striped: false, color: "#ff5500", row: 3, col: 3 },
    { num: 6, striped: false, color: "#008000", row: 4, col: 0 },
    { num: 13, striped: true, color: "#ff5500", row: 4, col: 1 },
    { num: 14, striped: true, color: "#008000", row: 4, col: 2 },
    { num: 7, striped: false, color: "#800000", row: 4, col: 3 },
    { num: 15, striped: true, color: "#800000", row: 4, col: 4 },
  ];

  function initBalls() {
    poolRack.forEach((b) => {
      const x = x0 + b.row * dx;
      const y = y0 + (b.col - b.row / 2) * d;
      createBall(b.num, b.striped, b.color, x, y);
    });
    createBall("", false, "#ffffff", 220 * scaleFactor, 225 * scaleFactor);
  }
  initBalls();

  spriteImage.onload = () => {
    for (let [id, mesh] of ballsMap) {
      const { number, isStriped, colorHex } = mesh.userData;
      mesh.material.map = generateBilliardTexture(number, isStriped, colorHex);
      mesh.material.needsUpdate = true;
    }
  };
  spriteImage.onerror = (err) =>
    console.warn("لم يتم تحميل صورة الأرقام، سيتم استخدام النص البديل", err);

  function syncMeshes() {
    for (const ball of engine.balls) {
      const mesh = ballsMap.get(ball.id);
      if (mesh) {
        const newX = ball.position.x / PX_TO_M;
        const newY = ball.position.z / PX_TO_M;

        if (
          mesh.userData.lastX !== undefined &&
          mesh.userData.lastY !== undefined
        ) {
          const dx = newX - mesh.userData.lastX;
          const dy = newY - mesh.userData.lastY;
          const distance = Math.hypot(dx, dy);
          if (distance > 0.01) {
            const axis = new THREE.Vector3(-dy, dx, 0).normalize();
            const angle = distance / ballRadiusPx;
            mesh.rotateOnWorldAxis(axis, angle);
          }
        }

        mesh.position.x = newX;
        mesh.position.y = newY;
        mesh.position.z = 0.12;

        mesh.userData.lastX = newX;
        mesh.userData.lastY = newY;
      }
    }
  }

  function updateFallingBalls(dt) {
    for (let i = fallingBalls.length - 1; i >= 0; i--) {
      const fb = fallingBalls[i];
      fb.timer += dt;

      const duration = fb.duration || 0.45;
      const progress = Math.min(fb.timer / duration, 1);

      if (fb.pocketX !== undefined) {
        fb.mesh.position.x += (fb.pocketX - fb.mesh.position.x) * 0.4;
        fb.mesh.position.y += (fb.pocketY - fb.mesh.position.y) * 0.4;
      }

      const ease = progress * progress;
      const scale = Math.max(0.1, 1 - ease);
      fb.mesh.scale.set(scale, scale, scale);

      if (fb.mesh.material) {
        fb.mesh.material.transparent = true;
        fb.mesh.material.opacity = 1 - progress;
        const darkness = 1 - ease;
        fb.mesh.material.color.setRGB(darkness, darkness, darkness);
      }

      if (progress >= 1) {
        scene.remove(fb.mesh);
        if (fb.isWhite) {
          respawnWhiteBall();
        }
        fallingBalls.splice(i, 1);
      }
    }
  }

  let nameSpan1, nameSpan2;
  let playerCircles1 = [],
    playerCircles2 = [];
  let pocketedBallsCount = { 1: 0, 2: 0 };
  const avatarUrl = "./assets/avatar.png";

  function createPocketedBallImage(ballNumber, colorHex, isStriped) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.imageSmoothingEnabled = true;

    if (isStriped) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = colorHex;
      ctx.fillRect(0, canvas.height * 0.23, canvas.width, canvas.height * 0.54);
    } else {
      ctx.fillStyle = colorHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    if (ballNumber !== "" && ballNumber !== undefined) {
      const r = canvas.width * 0.2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.fillStyle = "#000000";
      ctx.font = `bold ${canvas.width * 0.24}px Arial`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ballNumber.toString(), centerX, centerY);
    }

    return canvas.toDataURL();
  }

  function addPocketedBall(pid, number, colorHex, isStriped) {
    const circles = pid === 1 ? playerCircles1 : playerCircles2;
    const cnt = pocketedBallsCount[pid];

    if (cnt < 7 && circles[cnt]) {
      const imgData = createPocketedBallImage(number, colorHex, isStriped);
      circles[cnt].style.backgroundImage = `url(${imgData})`;
      circles[cnt].style.backgroundSize = "cover";
      circles[cnt].style.border = "2px solid gold";
      circles[cnt].style.boxShadow = "0 0 10px #ffaa00";

      pocketedBallsCount[pid]++;
      pocketedBallsDetails[pid].push(number);
    }
  }

  function setPlayerTurn(p) {
    if (p === 1 || p === 2) {
      currentTurn = p;
      if (nameSpan1 && nameSpan2) {
        nameSpan1.style.color = p === 1 ? "#88ccff" : "#aaaaaa";
        nameSpan2.style.color = p === 2 ? "#88ccff" : "#aaaaaa";

        document.querySelectorAll(".crown-tag").forEach((el) => el.remove());
        document.querySelectorAll(".winner-cup").forEach((el) => el.remove());
      }
    }
  }

  function showWinner(player) {
    const panel = tableElement.querySelector(".players-panel");
    if (!panel) return;
    const cards = panel.querySelectorAll("div");
    if (cards.length >= 2) {
      const winnerCard = player === 1 ? cards[0] : cards[1];
      const loserCard = player === 1 ? cards[1] : cards[0];

      winnerCard
        .querySelectorAll(".winner-cup, .crown-tag")
        .forEach((el) => el.remove());

      const cupSpan = document.createElement("span");
      cupSpan.className = "winner-cup";
      cupSpan.textContent = "🏆";
      cupSpan.style.fontSize = "32px";
      cupSpan.style.position = "absolute";
      cupSpan.style.top = "-35px";
      cupSpan.style.left = "50%";
      cupSpan.style.transform = "translateX(-50%)";
      cupSpan.style.zIndex = "20";
      cupSpan.style.filter = "drop-shadow(0 0 15px gold)";
      winnerCard.style.position = "relative";
      winnerCard.appendChild(cupSpan);

      const nameSpan = player === 1 ? nameSpan1 : nameSpan2;
      if (nameSpan) {
        nameSpan.style.color = "#ffd700";
        nameSpan.style.fontSize = "20px";
        nameSpan.style.textShadow = "0 0 20px #ffaa00, 0 0 40px #ff8800";
        nameSpan.textContent += " (الفائز!)";
      }

      winnerCard.style.background = "linear-gradient(135deg, #1a2a3a, #2a4a5a)";
      winnerCard.style.border = "3px solid #ffd700";
      winnerCard.style.boxShadow = "0 0 30px rgba(255,215,0,0.7)";

      loserCard.style.opacity = "0.5";
      const loserName = player === 1 ? nameSpan2 : nameSpan1;
      if (loserName) loserName.style.color = "#666";

      showVictoryMessage(player);
    }
    gameOver = true;
    winner = player;
    isStriking = false;
    strikePhase = 0;
  }

  function showVictoryMessage(player) {
    const msg = document.createElement("div");
    msg.textContent = `🏆 اللاعب ${player} يفوز! 🏆`;
    Object.assign(msg.style, {
      position: "absolute",
      top: "10%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      fontSize: "48px",
      fontWeight: "bold",
      color: "#ffd700",
      textShadow: "0 0 30px #ff8800, 0 0 60px #ff4400",
      zIndex: "300",
      background: "rgba(0,0,0,0.7)",
      padding: "20px 40px",
      borderRadius: "20px",
      border: "4px solid #ffd700",
      pointerEvents: "none",
      fontFamily: "Arial, sans-serif",
      animation: "victoryPulse 1s infinite alternate",
    });
    tableElement.appendChild(msg);

    if (!document.getElementById("victory-style")) {
      const style = document.createElement("style");
      style.id = "victory-style";
      style.textContent = `
                @keyframes victoryPulse {
                    0% { transform: translate(-50%, -50%) scale(1); opacity: 0.8; }
                    100% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
                }
            `;
      document.head.appendChild(style);
    }
    setTimeout(() => {
      msg.remove();
    }, 5000);
  }

  function addPlayersPanel() {
    const old = tableElement.querySelector(".players-panel");
    if (old) old.remove();
    const panel = document.createElement("div");
    panel.className = "players-panel";
    Object.assign(panel.style, {
      position: "absolute",
      top: "-80px",
      left: "0",
      right: "0",
      display: "flex",
      justifyContent: "space-between",
      padding: "6px 15px",
      backgroundColor: "transparent",
      borderRadius: "25px",
      fontFamily: "Arial,sans-serif",
      zIndex: "200",
      gap: "20px",
    });
    const players = [{ name: "Player 1" }, { name: "Player 2" }];
    players.forEach((player, idx) => {
      const card = document.createElement("div");
      Object.assign(card.style, {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        backgroundColor: "transparent",
        padding: "4px 12px",
        borderRadius: "40px",
        minWidth: "140px",
        border: "1px solid #5a7d9a",
        position: "relative",
      });
      const avatarImg = document.createElement("img");
      avatarImg.src = avatarUrl;
      avatarImg.style.width = "32px";
      avatarImg.style.height = "32px";
      avatarImg.style.borderRadius = "50%";
      avatarImg.style.border = "2px solid #88aacc";
      avatarImg.onerror = () => {
        avatarImg.src =
          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='45' fill='%234a6a8a'/%3E%3Ctext x='50' y='70' font-size='50' text-anchor='middle' fill='white'%3E👤%3C/text%3E%3C/svg%3E";
      };
      const infoDiv = document.createElement("div");
      infoDiv.style.display = "flex";
      infoDiv.style.flexDirection = "column";
      infoDiv.style.gap = "4px";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = player.name;
      nameSpan.style.fontSize = "14px";
      nameSpan.style.fontWeight = "bold";
      nameSpan.style.color = "#cccccc";
      const circlesContainer = document.createElement("div");
      circlesContainer.style.display = "flex";
      circlesContainer.style.gap = "5px";
      circlesContainer.style.backgroundColor = "transparent";
      circlesContainer.style.padding = "3px 6px";
      const circlesArray = [];
      for (let i = 0; i < 7; i++) {
        const circle = document.createElement("div");
        circle.style.width = "18px";
        circle.style.height = "18px";
        circle.style.borderRadius = "50%";
        circle.style.backgroundColor = "#1e2a36";
        circle.style.border = "1px solid #7aa9cc";
        circle.style.backgroundSize = "cover";
        circle.style.backgroundPosition = "center";
        circlesContainer.appendChild(circle);
        circlesArray.push(circle);
      }
      infoDiv.appendChild(nameSpan);
      infoDiv.appendChild(circlesContainer);
      card.appendChild(avatarImg);
      card.appendChild(infoDiv);
      panel.appendChild(card);
      if (idx === 0) {
        nameSpan1 = nameSpan;
        playerCircles1 = circlesArray;
      } else {
        nameSpan2 = nameSpan;
        playerCircles2 = circlesArray;
      }
    });
    if (
      window.getComputedStyle(tableElement).position !== "absolute" &&
      window.getComputedStyle(tableElement).position !== "relative"
    )
      tableElement.style.position = "relative";
    tableElement.style.marginTop = "80px";
    tableElement.appendChild(panel);
    setPlayerTurn(1);
  }
  addPlayersPanel();

  function handlePocketedBalls() {
    const currentIds = new Set(engine.balls.map((b) => b.id));

    for (let [id, mesh] of ballsMap.entries()) {
      if (!currentIds.has(id) && !fallingBalls.some((fb) => fb.id === id)) {
        const isWhite = id === "white";
        let pocketX = mesh.position.x,
          pocketY = mesh.position.y;

        fallingBalls.push({
          id: id,
          mesh: mesh,
          timer: 0,
          duration: 0.45,
          isWhite: isWhite,
          startX: mesh.position.x,
          startY: mesh.position.y,
          pocketX: pocketX,
          pocketY: pocketY,
        });
        ballsMap.delete(id);

        if (!isWhite) {
          const num = mesh.userData.number;
          const isStriped = mesh.userData.isStriped;
          const color = mesh.userData.colorHex;

          if (num === 8) {
            const playerBalls =
              currentTurn === 1
                ? pocketedBallsDetails[1]
                : pocketedBallsDetails[2];
            if (playerBalls.length === 7) {
              showWinner(currentTurn);
            } else {
              const loser = currentTurn;
              const winner = loser === 1 ? 2 : 1;
              showWinner(winner);
            }
            playSoundEffect(pocketAudio, 0.6);
            continue;
          }

          if (!playerGroup[currentTurn] && num !== 8) {
            playerGroup[currentTurn] = isStriped ? "stripes" : "solids";
            const opponent = currentTurn === 1 ? 2 : 1;
            playerGroup[opponent] = isStriped ? "solids" : "stripes";
          }

          const isPlayersBall =
            (playerGroup[currentTurn] === "stripes" && isStriped) ||
            (playerGroup[currentTurn] === "solids" && !isStriped);

          if (isPlayersBall) {
            addPocketedBall(currentTurn, num, color, isStriped);
            ballsPocketedThisTurn++;
          } else {
            const opponent = currentTurn === 1 ? 2 : 1;
            addPocketedBall(opponent, num, color, isStriped);
          }

          playSoundEffect(pocketAudio, 0.6);
        } else {
          whitePocketedThisTurn = true;
        }
      }
    }
  }

  function respawnWhiteBall() {
    const oldWhite = engine.balls.find((b) => b.id === "white");
    if (oldWhite) engine.balls = engine.balls.filter((b) => b.id !== "white");

    let safeX = 220 * scaleFactor * PX_TO_M;
    let safeZ = 225 * scaleFactor * PX_TO_M;
    let isSafe = false;
    let attempts = 0;

    while (!isSafe && attempts < 50) {
      isSafe = true;
      for (let ball of engine.balls) {
        if (ball.id === "white") continue;
        const dist = Math.hypot(
          ball.position.x - safeX,
          ball.position.z - safeZ,
        );
        if (dist < PHYS_BALL_RADIUS * 2.1) {
          safeX += PHYS_BALL_RADIUS * 2.5;
          isSafe = false;
          break;
        }
      }
      attempts++;
    }

    const newPos = new Vector3(safeX, 0, safeZ);
    const newWhite = new PhysicsBall("white", newPos, new Vector3(0, 0, 0));
    newWhite.radius = PHYS_BALL_RADIUS;
    newWhite.mass = 0.17;
    newWhite.resistance_coeff = 0.98;

    let mesh = ballsMap.get("white");
    if (!mesh) {
      mesh = createBall(
        "",
        false,
        "#ffffff",
        safeX / (scaleFactor * PX_TO_M),
        safeZ / (scaleFactor * PX_TO_M),
      );
      ballsMap.set("white", mesh);
    } else {
      mesh.position.set(safeX / PX_TO_M, safeZ / PX_TO_M, 0.12);
      mesh.scale.set(1, 1, 1);
      if (mesh.material) {
        mesh.material.opacity = 1;
        mesh.material.transparent = false;
        mesh.material.color.setHex(0xffffff);
        mesh.material.needsUpdate = true;
      }
    }
    newWhite.userData = { mesh, number: "", colorHex: "#ffffff" };
    engine.addBall(newWhite);
    whiteBallId = "white";
  }

  function checkTurnAfterShot() {
    if (gameOver) return;

    const isMoving = engine.balls.some(
      (b) => Math.hypot(b.velocity.x, b.velocity.z) > 0.1,
    );
    if (isMoving) return;

    if (shotInProgress) {
      shotInProgress = false;
      if (whitePocketedThisTurn) {
        respawnWhiteBall();
        const next = currentTurn === 1 ? 2 : 1;
        setPlayerTurn(next);
      } else if (ballsPocketedThisTurn === 0) {
        const next = currentTurn === 1 ? 2 : 1;
        setPlayerTurn(next);
      } else {
        setPlayerTurn(currentTurn);
      }
      ballsPocketedThisTurn = 0;
      whitePocketedThisTurn = false;
    }
  }

  let isStriking = false;
  let strikePhase = 0;
  let strikePullback = 0;
  let maxAchievedPullback = 0;
  let lockedAngle = 0;
  const maxPullback = 45 * scaleFactor;
  let strikePower = 15;

  window.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && whiteBallId && !gameOver) {
      const isMoving = engine.balls.some(
        (b) => Math.hypot(b.velocity.x, b.velocity.z) > 0.1,
      );
      if (isMoving) return;

      const whiteMesh = ballsMap.get(whiteBallId);
      if (!whiteMesh) return;

      if (!isStriking && strikePhase === 0) {
        const dx = mouseX - whiteMesh.position.x;
        const dy = mouseY - whiteMesh.position.y;
        lockedAngle = Math.atan2(dy, dx);
        isStriking = true;
        strikePhase = 1;
        strikePullback = 0;
        maxAchievedPullback = 0;
        shotInProgress = true;
      } else if (strikePhase === 1) {
        maxAchievedPullback = strikePullback;
        strikePhase = 2;
      }
    }
  });

  function handleStrikeAnimation() {
    if (!isStriking) return;

    if (strikePhase === 1) {
      strikePullback += 1.2 * scaleFactor;
      if (strikePullback >= maxPullback) {
        strikePullback = maxPullback;
        maxAchievedPullback = maxPullback;
        strikePhase = 2;
      }
    } else if (strikePhase === 2) {
      strikePullback -= 8 * scaleFactor;
      if (strikePullback <= 0) {
        strikePullback = 0;
        strikePhase = 0;
        isStriking = false;

        const whitePhys = engine.balls.find((b) => b.id === whiteBallId);
        if (whitePhys) {
          const powerRatio =
            maxPullback > 0 ? maxAchievedPullback / maxPullback : 1;
          const calculatedPower = strikePower * powerRatio;

          whitePhys.velocity.x = Math.cos(lockedAngle) * calculatedPower;
          whitePhys.velocity.z = Math.sin(lockedAngle) * calculatedPower;
        }
        playSoundEffect(cueAudio, 0.6);
      }
    }
  }

  let cueMesh, cueShadowMesh;
  const cueLength = 260 * scaleFactor,
    cueWidth = 8 * scaleFactor;
  const shadowGeom = new THREE.PlaneGeometry(cueLength, cueWidth);
  cueShadowMesh = new THREE.Mesh(
    shadowGeom,
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
    }),
  );
  shadowGeom.translate(-cueLength / 2 - 15 * scaleFactor, 0, 0);
  scene.add(cueShadowMesh);

  new THREE.TextureLoader().load(
    "./assets/cue.png",
    (tex) => {
      const cueGeom = new THREE.PlaneGeometry(cueLength, cueWidth);
      cueGeom.translate(-cueLength / 2 - 15 * scaleFactor, 0, 0);
      cueMesh = new THREE.Mesh(
        cueGeom,
        new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
      );
      scene.add(cueMesh);
    },
    null,
    () => {
      const cueGeom = new THREE.PlaneGeometry(cueLength, cueWidth);
      cueGeom.translate(-cueLength / 2 - 15 * scaleFactor, 0, 0);
      cueMesh = new THREE.Mesh(
        cueGeom,
        new THREE.MeshBasicMaterial({ color: 0xffaa44 }),
      );
      scene.add(cueMesh);
    },
  );

  const aimRing = new THREE.Mesh(
    new THREE.RingGeometry(ballRadiusPx - 0.5, ballRadiusPx + 1, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
    }),
  );
  aimRing.position.z = ballRadiusPx + 1.5;
  scene.add(aimRing);

  const aimingLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
    }),
  );
  scene.add(aimingLine);

  const targetPathLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
    }),
  );
  scene.add(targetPathLine);

  const cueDeflectionLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
    }),
  );
  scene.add(cueDeflectionLine);

  let mouseX = 0,
    mouseY = 0;
  window.addEventListener("mousemove", (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * width;
    mouseY = height - ((e.clientY - rect.top) / rect.height) * height;
  });

  function updateCueAndGuidelines() {
    const whiteMesh = ballsMap.get(whiteBallId);
    const isMoving = engine.balls.some(
      (b) => Math.hypot(b.velocity.x, b.velocity.z) > 0.1,
    );

    if (!whiteMesh || !cueMesh || (isMoving && !isStriking) || gameOver) {
      if (cueMesh) cueMesh.visible = false;
      if (cueShadowMesh) cueShadowMesh.visible = false;
      aimRing.visible = false;
      aimingLine.visible = false;
      targetPathLine.visible = false;
      cueDeflectionLine.visible = false;
      return;
    }

    let angle = lockedAngle;
    if (!isStriking) {
      const dx = mouseX - whiteMesh.position.x;
      const dy = mouseY - whiteMesh.position.y;
      angle = Math.atan2(dy, dx);
    }

    const pullX = -Math.cos(angle) * strikePullback;
    const pullY = -Math.sin(angle) * strikePullback;
    cueMesh.position.set(
      whiteMesh.position.x + pullX,
      whiteMesh.position.y + pullY,
      ballRadiusPx + 5,
    );
    cueMesh.rotation.z = angle;
    cueShadowMesh.position.set(
      whiteMesh.position.x + pullX + 6 * scaleFactor,
      whiteMesh.position.y + pullY - 6 * scaleFactor,
      0,
    );
    cueShadowMesh.rotation.z = angle;
    cueMesh.visible = true;
    cueShadowMesh.visible = true;

    const dirX = Math.cos(angle),
      dirY = Math.sin(angle);
    let closestT = Infinity;
    let hitBall = null;

    for (let ball of engine.balls) {
      if (ball.id === whiteBallId) continue;
      const bx = ball.position.x / PX_TO_M;
      const bz = ball.position.z / PX_TO_M;
      const vx = bx - whiteMesh.position.x;
      const vy = bz - whiteMesh.position.y;
      const t_proj = vx * dirX + vy * dirY;
      if (t_proj < 0) continue;
      const d2 = vx * vx + vy * vy - t_proj * t_proj;
      const R = ballRadiusPx * 2;
      if (d2 < R * R) {
        const t_col = t_proj - Math.sqrt(R * R - d2);
        if (t_col > 0 && t_col < closestT) {
          closestT = t_col;
          hitBall = ball;
        }
      }
    }

    const left = playMinXPx + ballRadiusPx + extraMarginPx;
    const right = playMaxXPx - ballRadiusPx - extraMarginPx;
    const top = playMinYPx + ballRadiusPx + extraMarginPx;
    const bottom = playMaxYPx - ballRadiusPx - extraMarginPx;

    if (dirX > 0) {
      const t = (right - whiteMesh.position.x) / dirX;
      if (t > 0 && t < closestT) {
        closestT = t;
        hitBall = null;
      }
    } else if (dirX < 0) {
      const t = (left - whiteMesh.position.x) / dirX;
      if (t > 0 && t < closestT) {
        closestT = t;
        hitBall = null;
      }
    }
    if (dirY > 0) {
      const t = (bottom - whiteMesh.position.y) / dirY;
      if (t > 0 && t < closestT) {
        closestT = t;
        hitBall = null;
      }
    } else if (dirY < 0) {
      const t = (top - whiteMesh.position.y) / dirY;
      if (t > 0 && t < closestT) {
        closestT = t;
        hitBall = null;
      }
    }

    const ghostX = whiteMesh.position.x + dirX * closestT;
    const ghostY = whiteMesh.position.y + dirY * closestT;

    aimingLine.geometry.setFromPoints([
      new THREE.Vector3(
        whiteMesh.position.x,
        whiteMesh.position.y,
        ballRadiusPx + 3,
      ),
      new THREE.Vector3(ghostX, ghostY, ballRadiusPx + 3),
    ]);
    aimingLine.visible = !isStriking;

    aimRing.position.set(ghostX, ghostY, ballRadiusPx + 2);
    aimRing.visible = !isStriking;
    if (!isStriking && hitBall) {
      const targetMesh = ballsMap.get(hitBall.id);
      if (targetMesh) {
        const nx = targetMesh.position.x - ghostX;
        const ny = targetMesh.position.y - ghostY;
        const len = Math.hypot(nx, ny);
        const nNormX = nx / len;
        const nNormY = ny / len;
        const targetLineLength = 55 * scaleFactor;
        const targetDestX = targetMesh.position.x + nNormX * targetLineLength;
        const targetDestY = targetMesh.position.y + nNormY * targetLineLength;
        targetPathLine.geometry.setFromPoints([
          new THREE.Vector3(
            targetMesh.position.x,
            targetMesh.position.y,
            ballRadiusPx + 3,
          ),
          new THREE.Vector3(targetDestX, targetDestY, ballRadiusPx + 3),
        ]);
        targetPathLine.visible = true;
        const dot = dirX * nNormX + dirY * nNormY;
        let defX = dirX - dot * nNormX;
        let defY = dirY - dot * nNormY;
        const defLen = Math.hypot(defX, defY);
        if (defLen > 0.001) {
          defX /= defLen;
          defY /= defLen;
        }
        const defLineLength = 35 * scaleFactor;
        const defDestX = ghostX + defX * defLineLength;
        const defDestY = ghostY + defY * defLineLength;
        cueDeflectionLine.geometry.setFromPoints([
          new THREE.Vector3(ghostX, ghostY, ballRadiusPx + 3),
          new THREE.Vector3(defDestX, defDestY, ballRadiusPx + 3),
        ]);
        cueDeflectionLine.visible = true;
      } else {
        targetPathLine.visible = false;
        cueDeflectionLine.visible = false;
      }
    } else {
      targetPathLine.visible = false;
      cueDeflectionLine.visible = false;
    }
  }

  const ballSoundTimers = new Map();
  let oldVelocities = new Map();

  function checkCollisionSounds() {
    const now = performance.now();
    const velocityThreshold = 1.2;
    const cooldownMs = 80;

    for (let ball of engine.balls) {
      const old = oldVelocities.get(ball.id);
      if (old) {
        const dv = Math.hypot(ball.velocity.x - old.x, ball.velocity.z - old.z);
        if (dv > velocityThreshold) {
          const lastTime = ballSoundTimers.get(ball.id) || 0;
          if (now - lastTime > cooldownMs) {
            const posX = ball.position.x / PX_TO_M;
            const posY = ball.position.z / PX_TO_M;
            const margin = ballRadiusPx * 1.2;
            const nearLeft = posX - playMinXPx < margin;
            const nearRight = playMaxXPx - posX < margin;
            const nearTop = posY - playMinYPx < margin;
            const nearBottom = playMaxYPx - posY < margin;
            if (nearLeft || nearRight || nearTop || nearBottom) {
              playSoundEffect(cushionAudio, 0.4);
            } else {
              playSoundEffect(ballHitAudio, 0.5);
            }
            ballSoundTimers.set(ball.id, now);
          }
        }
      }
      oldVelocities.set(ball.id, { x: ball.velocity.x, z: ball.velocity.z });
    }
  }

  function setFriction(val) {
    physTable.frictionCoefficient = val;
  }
  function setGravity(val) {
    physTable.gravity = val;
  }
  function setStrikePower(val) {
    strikePower = val;
    console.log("✅ تم تحديث strikePower إلى:", val);
  }
  function setResistance(val) {
    engine.balls.forEach((b) => (b.resistance_coeff = val));
  }
  function setBallMass(val) {
    engine.balls.forEach((b) => (b.mass = val));
  }
  function getWhiteVelocity() {
    const white = engine.balls.find((b) => b.id === "white");
    return white ? Math.hypot(white.velocity.x, white.velocity.z) : 0;
  }
  function getBallsCount() {
    return engine ? engine.balls.length : 16;
  }

  let lastTime = performance.now();
  function animate() {
    const now = performance.now();
    let dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;

    if (dt > 0) {
      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        engine.update(subDt);
        for (let ball of engine.balls) {
          if (Math.abs(ball.velocity.x) < 0.02) ball.velocity.x = 0;
          if (Math.abs(ball.velocity.z) < 0.02) ball.velocity.z = 0;
        }
      }
    }

    syncMeshes();
    updateFallingBalls(dt);
    handlePocketedBalls();
    checkCollisionSounds();
    handleStrikeAnimation();
    updateCueAndGuidelines();
    checkTurnAfterShot();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  return {
    setPlayerTurn,
    setFriction,
    setGravity,
    setStrikePower,
    setResistance,
    setBallMass,
    getWhiteVelocity,
    getBallsCount,
  };
}

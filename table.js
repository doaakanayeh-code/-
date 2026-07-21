import { renderBalls } from "./balls.js";

export function createTable() {
  const container = document.getElementById("game-container");

  const scaleFactor = 1;

  const table = document.createElement("div");
  table.id = "billiards-table";

  const baseWidth = 800;
  const baseHeight = 450;

  Object.assign(table.style, {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    transformOrigin: "center center",
    width: `${baseWidth * scaleFactor}px`,
    height: `${baseHeight * scaleFactor}px`,
    zIndex: "2",
  });

  const layers = [
    {
      src: "pockets.png",
      zIndex: 1,
      style: {
        top: "0px",
        left: "0px",
        width: `${800 * scaleFactor}px`,
        height: `${450 * scaleFactor}px`,
      },
    },
    {
      src: "cloth.png",
      zIndex: 2,
      style: {
        top: `${44 * scaleFactor}px`,
        left: `${54 * scaleFactor}px`,
        width: `${690 * scaleFactor}px`,
        height: `${362 * scaleFactor}px`,
      },
    },
    {
      src: "tableTop.png",
      zIndex: 3,
      style: {
        top: `${18 * scaleFactor}px`,
        left: `${11 * scaleFactor}px`,
        width: `${778 * scaleFactor}px`,
        height: `${417 * scaleFactor}px`,
      },
    },
  ];

  layers.forEach((layerData) => {
    const layer = document.createElement("div");
    Object.assign(layer.style, {
      position: "absolute",
      backgroundImage: `url('./assets/${layerData.src}')`,
      backgroundSize: "100% 100%",
      backgroundRepeat: "no-repeat",
      zIndex: layerData.zIndex,
      ...layerData.style,
    });
    table.appendChild(layer);
  });

  container.appendChild(table);

  const controls = renderBalls(table, scaleFactor);

  controls.executeStrike = (angle, power) => {
    if (controls.balls && controls.balls.length > 0) {
      const whiteBall = controls.balls[0];
      const forceX = Math.cos(angle) * power;
      const forceZ = Math.sin(angle) * power;

      whiteBall.applyForce({ x: forceX, y: 0, z: forceZ });
    }
  };

  return controls;
}

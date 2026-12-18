import * as T from "three";
// A single shared display window: backlit shelving, packs, price strips and entry.
export function displayWindow() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 320;
  const g = canvas.getContext("2d")!;
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  rect(0, 0, 768, 320, "#c1c4b5");
  for (let j = 0; j < 4; j++) {
    const x = j * 192;
    rect(x + 4, 12, 184, 282, "#465159");
    rect(x + 9, 17, 174, 15, "#fffbd5");
    if (j === 2) {
      rect(x + 12, 40, 168, 250, "#97a7a4");
      rect(x + 17, 52, 158, 145, "#efe5bb");
      rect(x + 25, 63, 142, 13, "#fffef1");
      rect(x + 25, 111, 142, 74, "#798482");
      rect(x + 27, 118, 138, 24, "#bb5232");
      rect(x + 20, 184, 152, 34, "#e9ddbb");
      rect(x + 84, 40, 7, 250, "#526060");
      rect(x + 99, 122, 6, 64, "#ffffff");
    } else
      for (let r = 0; r < 5; r++) {
        const y = 42 + r * 49;
        rect(x + 12, y, 168, 46, "#71736a");
        for (let i = 0; i < 9; i++) {
          const xx = x + 16 + i * 18,
            h = 21 + ((i * 17 + j * 7 + r * 11) % 16);
          rect(
            xx,
            y + 39 - h,
            15,
            h,
            ["#d94e31", "#f7cc69", "#688c72", "#fef2c4", "#48a3b4", "#e48e43"][
              (i * 7 + j + r * 2) % 6
            ],
          );
          rect(xx + 1, y + 43 - h, 13, 5, "#fff6ce");
          rect(xx + 2, y + 35 - h / 2, 10, 3, "#634646");
        }
        rect(x + 12, y + 39, 168, 8, "#fef5ce");
        for (let i = 0; i < 5; i++)
          rect(x + 18 + i * 32, y + 40, 17, 5, "#ed9c39");
      }
    rect(x, 0, 7, 320, "#273945");
    rect(x + 8, 40, 6, 239, "#fffde693");
  }
  rect(0, 296, 768, 24, "#253540");
  rect(0, 300, 768, 5, "#3f9995");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}

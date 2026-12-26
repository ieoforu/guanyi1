// A fixed field of dust with a nearer, independently moving layer of stars.
// Coordinates are in CSS pixels. The caller owns the target canvas and clock.
export function createDipperNight(w: number, h: number, dpr: number) {
  let seed = 0x40317abc;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const grain = Float32Array.from({ length: 128 * 128 }, random);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const l = i & 127,
      r = (i + 1) & 127;
    const bottom = (j & 127) * 128,
      top = ((j + 1) & 127) * 128;
    const u = smooth(x - i),
      v = smooth(y - j);
    const a = grain[bottom + l] * (1 - u) + grain[bottom + r] * u;
    const b = grain[top + l] * (1 - u) + grain[top + r] * u;
    return a + (b - a) * v;
  }

  // Pad the plate for a slow pan. Rasterise nebulosity separately from
  // pinprick stars to preserve subpixel detail without doing noise work at 2x.
  const side = Math.min(w, h);
  const pad = side * 0.035;
  const width = w + pad * 2,
    height = h + pad * 2;
  const density = Math.min(dpr, Math.sqrt(2400000 / (width * height)));
  const plate = document.createElement("canvas");
  plate.width = Math.max(1, Math.round(width * density));
  plate.height = Math.max(1, Math.round(height * density));
  const field = plate.getContext("2d", { alpha: false })!;
  const cloud = document.createElement("canvas");
  const resolution = Math.min(1, Math.sqrt(115000 / (width * height)));
  const columns = (cloud.width = Math.max(1, Math.round(width * resolution)));
  const rows = (cloud.height = Math.max(1, Math.round(height * resolution)));
  const gas = cloud.getContext("2d")!;
  const image = gas.createImageData(columns, rows);
  const data = image.data;
  const dx = w * 0.72,
    dy = h * 0.66;
  const unit = 1 / (side * Math.sqrt(dx * dx + dy * dy));
  const iSin = dy * unit,
    iCos = dx * unit;
  let index = 0;
  for (let row = 0; row < rows; row++) {
    const y = ((row + 0.5) * height) / rows - pad - h * 0.46;
    for (let col = 0; col < columns; col++) {
      const x = ((col + 0.5) * width) / columns - pad - w * 0.5;
      const l = x * iCos - y * iSin,
        b = x * iSin + y * iCos;
      const radial = (x * x + y * y) / (side * side);
      const border =
        1 - 0.69 * clamp(1.55 * ((x * x) / (w * w) + (y * y) / (h * h)));
      const aperture = (0.36 + 0.64 * smooth(clamp(radial * 3.6))) * border;
      const fold = noise(2.8 * l, 4 * b);
      const bend =
        b + 0.19 * (fold - 0.5) + 0.08 * (noise(6 * l - 2, 9 * b) - 0.5);
      // Turbulence at several scales defines translucent gas and dark lanes.
      const u = l * 5 + fold,
        v = bend * 8;
      const filaments =
        noise(3.1 * u, 2.7 * v) * 0.5 +
        noise(6.7 * v, -5.8 * u) * 0.27 +
        noise(13 * u, 15 * v) * 0.15 +
        noise(36 * v, -27 * u) * 0.08;
      const mist = 0.54 * noise(u, v) + 0.46 * filaments;
      const vein =
        bend +
        0.14 * (filaments - 0.5) +
        0.08 * (noise(4.4 * l + 4, b * 14) - 0.5);
      const abs = Math.abs(vein);
      const lane = 1 / (1 + vein * vein * 460);
      const dust =
        clamp(1.4 - 0.44 * filaments - abs * 25) * (1.1 - 0.6 * mist);
      const bank = clamp(1.2 - 4 * abs);
      const body = aperture * (bank * 0.38 + lane * 1.12) * (1 - dust * 0.92);
      const plume = body * mist * mist * (filaments + 0.6);
      const warm = plume * clamp(1.2 - 7 * abs) * noise(4 * l + 8, 18 * bend);
      const haze =
        aperture *
        (0.16 + mist * 0.85) *
        (1 - 0.63 * dust) *
        (1 - 0.41 * clamp(abs * 3));
      const blue = clamp(0.5 + l * 0.85);
      data[index++] =
        3 + haze * (20 - blue * 14) + plume * (83 - 30 * blue) + warm * 149;
      data[index++] =
        6 + haze * (21 + blue * 14) + plume * (83 + 24 * blue) + warm * 67;
      data[index++] = 14 + haze * (55 + blue * 7) + plume * 132 + warm * 38;
      data[index++] = 255;
    }
  }
  gas.putImageData(image, 0, 0);
  field.drawImage(cloud, 0, 0, plate.width, plate.height);
  field.scale(plate.width / width, plate.height / height);
  field.translate(pad, pad);
  const palette = ["#f1c794", "#c6d1ff", "#a7d7ff", "#f4f5ff"];
  const count = Math.min(21000, Math.floor(w * h * 0.016) + 1150);
  for (let i = 0; i < count; i++) {
    const u = random(),
      v = random();
    // The blue channel traces the gas, leaving gaps along the dust lane.
    const brightness =
      data[4 * (Math.floor(v * rows) * columns + Math.floor(u * columns)) + 2];
    const k = clamp((brightness - 25) / 40);
    if (random() > 0.22 + 0.78 * k) continue;
    const bright = random() ** 5;
    const size = 0.36 + 0.77 * bright;
    field.fillStyle = palette[Math.floor(random() * 4)];
    field.globalAlpha = (0.25 + bright * 0.5) * (0.7 + 0.3 * k);
    field.fillRect(u * width - pad, v * height - pad, size, size);
  }
  // Bake the halos into a small sprite strip so the animation never has
  // to construct gradients or disturb an active path on the target canvas.
  const strip = document.createElement("canvas");
  const cell = 24;
  strip.width = cell * palette.length;
  strip.height = cell;
  const glow = strip.getContext("2d")!;
  palette.forEach((color, i) => {
    const x = i * cell + cell / 2,
      y = cell / 2;
    const light = glow.createRadialGradient(x, y, 0, x, y, cell / 2);
    light.addColorStop(0, "#ffffff");
    light.addColorStop(0.17, color);
    light.addColorStop(0.32, color + "44");
    light.addColorStop(1, color + "00");
    glow.fillStyle = light;
    glow.fillRect(i * cell, 0, cell, cell);
  });
  const near = Array.from(
    { length: Math.min(230, Math.ceil((w * h) / 4800) + 42) },
    () => {
      const x = random() * w,
        y = random() * h;
      const radius = 0.45 + random() ** 3 * 0.64;
      return {
        x,
        y,
        radius,
        phase: random() * 6.28,
        rate: 0.42 + random() * 1.04,
        offset: cell * Math.floor(random() * palette.length),
      };
    },
  );
  return (ctx: CanvasRenderingContext2D, seconds: number) => {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    const position = seconds / 40 - 0.5;
    const drift = position * pad;
    ctx.drawImage(plate, -pad - drift, -pad + drift * 0.7, width, height);
    for (const star of near) {
      const travel = drift * (1.5 + star.radius);
      const x = star.x - travel,
        y = star.y + travel * 0.7;
      const extent = star.radius * 4;
      ctx.globalAlpha =
        0.44 + 0.19 * Math.sin(seconds * star.rate + star.phase);
      ctx.drawImage(
        strip,
        star.offset,
        0,
        cell,
        cell,
        x - extent,
        y - extent,
        extent * 2,
        extent * 2,
      );
    }
    ctx.restore();
  };
}

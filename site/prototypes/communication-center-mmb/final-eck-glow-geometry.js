const strokeInset = 0.8;
const quarterTurn = Math.PI / 2;
const cornerMidpoint = quarterTurn / 2;
const cornerInset = 1 - Math.cos(cornerMidpoint);

function cornerRadius(value, width, height) {
  const [horizontal, vertical = horizontal] = value.trim().split(/\s+/);
  const resolve = (radius, size) => radius.endsWith('%') ? parseFloat(radius) * size / 100 : parseFloat(radius);
  return { x: resolve(horizontal, width), y: resolve(vertical, height) };
}

function fitRadii(radii, width, height) {
  // CSS uses the smallest side-to-radii ratio to scale all four corners together.
  const [topLeft, topRight, bottomRight, bottomLeft] = radii;
  const ratio = (side, sum) => sum > side ? side / sum : 1;
  const scale = Math.min(
    ratio(width, topLeft.x + topRight.x),
    ratio(width, bottomLeft.x + bottomRight.x),
    ratio(height, topLeft.y + bottomLeft.y),
    ratio(height, topRight.y + bottomRight.y)
  );
  return radii.map(({ x, y }) => x && y ? { x: x * scale, y: y * scale } : { x: 0, y: 0 });
}

function bottomRightMidpoint(right, bottom, radius) {
  return {
    x: right - radius.x * cornerInset,
    y: bottom - radius.y * cornerInset
  };
}

function sampleCorner(centerX, centerY, radius, start, sweep, visit) {
  if (!radius.x || !radius.y) {
    visit(centerX, centerY);
    return;
  }
  const count = Math.max(Math.ceil(24 * sweep / quarterTurn), Math.ceil(sweep * Math.max(radius.x, radius.y) / 1.5));
  for (let i = 0; i <= count; i++) {
    const angle = start + sweep * i / count;
    visit(centerX + radius.x * Math.cos(angle), centerY + radius.y * Math.sin(angle));
  }
}

export function createGlowGeometry(width, height, style) {
  const outerRadii = fitRadii([
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius
  ].map(value => cornerRadius(value, width, height)), width, height);
  const clip = new Path2D();
  clip.roundRect(0, 0, width, height, outerRadii);

  function insetRadii(inset) {
    const radii = outerRadii.map(({ x, y }) => ({ x: Math.max(0, x - inset), y: Math.max(0, y - inset) }));
    return fitRadii(radii, width - 2 * inset, height - 2 * inset);
  }

  function haloClip(depth) {
    const inset = Math.max(0, depth);
    const path = new Path2D(clip);
    if (width > 2 * inset && height > 2 * inset) {
      path.roundRect(inset, inset, width - 2 * inset, height - 2 * inset, insetRadii(inset));
    }
    return path;
  }

  const inset = Math.min(strokeInset, width / 2, height / 2);
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  const [topLeft, topRight, bottomRight, bottomLeft] = insetRadii(inset);
  const lowerRight = bottomRightMidpoint(right, bottom, bottomRight);
  const samples = [{ ...lowerRight, distance: 0 }];

  function append(x, y) {
    const last = samples.at(-1);
    const distance = last.distance + Math.hypot(x - last.x, y - last.y);
    if (distance > last.distance) samples.push({ x, y, distance });
  }

  const cornerX = right - bottomRight.x;
  const cornerY = bottom - bottomRight.y;
  sampleCorner(cornerX, cornerY, bottomRight, cornerMidpoint, cornerMidpoint, append);
  sampleCorner(left + bottomLeft.x, bottom - bottomLeft.y, bottomLeft, quarterTurn, quarterTurn, append);
  const upperLeftX = left + topLeft.x;
  const upperLeftY = top + topLeft.y;
  sampleCorner(upperLeftX, upperLeftY, topLeft, 2 * quarterTurn, cornerMidpoint, append);
  const origin = {
    x: outerRadii[0].x * cornerInset,
    y: outerRadii[0].y * cornerInset,
    distance: samples.at(-1).distance
  };
  sampleCorner(upperLeftX, upperLeftY, topLeft, 2 * quarterTurn + cornerMidpoint, cornerMidpoint, append);
  sampleCorner(right - topRight.x, top + topRight.y, topRight, 3 * quarterTurn, quarterTurn, append);
  sampleCorner(cornerX, cornerY, bottomRight, 0, cornerMidpoint, append);
  append(lowerRight.x, lowerRight.y);
  const length = samples.at(-1).distance;

  function wrap(distance) {
    const remainder = distance % length;
    return remainder < 0 ? remainder + length : remainder;
  }

  function nextSample(distance) {
    let low = 1;
    let high = samples.length - 1;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (samples[mid].distance <= distance) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  function interpolate(distance) {
    if (!length) return { x: right, y: bottom };
    const next = nextSample(distance);
    const before = samples[next - 1];
    const after = samples[next];
    const fraction = (distance - before.distance) / (after.distance - before.distance);
    return { x: before.x + (after.x - before.x) * fraction, y: before.y + (after.y - before.y) * fraction };
  }

  function pointAt(distance) {
    return interpolate(wrap(distance));
  }

  function arc(start, distance) {
    const path = new Path2D();
    const from = wrap(start);
    const first = interpolate(from);
    path.moveTo(first.x, first.y);
    const travel = Math.min(length, Math.abs(distance));
    if (!travel) return path;

    const direction = Math.sign(distance);
    const to = from + travel * direction;
    const lastIndex = samples.length - 1;
    let index = nextSample(from) - (direction < 0 ? 1 : 0);
    let lap = 0;
    while ((samples[index].distance + lap - to) * direction < 0) {
      const point = samples[index];
      if ((point.distance + lap - from) * direction > 0) path.lineTo(point.x, point.y);
      index += direction;
      if (index > lastIndex) {
        index = 1;
        lap += length;
      } else if (index < 0) {
        index = lastIndex - 1;
        lap -= length;
      }
    }

    const last = interpolate(wrap(to));
    path.lineTo(last.x, last.y);
    if (travel === length) path.closePath();
    return path;
  }

  return { origin, length, outline: arc(0, length), clip, haloClip, arc, pointAt };
}

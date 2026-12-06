export function createLandscape(THREE) {
  const group = new THREE.Group();
  group.name = 'Thung lũng Ninh Bình';

  const color = hex => new THREE.Color(hex);
  const groundY = -1.16;
  let seed = 58391;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    group.add(object);
    return object;
  }

  function coloredMesh(positions, colors, indices, options = {}) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return mesh(geometry, new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: .92,
      ...options,
    }));
  }

  const valleyFloor = new THREE.PlaneGeometry(106, 62);
  valleyFloor.rotateX(-Math.PI / 2);
  mesh(valleyFloor, new THREE.MeshStandardMaterial({ color: '#576b39', roughness: .97 }), 0, groundY - .14, -33);

  const lip = [-42, -19, -9.3, -7.7, -4, 0, 5, 7.7, 12.3, 24, 42];
  const hillside = { positions: [], colors: [], indices: [] };
  const edgeColors = ['#827b51', '#667546', '#5c723f'];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < lip.length; column++) {
      const x = lip[column];
      const outsideRoad = Math.max(0, Math.abs(x) - 7.7);
      hillside.positions.push(x, [-.042, -.54, groundY - .045][row] - Math.min(outsideRoad * .04, .48), -[2.12, 3.02, 4.23][row]);
      const value = color(edgeColors[row]).multiplyScalar(.86 + .26 * random());
      hillside.colors.push(value.r, value.g, value.b);
      if (row > 0 && column > 0) {
        const previous = (row - 1) * lip.length + column - 1;
        const current = previous + lip.length;
        hillside.indices.push(previous, previous + 1, current, previous + 1, current + 1, current);
      }
    }
  }
  coloredMesh(hillside.positions, hillside.colors, hillside.indices);

  const riverCenter = depth => .6 + 5.4 * Math.sin((depth - 6) * .147) + 1.27 * Math.sin((depth - 2) * .33);
  const riverWidth = depth => 1.04 + 1.37 * Math.exp(-depth / 19) + .27 * Math.sin(depth * .25 + .5);
  const riverBank = (depth, side) => riverCenter(depth) + side * riverWidth(depth);

  function addRiver() {
    const positions = [], colors = [], indices = [];
    const breadth = [-1.09, -1.0, -.91, -.48, 0, .42, .88, 1.0, 1.09];
    const palette = ['#526e37', '#8b9e58', '#5ab19a', '#32978b', '#4ba798', '#3c968c', '#78bda1', '#829a53', '#546e37'];
    const depthSteps = 73;
    for (let row = 0; row <= depthSteps; row++) {
      const depth = 4.05 + row * .755;
      for (let column = 0; column < breadth.length; column++) {
        positions.push(riverCenter(depth) + riverWidth(depth) * breadth[column], groundY - .042, -depth);
        const tint = color(palette[column]).multiplyScalar(.93 + Math.sin(row * .48 + column * .7) * .06);
        colors.push(tint.r, tint.g, tint.b);
        if (row > 0 && column > 0) {
          const near = (row - 1) * breadth.length + column - 1;
          const far = near + breadth.length;
          indices.push(near, near + 1, far, near + 1, far + 1, far);
        }
      }
    }
    coloredMesh(positions, colors, indices, { roughness: .52, metalness: .1 });

    const ripples = [];
    for (let line = 0; line < 119; line++) {
      const depth = 4.6 + random() * 42;
      const x = riverCenter(depth) + (random() - .5) * riverWidth(depth) * 1.65;
      const length = .07 + random() * .45;
      ripples.push(x - length / 2, groundY - .027, -depth, x + length / 2, groundY - .027, -depth - .045);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(ripples, 3));
    group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#ceebbc', transparent: true, opacity: .30 })));
  }

  function addRiceFields() {
    const positions = [], colors = [], indices = [], cropLines = [], lineColors = [];
    const boundaries = [4.24, 6.35, 8.62, 11.24, 14.02, 17.35, 21.15, 25.33, 30.8, 37.9, 45.3, 53];
    const palette = ['#9aa34b', '#c9ae48', '#d9bd53', '#9d963a', '#b4a643', '#688847', '#789142', '#bd9b41', '#d8ad49', '#89994b'];
    for (let row = 0; row < boundaries.length - 1; row++) {
      const near = boundaries[row] + .05;
      const far = boundaries[row + 1] - .08;
      for (const side of [-1, 1]) {
        let offset = .22;
        for (let column = 0; column < 9; column++) {
          const width = 2.45 + random() * 3.25;
          const skew = (random() - .5) * .89;
          const nearBank = riverBank(near, side);
          const farBank = riverBank(far, side);
          const nearInner = nearBank + side * offset;
          const farInner = farBank + side * (offset + skew);
          const end = width - .11;
          const start = positions.length / 3;
          const level = groundY + row % 3 * .012 + random() * .015;
          const corner = [nearInner, nearInner + side * end, farInner, farInner + side * end];
          for (let index = 0; index < 4; index++) {
            positions.push(corner[index], level, index < 2 ? -near : -far);
          }
          const fieldColor = color(palette[Math.floor(random() * palette.length)]);
          for (const brightness of [.99, 1.075, .95, .99]) {
            const tint = fieldColor.clone().multiplyScalar(brightness);
            colors.push(tint.r, tint.g, tint.b);
          }
          if (side > 0) indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
          else indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
          if (row < 7) {
            for (let depth = near + .14 + random() * .13; depth < far - .13; depth += .19 + row * .018) {
              const fraction = (depth - near) / (far - near);
              const x = nearInner + (farInner - nearInner) * fraction;
              const tint = fieldColor.clone().multiplyScalar(.60 + random() * .15);
              cropLines.push(x + side * .08, level + .012, -depth, x + side * (end - .08), level + .012, -depth - .032);
              lineColors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
            }
          }
          offset += width;
        }
      }
    }
    coloredMesh(positions, colors, indices);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(cropLines, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .43 })));
  }

  addRiceFields();
  addRiver();

  const limestone = [
    [-23, 10.6, 7.1, 6.2, 9.8], [-17.2, 12.8, 6.5, 5.6, 10.6], [-12.4, 9.8, 4.6, 3.2, 8.5],
    [-10.1, 12.8, 3.9, 3.3, 8.8], [-7.3, 16.8, 2.8, 3.1, 6.2], [-5.9, 20.5, 2.8, 3.2, 5.1],
    [13.4, 10, 4.4, 3, 8.5], [17.1, 13.4, 6.2, 5, 9.1], [22.6, 11.5, 6.8, 5.4, 11.5],
    [11.5, 16.4, 2.8, 3, 5.9], [14.5, 21.5, 4.3, 3.7, 7.5], [18.2, 20.8, 5, 4.4, 8.3],
    [-24, 24, 7.4, 5.3, 12], [-16, 24.7, 5.5, 4.2, 9.5], [-12, 27.1, 5.2, 4.5, 10.3],
    [-8.1, 28.9, 3.8, 4.1, 7.4], [-4.1, 31.1, 3.4, 3.4, 5.7], [3.4, 28, 2.7, 2.9, 6],
    [5.7, 29.6, 3.2, 3.5, 8.5], [10, 27.1, 4.8, 5.1, 9.6], [16.8, 30.7, 6.6, 4.7, 10.8],
    [-31, 32, 9, 6.9, 12.1], [-23.8, 34.6, 7.4, 5.4, 12.2], [-28.2, 44.1, 6.5, 4.5, 12.2],
    [-18, 39.4, 7.9, 5.5, 12.5], [-11.6, 42.6, 7.6, 6.8, 11.9], [-5.9, 40.5, 5.5, 4.5, 9.8],
    [0, 44.7, 6.5, 6.6, 12.7], [6.3, 38.4, 5.7, 4.9, 10.2], [12.7, 42, 6.6, 4.8, 12.8],
    [21, 39, 7.1, 5.8, 12], [28.5, 33.3, 9, 7.6, 13.3], [32, 44, 10.3, 7.7, 15.4],
  ];

  function addKarsts() {
    const positions = [], colors = [], indices = [];
    const rock = color('#a99b75');
    const foliage = color('#2f573c');
    const ridge = color('#71915a');
    const distant = color('#718c86');
    const heights = [0, .10, .23, .40, .59, .73, .84, .93, .989, 1.011];
    const bulges = [1, .91, .78, .69, .66, .59, .50, .31, .12, 0];
    const count = 28;
    for (const [cx, depth, rx, rz, height] of limestone) {
      const visibleHeight = height * THREE.MathUtils.lerp(.56, .29, THREE.MathUtils.smoothstep(depth, 14, 36));
      const offset = positions.length / 3;
      const turn = random() * Math.PI * 2;
      const slant = (random() - .5) * rx * .8;
      const grooves = Array.from({ length: count }, () => random());
      for (let ring = 0; ring < heights.length; ring++) {
        const progress = heights[ring];
        for (let angle = 0; angle < count; angle++) {
          const theta = angle / count * Math.PI * 2 + turn;
          const lobe = 1 + .12 * Math.sin(theta * 3 + turn) + .12 * Math.cos(theta * 5 - turn) + (grooves[angle] - .5) * .27;
          const radius = bulges[ring] * lobe * (.94 + random() * .13);
          const y = groundY - .15 + visibleHeight * (progress + (random() - .5) * (ring === 0 ? 0 : .059));
          positions.push(cx + Math.cos(theta) * radius * rx + slant * progress, y, -depth + Math.sin(theta) * radius * rz + .37 * progress);
          const cliff = Math.max(0, Math.sin(theta * 2 + turn)) * .51 + grooves[angle] * .31;
          const exposure = cliff * Math.sin(progress * Math.PI) * (ring % 4 === 2 ? .69 : 1.12);
          const green = foliage.clone().lerp(ridge, .28 + random() * .55);
          green.lerp(rock, Math.min(.81, exposure + .18 * random()));
          green.lerp(distant, Math.min(.65, Math.max(0, depth - 16) * .022));
          colors.push(green.r, green.g, green.b);
          if (ring > 0) {
            const current = offset + ring * count + angle;
            const next = offset + ring * count + (angle + 1) % count;
            indices.push(current - count, current, next - count, next - count, current, next);
          }
        }
      }
    }
    coloredMesh(positions, colors, indices, { flatShading: true });
  }
  addKarsts();

  function addTrees() {
    const trees = [];
    for (let index = 0; index < 128; index++) {
      const depth = 4.85 + random() * 29;
      const side = index % 2 ? -1 : 1;
      const x = riverBank(depth, side) + side * (.20 + 1.1 * random());
      const size = .14 + random() * .24;
      trees.push([x, -depth, size, random()]);
    }
    for (let index = 0; index < 85; index++) {
      const depth = 6 + random() * 24;
      const side = index % 2 ? -1 : 1;
      const x = side * (8.4 + random() * 13);
      const size = .18 + random() * .49;
      trees.push([x, -depth, size, random()]);
    }
    const crowns = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }),
      trees.length * 2,
    );
    const temp = new THREE.Object3D();
    const dark = color('#3c6842');
    const light = color('#7a914f');
    trees.forEach(([x, z, size, shape], index) => {
      temp.rotation.set(.11, shape * Math.PI * 2, -.13);
      temp.position.set(x, groundY + size * .73, z);
      temp.scale.set(size * .95, size * 1.3, size);
      temp.updateMatrix();
      crowns.setMatrixAt(index * 2, temp.matrix);
      crowns.setColorAt(index * 2, dark.clone().lerp(light, shape));
      temp.position.set(x + size * .52, groundY + size * .69, z + size * .1);
      temp.scale.setScalar(size * .61);
      temp.updateMatrix();
      crowns.setMatrixAt(index * 2 + 1, temp.matrix);
      crowns.setColorAt(index * 2 + 1, dark.clone().lerp(light, shape * .4));
    });
    group.add(crowns);
  }
  addTrees();

  function addPagoda() {
    const building = new THREE.Group();
    building.position.set(1.25, groundY + .045, -13.1);
    building.rotation.y = -.19;
    const plaster = new THREE.MeshStandardMaterial({ color: '#c4a575', roughness: .88 });
    const tile = new THREE.MeshStandardMaterial({ color: '#843f2c', roughness: .82, flatShading: true, side: THREE.DoubleSide });
    const beam = new THREE.MeshStandardMaterial({ color: '#53412f', roughness: .94 });
    const metal = new THREE.MeshStandardMaterial({ color: '#cc9f4d', roughness: .56 });
    const part = (geometry, material, x, y, z) => {
      const object = new THREE.Mesh(geometry, material);
      object.position.set(x, y, z);
      building.add(object);
    };
    part(new THREE.BoxGeometry(1.85, .11, 1.36), beam, 0, .05, 0);
    part(new THREE.BoxGeometry(1.47, .10, 1.06), plaster, 0, .14, 0);
    for (let story = 0; story < 3; story++) {
      const scale = 1 - story * .22;
      const y = .18 + story * .48;
      part(new THREE.BoxGeometry(1.06 * scale, .38, .73 * scale), plaster, 0, y + .18, 0);
      part(new THREE.BoxGeometry(.21 * scale, .26, .02), beam, 0, y + .135, .375 * scale);
      for (const side of [-1, 1]) {
        part(new THREE.BoxGeometry(.06, .33, .04), beam, .48 * scale * side, y + .167, .365 * scale);
      }
      const roof = new THREE.BufferGeometry();
      const vertices = [0, y + .67, 0];
      const indices = [];
      const segments = 16;
      for (let ring = 0; ring < 3; ring++) {
        const size = [.46, .88, 1][ring] * scale;
        for (let corner = 0; corner < segments; corner++) {
          const compass = (corner / segments + .125) * Math.PI * 2;
          const square = 1 / Math.max(Math.abs(Math.sin(compass)), Math.abs(Math.cos(compass)));
          const eave = ring === 2 && corner % 4 === 0 ? .07 : 0;
          vertices.push(Math.cos(compass) * square * .79 * size, y + [.54, .39, .365][ring] + eave, Math.sin(compass) * square * .57 * size);
          const current = 1 + ring * segments + corner;
          const next = 1 + ring * segments + (corner + 1) % segments;
          if (ring === 0) indices.push(0, next, current);
          else indices.push(current - segments, next - segments, current, next - segments, next, current);
        }
      }
      roof.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      roof.setIndex(indices);
      roof.computeVertexNormals();
      part(roof, tile, 0, 0, 0);
    }
    part(new THREE.ConeGeometry(.092, .29, 8), metal, 0, 1.876, 0);
    part(new THREE.SphereGeometry(.061, 8, 6), metal, 0, 1.768, 0);
    group.add(building);
  }
  addPagoda();

  return group;
}

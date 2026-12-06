function makeParts(THREE) {
  const material = (color, roughness = .58, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const capsule = new THREE.CapsuleGeometry(.5, 1, 6, 14);

  function mount(parent, geometry, finish, x, y, z) {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function oval(parent, finish, x, y, z, rx, ry, rz) {
    const part = mount(parent, sphere, finish, x, y, z);
    part.scale.set(rx, ry, rz);
    return part;
  }

  function profile(parent, finish, points, thickness, x, y, z, bevel = .014, bevelDepth = bevel) {
    const outline = new THREE.Shape();
    points.forEach(([px, py], index) => index === 0 ? outline.moveTo(px, py) : outline.lineTo(px, py));
    outline.closePath();
    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: thickness, bevelEnabled: bevel > 0, bevelSegments: 3, steps: 1,
      bevelSize: bevel, bevelThickness: bevelDepth,
    });
    geometry.translate(0, 0, -thickness / 2);
    return mount(parent, geometry, finish, x, y, z);
  }

  function box(parent, finish, x, y, z, width, height, depth, bevel = .014) {
    const inset = Math.min(bevel, width / 3, height / 3);
    const bevelDepth = Math.min(inset, depth / 3);
    const w = width / 2 - inset;
    const h = height / 2 - inset;
    const part = profile(parent, finish, [[-w, -h], [w, -h], [w, h], [-w, h]], depth - bevelDepth * 2, x, y, z, inset, bevelDepth);
    part.castShadow = Math.max(width, height) > .09;
    return part;
  }

  function torus(parent, finish, x, y, z, radius, tube) {
    return mount(parent, new THREE.TorusGeometry(radius, tube, 9, 28), finish, x, y, z);
  }

  function cable(parent, finish, points, radius, smooth = true) {
    const vertices = points.map(point => new THREE.Vector3(...point));
    const curve = smooth ? new THREE.CatmullRomCurve3(vertices) : new THREE.CurvePath();
    if (!smooth) {
      for (let index = 1; index < vertices.length; index += 1) {
        curve.add(new THREE.LineCurve3(vertices[index - 1], vertices[index]));
      }
    }
    const geometry = new THREE.TubeGeometry(curve, Math.max(12, vertices.length * 6), radius, 6, false);
    const part = mount(parent, geometry, finish, 0, 0, 0);
    part.castShadow = radius >= .01;
    return part;
  }

  function cylinder(parent, finish, x, y, z, top, bottom, height) {
    return mount(parent, new THREE.CylinderGeometry(top, bottom, height, 20), finish, x, y, z);
  }

  function bone(parent, finish) {
    return mount(parent, capsule, finish, 0, 0, 0);
  }

  return { material, mount, oval, profile, box, torus, cable, cylinder, bone };
}

export function createRider(THREE) {
  const group = new THREE.Group();
  group.name = 'Đình Khánh';
  const body = new THREE.Group();
  const parts = makeParts(THREE);
  const { material, mount, oval, profile, torus, cable, bone } = parts;
  const gold = material('#dfa146');
  const warmGold = material('#f3bb59');
  const ochre = material('#aa6330');
  const seam = material('#814c2a');
  const pants = material('#27484a');
  const shadowPants = material('#254043');
  const pantSeam = material('#4e6c63');
  const skin = material('#b57450');
  const warmSkin = material('#c88c62');
  const earShadow = material('#a0583c');
  const hair = material('#262d29');
  const faceLine = material('#503526');
  const boneWhite = material('#f3e9c9', .37);
  const shoeWhite = material('#e7debc', .55);
  const sole = material('#8f8a6d');
  const helmetGreen = material('#507967', .47);
  const black = material('#1a312d');
  const eyeLight = material('#fff3d7');

  group.add(body);
  oval(body, pants, 0, .01, 0, .147, .124, .207);
  const coatProfile = [
    [0, .014], [.152, .014], [.179, .053], [.179, .109], [.17, .19],
    [.184, .283], [.212, .361], [.203, .414], [.168, .455], [.102, .478], [0, .484],
  ].map(([radius, y]) => new THREE.Vector2(radius, y));
  const jacket = mount(body, new THREE.LatheGeometry(coatProfile, 32), gold, 0, 0, 0);
  jacket.scale.x = .82;
  oval(body, ochre, 0, .035, 0, .145, .032, .180);
  const collar = torus(body, black, .032, .465, 0, .091, .028);
  collar.rotation.x = Math.PI / 2;
  oval(body, skin, .032, .509, 0, .086, .103, .090);
  cable(body, seam, [[.126, .064, 0], [.146, .209, 0], [.172, .370, 0], [.115, .462, 0]], .009);
  oval(body, boneWhite, .171, .368, .001, .014, .022, .009);

  for (const side of [-1, 1]) {
    cable(body, seam, [[-.08, .16, side * .166], [.013, .165, side * .178], [.101, .217, side * .139]], .0085);
    cable(body, warmGold, [[-.079, .153, side * .165], [.012, .158, side * .178], [.099, .211, side * .14]], .0065);
    oval(body, ochre, -.139, .234, side * .085, .024, .127, .043);
  }

  const head = new THREE.Group();
  body.add(head);
  head.position.set(.038, .66, 0);
  oval(head, warmSkin, .023, -.004, 0, .197, .216, .174);
  oval(head, skin, .056, -.095, 0, .147, .106, .155);
  oval(head, warmSkin, .181, -.018, 0, .054, .047, .057);
  oval(head, hair, -.052, .095, 0, .177, .145, .178);
  oval(head, hair, .093, .108, 0, .118, .067, .162);

  for (const side of [-1, 1]) {
    oval(head, skin, -.025, -.021, side * .164, .057, .068, .041);
    oval(head, earShadow, -.02, -.021, side * .193, .024, .033, .016);
    const eye = oval(head, eyeLight, .141, .018, side * .129, .030, .014, .017);
    eye.rotation.y = side * -.38;
    oval(head, hair, .156, .018, side * .143, .014, .012, .008);
    cable(head, faceLine, [[.113, .046, side * .139], [.140, .052, side * .132], [.163, .047, side * .118]], .007);
    cable(head, faceLine, [[.173, -.079, side * .069], [.172, -.090, side * .103], [.152, -.084, side * .128]], .0055);
    oval(head, warmSkin, .111, -.046, side * .137, .030, .028, .024);
  }

  const helmet = mount(head, new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * .534), boneWhite, -.036, .094, 0);
  helmet.scale.set(.239, .213, .218);
  const brim = oval(head, helmetGreen, .023, .078, 0, .225, .026, .216);
  brim.rotation.z = -.045;
  const visor = oval(head, black, .151, .084, 0, .128, .0185, .175);
  visor.rotation.z = -.09;
  oval(head, helmetGreen, -.086, .018, 0, .155, .109, .189);

  for (const side of [-1, 1]) {
    oval(head, helmetGreen, -.052, -.013, side * .164, .083, .088, .052);
    oval(head, boneWhite, -.058, -.013, side * .206, .037, .039, .013);
    oval(head, black, -.058, -.013, side * .217, .015, .015, .009);
    cable(head, black, [[-.053, -.043, side * .198], [-.024, -.128, side * .154], [.133, -.143, side * .063], [.165, -.119, side * .005]], .009);
  }

  function makeArm(side) {
    const shoulder = oval(group, warmGold, 0, 0, 0, .104, .112, .108);
    const upper = bone(group, gold);
    const fore = bone(group, gold);
    const elbow = oval(group, ochre, 0, 0, 0, .076, .073, .073);
    const cuff = oval(group, ochre, 0, 0, 0, .067, .064, .062);
    const hand = new THREE.Group();
    group.add(hand);
    oval(hand, skin, .006, 0, 0, .059, .049, .047);
    oval(hand, warmSkin, .029, .025, .026 * side, .035, .020, .019);
    return { side, shoulder, upper, fore, elbow, cuff, hand };
  }

  function makeLeg(side) {
    const thigh = bone(group, side > 0 ? pants : shadowPants);
    const calf = bone(group, side > 0 ? pants : shadowPants);
    const knee = oval(group, pants, 0, 0, 0, .094, .077, .085);
    const hem = oval(group, pantSeam, 0, 0, 0, .059, .043, .057);
    const shoe = new THREE.Group();
    group.add(shoe);
    const silhouette = [[-.080, -.047], [.145, -.047], [.163, -.029], [.160, -.004], [.121, .021], [.039, .031], [.007, .094], [-.057, .095], [-.084, .059]];
    profile(shoe, shoeWhite, silhouette, .109, 0, 0, 0);
    profile(shoe, sole, [[-.088, -.055], [.147, -.055], [.166, -.037], [.151, -.018], [-.086, -.020]], .122, 0, 0, 0, .012);
    cable(shoe, boneWhite, [[.012, .058, .058], [.048, .040, .064], [.092, .026, .063]], .006);
    return { side, thigh, calf, knee, hem, shoe };
  }

  const arms = [-1, 1].map(makeArm);
  const legs = [-1, 1].map(makeLeg);
  const vector = (x, y, z) => new THREE.Vector3(x, y, z);
  const up = vector(0, 1, 0);
  const aim = vector(0, 0, 0);
  const ease = (start, end, value) => THREE.MathUtils.smoothstep(value, start, end);

  function pointBone(part, start, end, width, depth) {
    part.position.copy(start).lerp(end, .5);
    aim.copy(end).sub(start);
    part.scale.set(width, aim.length() / 2 + .034, depth);
    part.quaternion.setFromUnitVectors(up, aim.normalize());
  }

  function local(x, y, z) {
    return vector(x, y, z).applyQuaternion(body.quaternion).add(body.position);
  }

  function update(phase, seconds = 0) {
    const progress = ease(0, .96, phase);
    const motor = ease(.88, 1, phase);
    const lift = Math.sin(progress * Math.PI);
    const roll = motor * Math.sin(seconds * 14) * .009;
    const twist = motor * (.10 + Math.sin(seconds * 5.1) * .10);
    body.position.set(THREE.MathUtils.lerp(-2.29, -.41, progress), THREE.MathUtils.lerp(.911, 1.215, progress) + .19 * lift + roll, .44 * (1 - progress));
    body.rotation.set(.08 * lift, -.13 * lift, -.51 * progress + twist * -.14);
    head.rotation.set(0, -.18 * (1 - progress), .17 * progress);

    for (const { side, shoulder, upper, fore, elbow, cuff, hand } of arms) {
      const grip = ease(.27, .92, phase);
      const from = local(.022, .380, side * .186);
      const bend = local(side > 0 ? -.065 : -.02, .205, side * .225)
        .lerp(vector(.285, 1.4 + twist * .094 + roll, side * .325), grip);
      const end = local(side > 0 ? .036 : .02, .035, side * .236)
        .lerp(vector(.665, 1.557 + twist * .046, side * .321), grip);
      shoulder.position.copy(from);
      elbow.position.copy(bend);
      pointBone(upper, from, bend, .173, .174);
      pointBone(fore, bend, end, .145, .147);
      cuff.position.copy(end).lerp(bend, .14);
      hand.position.copy(end);
      hand.rotation.z = -1.15 * (1 - grip) - twist * 2.4 * grip;
    }

    for (const { side, thigh, calf, knee, hem, shoe } of legs) {
      const foot = side > 0 ? ease(.15, .92, phase) : ease(.08, .88, phase);
      const footArc = Math.sin(foot * Math.PI);
      const from = vector(0, -.035, side * .118).add(body.position);
      const bend = vector(side > 0 ? -2.22 : -2.34, .516, side > 0 ? .587 : .289)
        .lerp(vector(.085, .826 + roll, side * .316), foot);
      bend.y += footArc * (side > 0 ? .17 : .45);
      bend.z += footArc * (side > 0 ? .015 : -.14);
      const end = vector(side > 0 ? -2.24 : -2.36, .066, side > 0 ? .590 : .287)
        .lerp(vector(side > 0 ? .308 : .225, .536, side * .276), foot);
      end.y += footArc * (side > 0 ? .20 : .65);
      end.z += footArc * (side > 0 ? .09 : -.18);
      pointBone(thigh, from, bend, .198, .203);
      pointBone(calf, bend, end, .151, .161);
      knee.position.copy(bend);
      hem.position.copy(end).lerp(bend, .13);
      shoe.position.copy(end);
      shoe.rotation.set(0, side * -.09, footArc * -.3);
    }
  }

  update(0, 0);
  return { group, update };
}

export function createElectronics(THREE) {
  const group = new THREE.Group();
  group.name = 'Bảng mạch và dụng cụ điện';
  const { material, oval, box, torus, cable, cylinder } = makeParts(THREE);
  const caseGreen = material('#526b59');
  const lid = material('#8a9f78');
  const dark = material('#243732');
  const rubber = material('#283631', .81);
  const pcb = material('#267465', .63);
  const silk = material('#a7c7a0', .58);
  const metal = material('#c2c1a4', .31, .40);
  const copper = material('#cbad60', .40, .28);
  const paleCopper = material('#ead18b', .39, .21);
  const tag = material('#dce0ae');
  const meterGold = material('#e7ac4f', .62);
  const amber = material('#eea763');
  const red = material('#993c32', .65);
  const support = material('#778c72', .5, .24);
  const ironGreen = material('#497d6d', .59);
  const silver = material('#aab8ae', .31, .52);
  const litSegment = material('#2c4934');
  const dimSegment = material('#9ea877');
  const screen = material('#bac879', .33);
  const led = material('#86ed91', .36);
  const standby = material('#f0a055', .45);
  led.emissive.set('#70ff88');
  standby.emissive.set('#e78740');

  const crate = new THREE.Group();
  crate.position.set(-3.33, 0, .49);
  crate.rotation.y = -.12;
  group.add(crate);
  box(crate, dark, 0, .107, 0, .96, .214, .64, .044);
  box(crate, caseGreen, 0, .126, 0, .94, .158, .62, .039);
  box(crate, lid, 0, .214, 0, .97, .068, .635, .023);
  box(crate, dark, 0, .131, .325, .246, .065, .027, .010);
  box(crate, metal, 0, .134, .341, .176, .015, .019, .005);
  for (const side of [-1, 1]) {
    box(crate, dark, side * .351, .183, .318, .123, .12, .036, .014);
    box(crate, metal, side * .351, .182, .342, .071, .085, .028, .009);
  }

  const board = new THREE.Group();
  board.position.set(.005, .511, -.042);
  board.rotation.set(-.2, -.18, .09);
  crate.add(board);
  box(board, dark, 0, 0, 0, .883, .474, .061, .026);
  box(board, pcb, 0, 0, .033, .853, .444, .027, .010);
  const silkZ = .049;
  cable(board, silk, [[-.389, -.177, silkZ], [.379, -.177, silkZ], [.379, .176, silkZ], [-.389, .176, silkZ], [-.389, -.177, silkZ]], .004, false);
  for (const x of [-.333, .333]) {
    for (const y of [-.160, .160]) {
      torus(board, paleCopper, x, y, .052, .023, .004);
      oval(board, dark, x, y, .055, .015, .015, .006);
    }
  }

  box(board, rubber, .015, 0, .076, .215, .181, .041, .012);
  box(board, dark, .015, 0, .102, .171, .137, .008, .002);
  oval(board, tag, -.045, .051, .111, .012, .012, .004);
  box(board, metal, -.295, .115, .063, .110, .053, .023, .005);
  box(board, tag, .260, -.127, .066, .077, .040, .026, .005);

  for (const side of [-1, 1]) {
    for (let index = 0; index < 5; index += 1) {
      const y = -.063 + index * .032;
      const traceY = y * 1.57 - side * .029;
      const startX = .015 + .119 * side;
      const endX = side * (.275 + .01 * index);
      const bendX = side * (.17 + .011 * index);
      box(board, metal, startX, y, .062, .052, .012, .020, .003);
      cable(board, paleCopper, [[startX, y, .054], [bendX, y, .054], [bendX + .041 * side, traceY, .054], [endX, traceY, .054]], .0045, false);
      oval(board, copper, endX, traceY, .055, .015, .011, .005);
    }
  }
  for (const x of [.176, .207, .238, .269]) box(board, paleCopper, x, .198, .053, .021, .019, .01, .002);
  oval(board, standby, -.25, -.131, .063, .019, .016, .013);
  oval(board, led, .315, .106, .063, .019, .017, .014);

  const meter = new THREE.Group();
  meter.position.set(3.13, .449, .53);
  meter.rotation.set(-.17, -.16, -.13);
  group.add(meter);
  box(meter, rubber, 0, 0, 0, .47, .80, .214, .049);
  box(meter, meterGold, 0, 0, .061, .444, .780, .119, .040);
  box(meter, dark, 0, .005, .123, .361, .690, .025, .035);
  box(meter, rubber, 0, .189, .145, .314, .194, .022, .016);
  box(meter, screen, 0, .194, .162, .271, .150, .011, .012);
  torus(meter, metal, 0, -.074, .151, .097, .008);
  const dial = cylinder(meter, rubber, 0, -.074, .159, .087, .085, .037);
  dial.rotation.x = Math.PI / 2;
  const dialTab = box(meter, metal, 0, -.073, .186, .033, .118, .029, .008);
  dialTab.rotation.z = -.20;

  const digitPatterns = ['ABCDEF', 'BC', 'ABGED', 'ABGCD', 'FGBC', 'AFGCD', 'AFGECD', 'ABC', 'ABCDEFG', 'AFGBCD'];
  const digitGeometry = {
    A: [0, .037, .036, .008], B: [.020, .019, .008, .029], C: [.020, -.018, .008, .029],
    D: [0, -.036, .036, .008], E: [-.020, -.018, .008, .029], F: [-.020, .019, .008, .029], G: [0, 0, .036, .008],
  };
  const digits = [-.081, -.015, .083].map(x => Object.entries(digitGeometry).map(([key, [offsetX, offsetY, width, height]]) => ({
    key, part: box(meter, dimSegment, x + offsetX, .195 + offsetY, .171, width, height, .004, .001),
  })));
  oval(meter, litSegment, .039, .161, .173, .004, .004, .003);
  for (const side of [-1, 1]) {
    torus(meter, side > 0 ? red : metal, side * .091, -.260, .149, .023, .007);
    oval(meter, rubber, side * .091, -.260, .159, .017, .016, .009);
  }
  oval(meter, amber, -.119, .064, .155, .022, .012, .010);

  cable(group, red, [[3.253, .184, .669], [3.250, .014, .838], [3.451, .012, 1.030], [3.682, .018, .946], [3.784, .042, .820]], .013);
  cable(group, rubber, [[3.063, .195, .679], [2.992, .031, .914], [3.244, .014, 1.145], [3.527, .017, 1.097], [3.685, .034, 1.024]], .014);
  const redProbe = box(group, red, 3.803, .042, .790, .128, .039, .049, .013);
  redProbe.rotation.y = -.53;
  cable(group, metal, [[3.837, .044, .782], [3.935, .037, .735]], .008, false);
  const blackProbe = box(group, rubber, 3.729, .039, .999, .137, .040, .049, .013);
  blackProbe.rotation.y = .36;
  cable(group, metal, [[3.767, .041, .989], [3.863, .036, .963]], .008, false);

  const iron = new THREE.Group();
  iron.position.set(3.77, 0, .366);
  iron.rotation.y = -.29;
  group.add(iron);
  box(iron, support, .090, .064, 0, .477, .124, .30, .033);
  box(iron, copper, -.018, .132, .040, .139, .019, .170, .005);
  for (let index = 0; index < 8; index += 1) {
    const ring = torus(iron, silver, .062 + index * .027, .167 + index * .018, -.010, .056, .006);
    ring.rotation.set(0, Math.PI / 2, .561);
  }
  const handle = cylinder(iron, ironGreen, .294, .298, -.015, .045, .038, .223);
  handle.rotation.z = -1.025;
  const base = cylinder(iron, rubber, .203, .245, -.013, .048, .043, .041);
  base.rotation.z = -1.025;
  const heater = cylinder(iron, silver, .132, .203, -.012, .024, .019, .139);
  heater.rotation.z = -1.025;
  const tip = cylinder(iron, metal, .055, .154, -.012, .018, .006, .079);
  tip.rotation.z = -1.025;
  cable(iron, rubber, [[.381, .349, -.014], [.488, .352, .032], [.542, .104, .154], [.376, .024, .292], [.275, .027, .232]], .013);

  function update(phase, seconds = 0) {
    const powered = phase > .86;
    const value = powered ? '480' : '000';
    digits.forEach((digit, column) => {
      const pattern = digitPatterns[Number(value[column])];
      digit.forEach(({ key, part }) => { part.material = pattern.includes(key) ? litSegment : dimSegment; });
    });
    screen.emissive.set('#95b65d');
    screen.emissiveIntensity = powered ? .37 : .02;
    led.emissiveIntensity = powered ? .68 + .35 * Math.sin(seconds * 5) : .025;
    standby.emissiveIntensity = powered ? .025 : .23;
  }

  update(0, 0);
  return { group, update };
}

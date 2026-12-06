export function createScooter(THREE) {
  const group = new THREE.Group();
  group.name = 'Xe máy điện';
  const shell = new THREE.Group();
  const rubber = material('#253532', .88);
  const tireDetail = material('#3f5149', .81);
  const ink = material('#17342e', .67);
  const dark = material('#233c35', .53);
  const enamel = material('#92c9a3', .3, .14);
  const enamelSide = material('#60a585', .34, .16);
  const enamelLight = material('#c9deac', .32, .08);
  const rim = material('#c6d1a5', .39, .46);
  const nickel = material('#9fae9d', .37, .56);
  const seatVinyl = material('#403c31', .62);
  const seatSeam = material('#b69c72', .64);
  const quilt = material('#514937', .62);
  const brass = material('#e8ae57', .32, .39);
  const reflector = material('#db7849', .26);
  const rearGlass = material('#a64034', .28);
  const lampLens = material('#d9e5b8', .3);
  const lampStrip = material('#f7f1d3', .25);
  const tailLight = material('#d96c47', .24);
  const up = new THREE.Vector3(0, 1, 0);

  group.add(shell);

  function material(color, roughness, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, finish);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function capsule(parent, finish, from, to, radius) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a);
    const center = a.addScaledVector(direction, .5);
    const geometry = new THREE.CapsuleGeometry(radius, direction.length(), 4, 9);
    const object = mesh(parent, geometry, finish, center.x, center.y, center.z);
    object.quaternion.setFromUnitVectors(up, direction.normalize());
    return object;
  }

  function cylinder(parent, finish, radius, depth, x, y, z) {
    const object = mesh(parent, new THREE.CylinderGeometry(radius, radius, depth, 24), finish, x, y, z);
    object.rotation.x = Math.PI / 2;
    return object;
  }

  function sphere(parent, finish, x, y, z, sx, sy, sz) {
    const object = mesh(parent, new THREE.SphereGeometry(1, 20, 12), finish, x, y, z);
    object.scale.set(sx, sy, sz);
    return object;
  }

  function ring(parent, finish, x, y, z, radius, tube) {
    return mesh(parent, new THREE.TorusGeometry(radius, tube, 8, 36), finish, x, y, z);
  }

  function panel(parent, finish, thickness, bevel, define, axleOffset = 0) {
    const outline = new THREE.Shape();
    define(outline);
    const geometry = new THREE.ExtrudeGeometry(outline, {
      depth: thickness,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 16,
      steps: 1,
    });
    geometry.translate(0, 0, axleOffset - thickness / 2);
    return mesh(parent, geometry, finish);
  }

  function curve(parent, finish, points, radius, segments = 18) {
    const track = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    return mesh(parent, new THREE.TubeGeometry(track, segments, radius, 7, false), finish);
  }

  function aroundAxle(wheel, spoke, count, castsShadow = false) {
    wheel.remove(spoke);
    spoke.updateMatrix();
    const repeated = new THREE.InstancedMesh(spoke.geometry, spoke.material, count);
    repeated.castShadow = castsShadow;
    repeated.receiveShadow = true;
    const transform = new THREE.Matrix4();
    for (let index = 0; index < count; index += 1) {
      transform.makeRotationZ(index * Math.PI * 2 / count).multiply(spoke.matrix);
      repeated.setMatrixAt(index, transform);
    }
    wheel.add(repeated);
  }

  function buildWheel(x) {
    const wheel = new THREE.Group();
    wheel.position.set(x, .5, 0);
    group.add(wheel);
    const contour = [
      [.32, -.11], [.407, -.119], [.453, -.103], [.484, -.074], [.499, -.034],
      [.50, .032], [.484, .074], [.454, .102], [.407, .118], [.32, .111],
    ].map(([radius, z]) => new THREE.Vector2(radius, z));
    const tire = mesh(wheel, new THREE.LatheGeometry(contour, 48), rubber);
    tire.rotation.x = Math.PI / 2;
    cylinder(wheel, dark, .32, .117, 0, 0, 0);
    cylinder(wheel, nickel, .155, .23, 0, 0, 0);

    for (const side of [-1, 1]) {
      ring(wheel, tireDetail, 0, 0, side * .11, .415, .006);
      ring(wheel, rim, 0, 0, side * .085, .319, .026);
      ring(wheel, dark, 0, 0, side * .081, .284, .008);
      cylinder(wheel, ink, .109, .018, 0, 0, side * .126);
      cylinder(wheel, nickel, .056, .022, 0, 0, side * .141);

      const spoke = capsule(wheel, rim, [.12, -.01, side * .075], [.285, .054, side * .073], .023);
      aroundAxle(wheel, spoke, 6, true);
      const bolt = sphere(wheel, dark, .132, 0, side * .117, .014, .014, .005);
      aroundAxle(wheel, bolt, 6);

      capsule(wheel, brass, [-.276, -.048, side * .108], [-.247, -.035, side * .119], .012);
      const groove = capsule(wheel, tireDetail, [.473, -.022, side * .086], [.49, .013, side * .065], .004);
      aroundAxle(wheel, groove, 20);
    }

    return wheel;
  }

  const rearWheel = buildWheel(-1.16);
  const frontWheel = buildWheel(1.16);

  panel(shell, dark, .28, .05, p => {
    p.moveTo(-1.45, .58);
    p.quadraticCurveTo(-1.02, .47, -.72, .45);
    p.lineTo(.46, .44);
    p.quadraticCurveTo(.57, .44, .65, .53);
    p.lineTo(.59, .66);
    p.lineTo(-1.31, .68);
    p.closePath();
  });

  for (const side of [-1, 1]) {
    const z = side * .155;
    capsule(shell, dark, [.72, 1.07, z], [1.16, .50, z], .048);
    capsule(shell, nickel, [.77, .98, z + side * .01], [1.16, .5, z + side * .01], .031);
    cylinder(shell, ink, .078, .033, 1.16, .50, z + side * .025);
    cylinder(shell, rim, .034, .037, 1.16, .50, z + side * .027);
    capsule(shell, nickel, [-1.16, .5, side * .158], [-.63, .53, side * .177], .057);
    capsule(shell, dark, [-1.16, .49, side * .194], [-.76, .49, side * .197], .028);
  }

  // A curved enamel fender sits above each fixed wheel center.
  const fenderOutline = x => p => {
    p.moveTo(x - .52, .59);
    p.bezierCurveTo(x - .52, .87, x - .32, 1.043, x, 1.041);
    p.bezierCurveTo(x + .28, 1.04, x + .46, .865, x + .497, .675);
    p.lineTo(x + .448, .664);
    p.bezierCurveTo(x + .391, .867, x + .204, .975, x, .971);
    p.bezierCurveTo(x - .212, .967, x - .396, .874, x - .455, .595);
    p.closePath();
  };
  panel(shell, enamel, .205, .025, fenderOutline(1.16));
  panel(shell, enamelSide, .19, .022, fenderOutline(-1.16));
  for (const side of [-1, 1]) {
    curve(shell, enamelLight, [[.76, .88, side * .12], [.91, .978, side * .123], [1.16, 1.03, side * .123], [1.44, .958, side * .12]], .009);
  }

  // The steel-colored lower frame is visible below the battery shell and foot mat.
  panel(shell, enamel, .37, .047, p => {
    p.moveTo(-1.51, .915);
    p.bezierCurveTo(-1.44, 1.058, -1.14, 1.098, -.88, 1.095);
    p.bezierCurveTo(-.62, 1.095, -.36, 1.045, -.279, .918);
    p.lineTo(-.232, .688);
    p.quadraticCurveTo(-.19, .537, .015, .535);
    p.lineTo(.485, .544);
    p.quadraticCurveTo(.584, .586, .639, .746);
    p.lineTo(.758, .696);
    p.quadraticCurveTo(.691, .49, .581, .434);
    p.quadraticCurveTo(.07, .355, -.443, .448);
    p.bezierCurveTo(-.57, .461, -.656, .551, -.732, .618);
    p.bezierCurveTo(-.94, .755, -1.218, .764, -1.49, .758);
    p.quadraticCurveTo(-1.581, .798, -1.51, .915);
    p.closePath();
  });

  for (const side of [-1, 1]) {
    panel(shell, enamelSide, .017, .014, p => {
      p.moveTo(-1.412, .857);
      p.bezierCurveTo(-1.222, 1.005, -.853, 1.04, -.588, .961);
      p.quadraticCurveTo(-.402, .91, -.367, .749);
      p.lineTo(-.308, .586);
      p.quadraticCurveTo(-.489, .606, -.655, .722);
      p.bezierCurveTo(-.878, .837, -1.137, .825, -1.421, .808);
      p.quadraticCurveTo(-1.454, .843, -1.412, .857);
      p.closePath();
    }, side * .225);

    const badge = sphere(shell, dark, -.922, .901, side * .251, .113, .073, .014);
    badge.rotation.z = -.045;
    panel(shell, enamelLight, .004, 0, p => {
      p.moveTo(-.901, .955);
      p.lineTo(-.967, .899);
      p.lineTo(-.933, .898);
      p.lineTo(-.948, .848);
      p.lineTo(-.876, .913);
      p.lineTo(-.913, .913);
      p.closePath();
    }, side * .270);

    for (let index = 0; index < 3; index += 1) {
      const y = .891 - index * .033;
      capsule(shell, dark, [-.691 + index * .036, y, side * .249], [-.573 + index * .036, y, side * .252], .007);
    }

    curve(shell, enamelLight, [[-1.44, .918, side * .208], [-1.13, 1.033, side * .234], [-.795, 1.045, side * .236], [-.534, .985, side * .217]], .01);
    curve(shell, nickel, [[-.36, .493, side * .225], [0, .451, side * .234], [.36, .451, side * .234], [.56, .485, side * .218]], .009);
  }

  panel(shell, ink, .382, .027, p => {
    p.moveTo(-.209, .524);
    p.quadraticCurveTo(.156, .495, .479, .548);
    p.lineTo(.474, .51);
    p.quadraticCurveTo(.125, .437, -.184, .477);
    p.closePath();
  });
  for (let index = 0; index < 7; index += 1) {
    const x = -.157 + index * .092;
    const y = .512 + index * .002;
    capsule(shell, tireDetail, [x, y, -.156], [x, y, .156], .008);
  }

  panel(shell, seatVinyl, .418, .054, p => {
    p.moveTo(-1.23, 1.045);
    p.quadraticCurveTo(-1.145, 1.143, -.829, 1.109);
    p.quadraticCurveTo(-.65, 1.073, -.438, 1.075);
    p.quadraticCurveTo(-.31, 1.077, -.288, 1.018);
    p.quadraticCurveTo(-.329, .978, -.448, .977);
    p.quadraticCurveTo(-.9, 1.008, -1.173, 1.001);
    p.quadraticCurveTo(-1.227, 1.006, -1.23, 1.045);
    p.closePath();
  });
  for (const side of [-1, 1]) {
    curve(shell, seatSeam, [[-1.16, 1.043, side * .238], [-.97, 1.068, side * .255], [-.715, 1.04, side * .261], [-.473, 1.031, side * .257], [-.334, 1.015, side * .222]], .006);
  }
  for (let index = 0; index < 4; index += 1) {
    const x = -.965 + index * .13;
    const y = 1.137 - index * .008;
    curve(shell, quilt, [[x + .02, y - .015, -.153], [x, y, 0], [x + .02, y - .015, .153]], .0055, 9);
  }

  const rail = [[-.99, 1.109, -.238], [-1.29, 1.108, -.179], [-1.36, 1.128, 0], [-1.29, 1.108, .179], [-.99, 1.109, .238]];
  curve(shell, nickel, rail, .02);
  sphere(shell, dark, -1.515, .873, 0, .105, .075, .19);
  sphere(shell, rearGlass, -1.576, .89, 0, .072, .053, .172);
  sphere(shell, tailLight, -1.614, .895, 0, .039, .024, .132);

  // Front shield narrows to leave room for the handlebars and open step-through.
  panel(shell, enamel, .288, .063, p => {
    p.moveTo(.59, .557);
    p.bezierCurveTo(.571, .635, .603, .807, .631, .93);
    p.bezierCurveTo(.658, 1.038, .649, 1.203, .722, 1.318);
    p.bezierCurveTo(.782, 1.419, .923, 1.38, .932, 1.26);
    p.bezierCurveTo(.952, 1.126, .91, .994, .873, .868);
    p.bezierCurveTo(.842, .711, .769, .619, .705, .545);
    p.quadraticCurveTo(.652, .535, .59, .557);
    p.closePath();
  });

  for (const side of [-1, 1]) {
    curve(shell, enamelLight, [[.691, .647, side * .175], [.752, .827, side * .205], [.802, 1.016, side * .201], [.801, 1.202, side * .202], [.827, 1.307, side * .18]], .013);
    sphere(shell, dark, .829, .963, side * .2, .083, .04, .014).rotation.z = -.37;
    sphere(shell, reflector, .841, .964, side * .214, .068, .022, .013).rotation.z = -.36;
  }

  capsule(shell, dark, [.785, 1.287, 0], [.68, 1.56, 0], .071);
  sphere(shell, enamelSide, .743, 1.51, 0, .161, .112, .151);
  sphere(shell, ink, .659, 1.592, 0, .085, .029, .087);
  sphere(shell, rim, .648, 1.611, 0, .056, .012, .058);

  for (const side of [-1, 1]) {
    curve(shell, nickel, [[.754, 1.526, 0], [.723, 1.53, side * .134], [.68, 1.56, side * .31]], .023);
    cylinder(shell, rubber, .039, .146, .68, 1.56, side * .32);
    for (let index = 0; index < 4; index += 1) {
      ring(shell, tireDetail, .68, 1.56, side * (.277 + index * .027), .038, .0035);
    }
    curve(shell, nickel, [[.712, 1.552, side * .231], [.73, 1.531, side * .323], [.706, 1.54, side * .386]], .0095);
    curve(shell, dark, [[.735, 1.54, side * .244], [.772, 1.628, side * .31], [.764, 1.741, side * .365]], .014);
    sphere(shell, enamelSide, .768, 1.756, side * .384, .028, .054, .095);
    sphere(shell, nickel, .748, 1.757, side * .384, .015, .046, .078);
  }

  sphere(shell, dark, .914, 1.317, 0, .139, .156, .191);
  sphere(shell, nickel, 1.013, 1.322, 0, .068, .118, .152);
  sphere(shell, lampLens, 1.052, 1.324, 0, .050, .100, .134);
  for (let index = -1; index <= 1; index += 1) {
    const z = index * .047;
    curve(shell, lampStrip, [[1.077, 1.267, z], [1.101, 1.325, z], [1.077, 1.382, z]], .006, 9);
  }

  const target = new THREE.Object3D();
  target.position.set(3.5, .10, 0);
  const headlight = new THREE.SpotLight('#fff2b5', 0, 4.8, .34, .65, 1.56);
  headlight.position.set(1.1, 1.33, 0);
  headlight.target = target;
  shell.add(headlight, target);

  const footprintMaterial = new THREE.ShaderMaterial({
    uniforms: { brightness: { value: 0 } },
    vertexShader: `
      varying vec2 vLightPatch;
      void main() {
        vLightPatch = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float brightness;
      varying vec2 vLightPatch;
      void main() {
        float edge = max(0.0, 1.0 - dot(vLightPatch, vLightPatch));
        gl_FragColor = vec4(1.0, 0.80, 0.42, brightness * edge * edge);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const footprint = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.47), footprintMaterial);
  footprint.position.set(2.37, .023, 0);
  footprint.rotation.x = -Math.PI / 2;
  footprint.renderOrder = 2;
  group.add(footprint);

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: '#fff0b6',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.63, 2.43, 28, 1, true), beamMaterial);
  const beamDirection = new THREE.Vector3(1, -.48, 0).normalize();
  beam.position.set(1.07, 1.32, 0).addScaledVector(beamDirection, 1.215);
  beam.quaternion.setFromUnitVectors(up, beamDirection.clone().negate());
  beam.renderOrder = 1;
  shell.add(beam);

  const stand = new THREE.Group();
  stand.position.set(-.15, .423, .11);
  capsule(stand, ink, [0, 0, 0], [-.13, -.367, .212], .024);
  capsule(stand, dark, [-.20, -.369, .212], [-.09, -.369, .212], .024);
  shell.add(stand);

  const anchors = {
    seat: new THREE.Vector3(-.52, 1.12, 0),
    grips: [-.32, .32].map(z => new THREE.Vector3(.68, 1.56, z)),
    feet: [-.21, .21].map(z => new THREE.Vector3(.3, .48, z)),
  };

  function update(phase, seconds) {
    const amount = Math.max(0, Math.min(1, (phase - .67) / .27));
    const power = amount * amount * (3 - 2 * amount);
    const time = Math.max(0, seconds);
    const speed = power > 0 ? time * 15 - Math.sin(time * 8) * .27 : 0;
    const suspension = power * Math.sin(time * 32);
    const surge = .94 + .06 * Math.sin(time * 10);

    rearWheel.rotation.z = -speed;
    frontWheel.rotation.z = -speed;
    shell.position.y = suspension * .008;
    stand.rotation.x = -power * 1.29;

    lampLens.emissive.set('#ffeab0');
    lampLens.emissiveIntensity = power * surge * 2.2;
    lampStrip.emissive.set('#fff7da');
    lampStrip.emissiveIntensity = power * 1.7;
    tailLight.emissive.set('#f96936');
    tailLight.emissiveIntensity = power * 1.4;

    headlight.intensity = power * surge * 15;
    footprintMaterial.uniforms.brightness.value = power * surge * .54;
    beamMaterial.opacity = power * surge * .046;
    footprint.visible = power > .001;
    beam.visible = power > .001;
  }

  update(0, 0);
  return { group, anchors, update };
}

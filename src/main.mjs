import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createLandscape } from './landscape3d.mjs';
import { createScooter } from './scooter3d.mjs?v=audio-ride';
import { createRider, createElectronics } from './rider3d.mjs';
import { createCardAudio } from './audio.mjs';
import { createRoadTrip } from './trip.mjs';

const parkedHint = 'Kéo để xoay góc nhìn. Chạm vào Khánh hoặc chiếc xe để bắt đầu.';
const parkedRevDuration = 1.95;
const wheelRadius = .5;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function skyTexture() {
  return canvasTexture(32, 512, (ctx, width, height) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#e49980');
    gradient.addColorStop(.23, '#f7ba90');
    gradient.addColorStop(.51, '#fbe0aa');
    gradient.addColorStop(.69, '#eed8a1');
    gradient.addColorStop(1, '#dbb181');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  });
}

function createOverlook(anisotropy) {
  let seed = 267;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const paving = canvasTexture(512, 512, (ctx, width, height) => {
    ctx.fillStyle = '#6b5c49';
    ctx.fillRect(0, 0, width, height);
    for (let row = 0; row < 8; row++) {
      for (let column = -1; column < 5; column++) {
        const x = column * 128 + (row % 2) * 64;
        const y = row * 64;
        const light = 39 + Math.floor(random() * 10);
        ctx.fillStyle = `hsl(${34 + Math.round(random() * 10)} 20% ${light}%)`;
        ctx.fillRect(x + 1, y + 1, 126, 62);
        ctx.fillStyle = '#e4ba8429';
        ctx.fillRect(x + 1, y + 1, 126, 2);
      }
    }
    for (let index = 0; index < 4800; index++) {
      const x = random() * width;
      const y = random() * height;
      ctx.fillStyle = index % 2 ? '#f4d8a418' : '#2a2a251c';
      ctx.fillRect(x, y, 1 + random() * 4, 1 + random() * 2);
    }
  });
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
  paving.repeat.set(7, 3);
  paving.anisotropy = anisotropy;

  const group = new THREE.Group();
  const stones = new THREE.MeshStandardMaterial({ map: paving, roughness: .94 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), stones);
  road.rotation.x = -Math.PI / 2;
  road.position.z = 3.8;
  road.receiveShadow = true;
  group.add(road);

  const curbGeometry = new THREE.BoxGeometry(.88, .115, .19);
  const curbMaterials = [0xc7ab83, 0xa99577, 0xd9bd92].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: .89 }),
  );
  for (let index = -16; index <= 16; index++) {
    const block = new THREE.Mesh(curbGeometry, curbMaterials[(index + 18) % 3]);
    block.position.set(index * .91, .036, -2.16);
    block.receiveShadow = true;
    group.add(block);
  }

  const ambientShadow = canvasTexture(128, 128, (ctx, width, height) => {
    const middle = width / 2;
    const gradient = ctx.createRadialGradient(middle, middle, 1, middle, middle, middle);
    gradient.addColorStop(0, '#252620a2');
    gradient.addColorStop(.45, '#25262072');
    gradient.addColorStop(1, '#25262000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  });
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(4.3, 1.45),
    new THREE.MeshBasicMaterial({ map: ambientShadow, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(-.03, .009, .045);
  return { group, contact };
}

function createConfetti() {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(.084, .045);
  const colors = [0xffd16e, 0xf8ae8d, 0xb7ecc3, 0xffefcd, 0x7fd4c2];
  const materials = colors.map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  const pieces = Array.from({ length: 28 }, (_, index) => {
    const piece = new THREE.Mesh(geometry, materials[index % materials.length]);
    group.add(piece);
    return piece;
  });
  group.visible = false;

  return {
    group,
    update(time, moving) {
      group.visible = moving && time > .16 && time < 1.58;
      if (!group.visible) return;
      const elapsed = time - .16;
      for (const [index, piece] of pieces.entries()) {
        const sign = index % 2 ? -1 : 1;
        const drift = .48 + (index * 17 % 29) * .047;
        const lift = 1.8 + (index * 11 % 23) * .11;
        piece.position.set(sign * (.19 + drift * elapsed), .67 + lift * elapsed - 2.1 * elapsed ** 2, -.28 + (index % 11) * .074);
        piece.rotation.set(elapsed * 5.3 + index, elapsed * 3.2, elapsed * sign * 7);
        piece.visible = piece.position.y > .12;
      }
    },
  };
}

export function openCard() {
  const experience = document.querySelector('#experience');
  const stage = document.querySelector('#stage');
  const canvas = document.querySelector('#scene');
  const toggle = document.querySelector('#ride-toggle');
  const toggleText = document.querySelector('#toggle-text');
  const status = document.querySelector('#drive-status');
  const hint = document.querySelector('#scene-instructions');
  const wish = document.querySelector('#birthday-wish');
  const resetView = document.querySelector('#reset-view');
  const soundToggle = document.querySelector('#sound-toggle');
  const soundLabel = document.querySelector('#sound-label');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const audio = createCardAudio();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xdfb785, 15, 65);
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 110);
  const homePosition = new THREE.Vector3(2.85, 3.05, 10.85);
  const homeTarget = new THREE.Vector3(0, 1.16, 0);
  camera.position.copy(homePosition);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(homeTarget);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.rotateSpeed = .66;
  controls.minAzimuthAngle = -.43;
  controls.maxAzimuthAngle = .64;
  controls.minPolarAngle = 1.19;
  controls.maxPolarAngle = 1.5;
  controls.update();

  const ambient = new THREE.HemisphereLight(0xffedcc, 0x506255, 1.66);
  const sun = new THREE.DirectionalLight(0xffdcaa, 2.65);
  sun.position.set(-3.8, 7.4, 4.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -5;
  sun.shadow.camera.far = 23;
  sun.shadow.normalBias = .025;
  sun.shadow.bias = -.0003;
  const rim = new THREE.DirectionalLight(0xc7f0fc, .59);
  rim.position.set(5, 4, -6);

  const scooter = createScooter(THREE);
  const rider = createRider(THREE);
  const tools = createElectronics(THREE);
  const landscape = createLandscape(THREE);
  const confetti = createConfetti();
  const overlook = createOverlook(renderer.capabilities.getMaxAnisotropy());
  const vehicle = new THREE.Group();
  vehicle.add(overlook.contact, scooter.group, rider.group, confetti.group);
  scene.add(ambient, sun, rim, landscape, overlook.group, tools.group, vehicle);
  const trip = createRoadTrip(THREE);
  const viewShift = new THREE.Vector3();
  const pickable = [scooter.group, rider.group];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;

  let phase = 0;
  let wantsRide = false;
  let rideTime = 0;
  let throttleStarted = false;
  let wheelAngle = 0;
  let routeProgress = 0;
  let departureProgress = 0;
  let drivingTime = 0;
  let muted = false;
  let frame = 0;
  let previousTime = null;
  const statusText = {
    parked: 'Xe đang đỗ',
    mounting: 'Khánh đang lên xe…',
    riding: 'Đèn pha đã bật. Khánh đang vặn ga!',
    driving: 'Khánh đang chạy xe',
    stopping: 'Xe đang dừng…',
    arrived: 'Đã đến điểm ngắm cảnh',
  };
  const stateHints = {
    mounting: 'Bấm Dừng xe để dừng.',
    riding: 'Xe sẽ chạy một đoạn sau khi lời chúc hiện ra.',
    driving: 'Kéo để xoay góc nhìn hoặc bấm Dừng xe.',
    stopping: 'Khánh đang xuống xe.',
    arrived: 'Bấm Chạy lại để về điểm xuất phát.',
  };

  function setState(state) {
    if (experience.dataset.state === state) return;
    experience.dataset.state = state;
    status.textContent = statusText[state];
    if (state === 'parked') {
      hint.textContent = routeProgress > 0 ? 'Bấm Vặn ga để đi tiếp.' : parkedHint;
    } else if (state === 'riding' && reducedMotion.matches) {
      hint.textContent = 'Bấm Dừng xe để Khánh xuống xe.';
    } else {
      hint.textContent = stateHints[state];
    }
    if (state === 'riding' && wish.hidden) {
      wish.hidden = false;
      audio.playBirthday();
    }
    if (state === 'arrived') {
      toggle.dataset.running = 'false';
      toggleText.textContent = 'Chạy lại';
    }
  }

  function placeVehicle(progress) {
    viewShift.copy(vehicle.position).negate();
    const yaw = trip.sample(progress, vehicle.position);
    vehicle.rotation.y = progress === 0 ? 0 : yaw;
    viewShift.add(vehicle.position);
    camera.position.add(viewShift);
    controls.target.add(viewShift);
  }

  function resetCamera() {
    camera.position.copy(homePosition).add(vehicle.position);
    controls.target.copy(homeTarget).add(vehicle.position);
    controls.update();
    render();
  }

  function updateModels() {
    scooter.update(phase, rideTime, wheelAngle);
    rider.update(phase, rideTime);
    tools.update(routeProgress > 0 ? 0 : phase, rideTime);
    confetti.update(rideTime, wantsRide && !reducedMotion.matches);
  }

  function render() {
    updateModels();
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    camera.aspect = width / height;
    const halfHeight = Math.max(2.34, 4.55 / camera.aspect);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight / homePosition.distanceTo(homeTarget)));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function startThrottle() {
    if (throttleStarted) return;
    throttleStarted = true;
    audio.startThrottle();
  }

  function advanceRide(elapsed) {
    phase = Math.min(1, phase + elapsed / 1.08);
    if (phase >= .72) startThrottle();
    if (phase === 1 && experience.dataset.state === 'mounting') setState('riding');
    if (phase <= .81) return;

    rideTime += elapsed;
    if (rideTime < parkedRevDuration || phase < 1) {
      const throttle = THREE.MathUtils.smoothstep(rideTime, 0, .22);
      wheelAngle += elapsed * 12 * throttle;
      return;
    }

    const remaining = 1 - departureProgress;
    const duration = trip.duration * Math.max(.42, Math.sqrt(remaining));
    drivingTime = Math.min(duration, drivingTime + elapsed);
    const easing = THREE.MathUtils.smoothstep(drivingTime, 0, duration);
    const progress = THREE.MathUtils.lerp(departureProgress, 1, easing);
    const distance = (progress - routeProgress) * trip.length;
    routeProgress = progress;
    wheelAngle += distance / wheelRadius;
    placeVehicle(routeProgress);

    if (drivingTime === duration) {
      audio.setMotor(0);
      setState('arrived');
    } else {
      const speed = elapsed > 0 ? distance / elapsed : 0;
      audio.setMotor(speed / 2.45);
      setState('driving');
    }
  }

  function animate(now) {
    frame = 0;
    const elapsed = previousTime === null ? 0 : Math.min((now - previousTime) / 1000, .06);
    previousTime = now;
    if (wantsRide) {
      advanceRide(elapsed);
    } else {
      phase = Math.max(0, phase - elapsed / .81);
      if (phase === 0) {
        rideTime = 0;
        setState('parked');
      }
    }

    render();
    const moving = wantsRide ? experience.dataset.state !== 'arrived' : phase > 0;
    if (moving) frame = requestAnimationFrame(animate);
    else previousTime = null;
  }

  function syncMotion() {
    if (experience.dataset.state === 'arrived') return;
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
      audio.setMotor(0);
      departureProgress = routeProgress;
      drivingTime = 0;
      phase = Number(wantsRide);
      rideTime = wantsRide ? .42 : 0;
      if (wantsRide) {
        startThrottle();
        setState('riding');
      } else {
        setState('parked');
      }
      render();
      return;
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function toggleRide() {
    if (experience.dataset.state === 'arrived') {
      wantsRide = false;
      phase = 0;
      routeProgress = 0;
      wheelAngle = 0;
      wish.hidden = true;
      placeVehicle(0);
    }
    wantsRide = !wantsRide;
    if (wantsRide) {
      audio.unlock();
      throttleStarted = false;
      rideTime = 0;
      departureProgress = routeProgress;
      drivingTime = 0;
    } else {
      audio.setMotor(0);
    }
    toggle.dataset.running = String(wantsRide);
    toggleText.textContent = wantsRide ? 'Dừng xe' : 'Vặn ga';
    setState(wantsRide ? 'mounting' : 'stopping');
    syncMotion();
  }

  function hitsVehicle(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(pickable, true).some(hit => hit.object.visible && hit.object.userData.clickable !== false);
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointerDown = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', event => {
    if (!pointerDown || pointerDown.id !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (distance < 9 && hitsVehicle(event)) toggleRide();
  });
  canvas.addEventListener('pointercancel', () => { pointerDown = null; });
  toggle.addEventListener('click', toggleRide);
  soundToggle.addEventListener('click', () => {
    muted = !muted;
    if (!muted) audio.unlock();
    audio.setMuted(muted);
    soundToggle.setAttribute('aria-pressed', String(!muted));
    soundLabel.textContent = muted ? 'Âm thanh tắt' : 'Âm thanh bật';
  });
  resetView.addEventListener('click', resetCamera);
  controls.addEventListener('change', render);
  reducedMotion.addEventListener('change', syncMotion);

  resize();
  new ResizeObserver(resize).observe(stage);
  stage.setAttribute('aria-busy', 'false');
  document.querySelector('#load-note').hidden = true;
  toggle.disabled = false;
  resetView.hidden = false;
}

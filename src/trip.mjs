export function createRoadTrip(THREE) {
  const vector = (x, z) => new THREE.Vector3(x, 0, z);
  const corner = vector(3.35, -1.18);
  const bypass = new THREE.CubicBezierCurve3(
    vector(0, 0),
    vector(.74, 0),
    vector(1.15, -1.18),
    corner,
  );
  const arrival = new THREE.CubicBezierCurve3(
    corner,
    vector(4.16, -1.18),
    vector(6.75, -1.02),
    vector(8.1, -1.02),
  );
  const bypassLength = bypass.getLength();
  const arrivalLength = arrival.getLength();
  const length = bypassLength + arrivalLength;
  const direction = new THREE.Vector3();

  function sample(progress, position) {
    // Equal progress steps cover equal distances across both curves.
    const fraction = THREE.MathUtils.clamp(progress, 0, 1);
    const distance = fraction * length;
    const onBypass = distance <= bypassLength;
    const curve = onBypass ? bypass : arrival;
    const localProgress = onBypass ? distance / bypassLength : (distance - bypassLength) / arrivalLength;
    const parameter = curve.getUtoTmapping(localProgress);
    curve.getPoint(parameter, position);
    if (fraction === 0 || fraction === 1) return 0;

    curve.getTangent(parameter, direction);
    // Three.js rotates the scooter's +X forward axis toward -Z for positive yaw.
    return Math.atan2(-direction.z, direction.x);
  }

  return { duration: 5.2, sample, length };
}

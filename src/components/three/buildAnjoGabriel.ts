import * as THREE from 'three';

export interface FeatherNode {
  pivot: THREE.Group;
  baseRotZ: number;
  baseRotY: number;
  baseRotX: number;
  phase: number;
  row: 'primary' | 'secondary' | 'covert';
  side: 1 | -1;
}

export interface AngelRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  haloGroup: THREE.Group;
  haloOuterRing: THREE.Mesh;
  leftShoulderPivot: THREE.Group;
  leftOuterPivot: THREE.Group;
  rightShoulderPivot: THREE.Group;
  rightOuterPivot: THREE.Group;
  feathers: FeatherNode[];
  glowSprite: THREE.Sprite;
  particles: THREE.Points;
  particleBaseY: Float32Array;
  particleSpeeds: Float32Array;
  particlePhases: Float32Array;
  rippleRings: THREE.Mesh[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

/**
 * Generates a soft radial glow texture purely on an offscreen canvas (zero external assets).
 */
function createGlowTexture(innerRgba: string, midRgba: string, outerRgba: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, innerRgba);
    gradient.addColorStop(0.32, midRgba);
    gradient.addColorStop(0.7, outerRgba);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a beveled, curved feather airfoil geometry anchored at its quill root (x=0, y=0).
 */
function createFeatherGeometry(length: number, width: number, curveOffset: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(
    length * 0.28,
    width * 0.62 + curveOffset * 0.25,
    length * 0.72,
    width * 0.48 + curveOffset * 0.75,
    length,
    curveOffset
  );
  shape.bezierCurveTo(
    length * 0.76,
    -width * 0.34 + curveOffset * 0.65,
    length * 0.26,
    -width * 0.28 + curveOffset * 0.2,
    0,
    0
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  });

  // Gently arch the feather along its length for sculpted 3D realism
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, x / Math.max(0.001, length)));
    const camberedZ = z - Math.sin(t * Math.PI) * 0.065 + t * t * -0.09;
    const slightV = Math.abs(y) * 0.08;
    pos.setZ(i, camberedZ + slightV);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single wing side with shoulder arm, outer pinion, structural wing spine,
 * and three overlapping tiers of sculpted curved feathers (primary, secondary, covert).
 */
function buildWingSide(
  side: 1 | -1,
  mats: {
    pearlFeather: THREE.Material;
    turquoiseFeather: THREE.Material;
    blueFeather: THREE.Material;
    brushedGold: THREE.Material;
  },
  sharedGeos: {
    primaryLong: THREE.BufferGeometry;
    primaryMid: THREE.BufferGeometry;
    secondaryGeo: THREE.BufferGeometry;
    covertGeo: THREE.BufferGeometry;
    quillGeo: THREE.BufferGeometry;
  },
  feathersOut: FeatherNode[],
  disposables: AngelRig['disposables']
): { shoulderPivot: THREE.Group; outerPivot: THREE.Group } {
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(side * 0.22, 1.38, -0.18);

  // Subtle brushed-gold sculptural shoulder arch (wing spar)
  const innerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.52, 0.42, -0.06),
    new THREE.Vector3(side * 1.15, 0.62, -0.14),
  ]);
  const innerSparGeo = new THREE.TubeGeometry(innerCurve, 20, 0.032, 10, false);
  disposables.geometries.push(innerSparGeo);
  const innerSpar = new THREE.Mesh(innerSparGeo, mats.brushedGold);
  innerSpar.castShadow = true;
  shoulderPivot.add(innerSpar);

  // Outer wing articulation pivot at the mid-wing crest
  const outerPivot = new THREE.Group();
  outerPivot.position.set(side * 1.12, 0.6, -0.13);
  shoulderPivot.add(outerPivot);

  const outerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.65, 0.08, -0.12),
    new THREE.Vector3(side * 1.25, -0.26, -0.32),
  ]);
  const outerSparGeo = new THREE.TubeGeometry(outerCurve, 18, 0.022, 8, false);
  disposables.geometries.push(outerSparGeo);
  const outerSpar = new THREE.Mesh(outerSparGeo, mats.brushedGold);
  outerPivot.add(outerSpar);

  // Helper to attach one sculpted feather oriented outward toward side (+1 right, -1 left)
  const addFeather = (
    parent: THREE.Group,
    pos: THREE.Vector3,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    rotZ: number,
    rotY: number,
    rotX: number,
    scale: [number, number, number],
    row: FeatherNode['row'],
    phase: number,
    withGoldTip = false
  ) => {
    const fPivot = new THREE.Group();
    fPivot.position.copy(pos);
    fPivot.rotation.set(rotX, rotY, rotZ);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(side * scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    fPivot.add(mesh);

    if (withGoldTip) {
      const quill = new THREE.Mesh(sharedGeos.quillGeo, mats.brushedGold);
      quill.scale.set(side * scale[0] * 0.92, 0.65, 0.65);
      quill.position.set(side * 0.04, 0, 0.02);
      fPivot.add(quill);
    }

    parent.add(fPivot);
    feathersOut.push({
      pivot: fPivot,
      baseRotZ: rotZ,
      baseRotY: rotY,
      baseRotX: rotX,
      phase,
      row,
      side,
    });
  };

  // --- Tier 1: Outer sweeping primary feathers (7 tall, majestic pearl-white blades) ---
  const primaryCount = 7;
  for (let i = 0; i < primaryCount; i++) {
    const t = i / (primaryCount - 1);
    const anchor = outerCurve.getPoint(t * 0.92);
    const angleDeg = 20 - t * 92; // sweeps upward at wingtip, cascades downward toward mid
    const rotZ = side * THREE.MathUtils.degToRad(angleDeg);
    const rotY = side * THREE.MathUtils.degToRad(-8 - t * 14);
    const rotX = THREE.MathUtils.degToRad(4 + t * 8);
    const lenScale = 1.28 - t * 0.34;
    const widthScale = 1.0 - t * 0.16;
    const isOuterTip = i < 2;

    addFeather(
      outerPivot,
      new THREE.Vector3(anchor.x, anchor.y, anchor.z - 0.02 - i * 0.014),
      isOuterTip ? sharedGeos.primaryLong : sharedGeos.primaryMid,
      mats.pearlFeather,
      rotZ,
      rotY,
      rotX,
      [lenScale, widthScale, 1],
      'primary',
      0.55 + t * 0.65,
      i === 0 || i === 1 || i === 3
    );
  }

  // --- Tier 2: Secondary feathers on inner wing arc (6 luminous turquoise & pearl blades) ---
  const secondaryCount = 6;
  for (let i = 0; i < secondaryCount; i++) {
    const t = i / (secondaryCount - 1);
    const anchor = innerCurve.getPoint(0.2 + t * 0.78);
    const angleDeg = -84 + t * 30;
    const rotZ = side * THREE.MathUtils.degToRad(angleDeg);
    const rotY = side * THREE.MathUtils.degToRad(-14 - t * 6);
    const rotX = THREE.MathUtils.degToRad(6);
    const scaleLen = 0.85 + Math.sin(t * Math.PI) * 0.32;

    addFeather(
      shoulderPivot,
      new THREE.Vector3(anchor.x, anchor.y, anchor.z + 0.02 - i * 0.01),
      sharedGeos.secondaryGeo,
      i % 2 === 0 ? mats.pearlFeather : mats.turquoiseFeather,
      rotZ,
      rotY,
      rotX,
      [scaleLen, 1.05, 1],
      'secondary',
      0.2 + t * 0.35,
      i === 2
    );
  }

  // --- Tier 3: Inner sculpted sapphire-blue & turquoise covert feathers ---
  const covertCount = 5;
  for (let i = 0; i < covertCount; i++) {
    const t = i / (covertCount - 1);
    const anchor = innerCurve.getPoint(0.08 + t * 0.76);
    const angleDeg = -72 + t * 28;
    const rotZ = side * THREE.MathUtils.degToRad(angleDeg);
    const rotY = side * THREE.MathUtils.degToRad(-10);
    const rotX = THREE.MathUtils.degToRad(10);
    const scaleLen = 0.68 + t * 0.28;

    addFeather(
      shoulderPivot,
      new THREE.Vector3(anchor.x, anchor.y + 0.04, anchor.z + 0.085 - i * 0.008),
      sharedGeos.covertGeo,
      i % 2 === 0 ? mats.blueFeather : mats.turquoiseFeather,
      rotZ,
      rotY,
      rotX,
      [scaleLen, 1.08, 1.15],
      'covert',
      0.08 + t * 0.22,
      false
    );
  }

  return { shoulderPivot, outerPivot };
}

/**
 * Assembles the complete sculpted 3D Anjo Gabriel hero figure, double gold halo,
 * articulated flapping wings, volumetric halo glow, light particles, and ripple rings.
 */
export function buildAnjoGabriel(): AngelRig {
  const disposables: AngelRig['disposables'] = {
    geometries: [],
    materials: [],
    textures: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.textures.push(t);
    return t;
  };

  // --- PBR Material Palette aligned with PRD ("Asas do Cuidado") ---
  const pearlRobeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfafcff,
      roughness: 0.34,
      metalness: 0.05,
      sheen: 0.75,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0x72dcd8),
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
    })
  );

  const innerMantleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1686cf,
      roughness: 0.42,
      metalness: 0.15,
      sheen: 0.6,
      sheenColor: new THREE.Color(0x72dcd8),
      emissive: new THREE.Color(0x0a2e63),
      emissiveIntensity: 0.35,
    })
  );

  const pearlFeatherMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.08,
      iridescence: 0.45,
      iridescenceIOR: 1.32,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
      emissive: new THREE.Color(0x3a6fa8),
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide,
    })
  );

  const turquoiseFeatherMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x72dcd8,
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
      emissive: new THREE.Color(0x289aa1),
      emissiveIntensity: 0.28,
      side: THREE.DoubleSide,
    })
  );

  const blueFeatherMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1686cf,
      roughness: 0.32,
      metalness: 0.28,
      clearcoat: 0.42,
      clearcoatRoughness: 0.3,
      emissive: new THREE.Color(0x0d4f8c),
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    })
  );

  const brushedGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2c36b,
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.4,
      emissive: new THREE.Color(0x6e5114),
      emissiveIntensity: 0.25,
    })
  );

  const alabasterSculptMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fc,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.3,
      clearcoatRoughness: 0.35,
      emissive: new THREE.Color(0x1f3a68),
      emissiveIntensity: 0.08,
    })
  );

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // --- 1. Sculpted flowing robe (LatheGeometry silhouette) ---
  const robePoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.36, 0.25),
    new THREE.Vector2(0.28, 0.55),
    new THREE.Vector2(0.22, 0.85),
    new THREE.Vector2(0.18, 1.08),
    new THREE.Vector2(0.22, 1.28),
    new THREE.Vector2(0.24, 1.44),
    new THREE.Vector2(0.14, 1.56),
    new THREE.Vector2(0.08, 1.62),
  ];
  const robeGeo = trackGeo(new THREE.LatheGeometry(robePoints, 32));
  // Subtle pleated folds along the lower robe
  const rPos = robeGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    if (y < 1.25) {
      const angle = Math.atan2(z, x);
      const foldWeight = Math.max(0, 1 - y / 1.25);
      const fold = 1 + Math.sin(angle * 7) * 0.065 * foldWeight;
      rPos.setX(i, x * fold);
      rPos.setZ(i, z * fold);
    }
  }
  robeGeo.computeVertexNormals();
  const robeMesh = new THREE.Mesh(robeGeo, pearlRobeMat);
  robeMesh.castShadow = true;
  robeMesh.receiveShadow = true;
  bodyGroup.add(robeMesh);

  // Inner blue sculpted drape accent (sash flowing from shoulder across torso)
  const drapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, 1.48, 0.14),
    new THREE.Vector3(0.02, 1.26, 0.24),
    new THREE.Vector3(0.2, 1.02, 0.19),
    new THREE.Vector3(0.28, 0.56, 0.25),
    new THREE.Vector3(0.32, 0.14, 0.34),
  ]);
  const drapeGeo = trackGeo(new THREE.TubeGeometry(drapeCurve, 28, 0.065, 10, false));
  const drapeMesh = new THREE.Mesh(drapeGeo, innerMantleMat);
  drapeMesh.scale.set(1, 1, 0.48);
  bodyGroup.add(drapeMesh);

  // Brushed gold waist belt & vertical emblem ray
  const sashGeo = trackGeo(new THREE.TorusGeometry(0.195, 0.024, 14, 40));
  const sashMesh = new THREE.Mesh(sashGeo, brushedGoldMat);
  sashMesh.rotation.x = Math.PI / 2 + 0.08;
  sashMesh.position.y = 1.08;
  bodyGroup.add(sashMesh);

  // Graceful sculpted shoulder collar
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.032, 14, 32));
  const collarMesh = new THREE.Mesh(collarGeo, brushedGoldMat);
  collarMesh.rotation.x = Math.PI / 2 + 0.18;
  collarMesh.position.y = 1.52;
  bodyGroup.add(collarMesh);

  // Stylized gentle welcoming arms folded gracefully forward (no uncanny fingers)
  for (const side of [-1, 1] as const) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.21, 1.42, 0.02),
      new THREE.Vector3(side * 0.34, 1.24, 0.16),
      new THREE.Vector3(side * 0.16, 1.18, 0.28),
    ]);
    const armGeo = trackGeo(new THREE.TubeGeometry(armCurve, 18, 0.055, 12, false));
    const arm = new THREE.Mesh(armGeo, pearlRobeMat);
    arm.castShadow = true;
    bodyGroup.add(arm);

    const cuffGeo = trackGeo(new THREE.TorusGeometry(0.052, 0.011, 10, 20));
    const cuff = new THREE.Mesh(cuffGeo, brushedGoldMat);
    cuff.position.set(side * 0.17, 1.185, 0.27);
    cuff.rotation.y = side * 0.7;
    bodyGroup.add(cuff);
  }

  // Luminous heart-crest light gem echoing care & compassion
  const heartGemGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 1));
  const heartGemMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
    })
  );
  const heartGem = new THREE.Mesh(heartGemGeo, heartGemMat);
  heartGem.position.set(0, 1.25, 0.24);
  heartGem.scale.set(0.85, 1.25, 0.5);
  bodyGroup.add(heartGem);

  // Neck & serene sculpted head (minimalist museum-grade alabaster sculpture)
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.088, 0.18, 20));
  const neck = new THREE.Mesh(neckGeo, alabasterSculptMat);
  neck.position.y = 1.62;
  bodyGroup.add(neck);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.165, 32, 28));
  const head = new THREE.Mesh(headGeo, alabasterSculptMat);
  head.position.set(0, 1.82, 0.02);
  head.scale.set(0.92, 1.1, 0.96);
  head.castShadow = true;
  bodyGroup.add(head);

  // Subtle sculpted hair sweep framing the crown
  const hairArcGeo = trackGeo(
    new THREE.SphereGeometry(0.172, 28, 20, Math.PI * 0.12, Math.PI * 0.76, 0, Math.PI * 0.65)
  );
  const hairArc = new THREE.Mesh(hairArcGeo, brushedGoldMat);
  hairArc.position.set(0, 1.835, -0.02);
  hairArc.rotation.y = Math.PI;
  hairArc.scale.set(0.94, 1.09, 0.98);
  bodyGroup.add(hairArc);

  // --- 2. Floating Double Brushed-Gold Halo ("Auréola Dourada") ---
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 2.16, -0.02);
  haloGroup.rotation.x = Math.PI / 2 - 0.14;
  bodyGroup.add(haloGroup);

  const haloMainGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.022, 16, 64));
  const haloMain = new THREE.Mesh(haloMainGeo, brushedGoldMat);
  haloGroup.add(haloMain);

  const haloOuterGeo = trackGeo(new THREE.TorusGeometry(0.41, 0.008, 12, 64));
  const haloOuterRing = new THREE.Mesh(haloOuterGeo, brushedGoldMat);
  haloGroup.add(haloOuterRing);

  // --- 3. Sculpted Articulated 3D Wings ---
  const sharedGeos = {
    primaryLong: trackGeo(createFeatherGeometry(1.75, 0.34, 0.14)),
    primaryMid: trackGeo(createFeatherGeometry(1.48, 0.32, 0.09)),
    secondaryGeo: trackGeo(createFeatherGeometry(1.08, 0.28, 0.05)),
    covertGeo: trackGeo(createFeatherGeometry(0.76, 0.26, 0.03)),
    quillGeo: trackGeo(new THREE.CylinderGeometry(0.007, 0.014, 1.15, 6)),
  };
  // Rotate quill cylinder along +X axis so it aligns with feather blade
  sharedGeos.quillGeo.rotateZ(Math.PI / 2);
  sharedGeos.quillGeo.translate(0.57, 0, 0);

  const feathers: FeatherNode[] = [];
  const wingMats = {
    pearlFeather: pearlFeatherMat,
    turquoiseFeather: turquoiseFeatherMat,
    blueFeather: blueFeatherMat,
    brushedGold: brushedGoldMat,
  };

  const rightWing = buildWingSide(1, wingMats, sharedGeos, feathers, disposables);
  const leftWing = buildWingSide(-1, wingMats, sharedGeos, feathers, disposables);
  bodyGroup.add(rightWing.shoulderPivot);
  bodyGroup.add(leftWing.shoulderPivot);

  // Central sculpted gold spine clasp uniting both wings at the back
  const claspGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 1));
  const clasp = new THREE.Mesh(claspGeo, brushedGoldMat);
  clasp.position.set(0, 1.38, -0.2);
  clasp.scale.set(1.2, 1.5, 0.7);
  bodyGroup.add(clasp);

  // --- 4. Soft Celestial Halo Glow behind wings ---
  const glowTex = trackTex(
    createGlowTexture(
      'rgba(255, 240, 195, 0.78)',
      'rgba(114, 220, 216, 0.36)',
      'rgba(22, 134, 207, 0.08)'
    )
  );
  const glowMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.72,
    })
  );
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.position.set(0, 1.48, -0.75);
  glowSprite.scale.set(5.6, 5.2, 1);
  root.add(glowSprite);

  // --- 5. Concentric Floating Light Ripples beneath the angel ---
  const rippleRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rGeo = trackGeo(new THREE.RingGeometry(0.75 + i * 0.55, 0.78 + i * 0.55, 64));
    const rMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xd6b65d : 0x72dcd8,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        opacity: 0.36 - i * 0.09,
      })
    );
    const ring = new THREE.Mesh(rGeo, rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.14 - i * 0.03;
    root.add(ring);
    rippleRings.push(ring);
  }

  // --- 6. Ascending Luminous Dust / Starlight Particles ---
  const particleCount = 120;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const particleBaseY = new Float32Array(particleCount);
  const particleSpeeds = new Float32Array(particleCount);
  const particlePhases = new Float32Array(particleCount);

  const goldCol = new THREE.Color(0xf6df9b);
  const turqCol = new THREE.Color(0x72dcd8);
  const whiteCol = new THREE.Color(0xffffff);

  for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.8 + Math.random() * 3.2;
    positions[i * 3] = Math.cos(angle) * radius;
    const y = -0.6 + Math.random() * 3.8;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.3;

    particleBaseY[i] = y;
    particleSpeeds[i] = 0.14 + Math.random() * 0.28;
    particlePhases[i] = Math.random() * Math.PI * 2;

    const choice = i % 3;
    const col = choice === 0 ? goldCol : choice === 1 ? turqCol : whiteCol;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const pGeo = trackGeo(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const pTex = trackTex(
    createGlowTexture(
      'rgba(255, 255, 255, 1)',
      'rgba(255, 245, 215, 0.5)',
      'rgba(114, 220, 216, 0)'
    )
  );
  const pMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.13,
      map: pTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.85,
      sizeAttenuation: true,
    })
  );
  const particles = new THREE.Points(pGeo, pMat);
  root.add(particles);

  return {
    root,
    bodyGroup,
    haloGroup,
    haloOuterRing,
    leftShoulderPivot: leftWing.shoulderPivot,
    leftOuterPivot: leftWing.outerPivot,
    rightShoulderPivot: rightWing.shoulderPivot,
    rightOuterPivot: rightWing.outerPivot,
    feathers,
    glowSprite,
    particles,
    particleBaseY,
    particleSpeeds,
    particlePhases,
    rippleRings,
    disposables,
  };
}

/**
 * Updates smooth, serene wingbeat kinematics, levitation breathing, halo drift,
 * and ascending luminous dust particles (zero allocations per frame).
 */
export function updateAnjoGabriel(rig: AngelRig, elapsed: number, animateWings: boolean): void {
  const t = animateWings ? elapsed : 0.85; // graceful open-wing pose when paused

  // Calm, majestic wingbeat frequency (~0.42 Hz)
  const omega = 2.65;
  const primaryWave = Math.sin(t * omega);
  const secondaryWave = Math.sin(t * omega - 0.65);

  // Inner shoulder sweeps gently forward/backward & subtly lifts/drops
  const shoulderSweepY = primaryWave * 0.36;
  const shoulderFlapZ = Math.cos(t * omega) * 0.14;

  rig.rightShoulderPivot.rotation.y = -0.18 + shoulderSweepY;
  rig.rightShoulderPivot.rotation.z = 0.08 + shoulderFlapZ;

  rig.leftShoulderPivot.rotation.y = 0.18 - shoulderSweepY;
  rig.leftShoulderPivot.rotation.z = -0.08 - shoulderFlapZ;

  // Outer wing pinion lags smoothly behind shoulder for realistic silky articulation
  const outerLagY = secondaryWave * 0.42;
  const outerLagZ = Math.cos(t * omega - 0.72) * 0.18;

  rig.rightOuterPivot.rotation.y = -0.06 + outerLagY;
  rig.rightOuterPivot.rotation.z = -0.05 + outerLagZ;

  rig.leftOuterPivot.rotation.y = 0.06 - outerLagY;
  rig.leftOuterPivot.rotation.z = 0.05 - outerLagZ;

  // Individual feather cascade ripple
  for (let i = 0; i < rig.feathers.length; i++) {
    const f = rig.feathers[i];
    const fWave = Math.sin(t * omega - f.phase);
    const amp = f.row === 'primary' ? 0.095 : f.row === 'secondary' ? 0.065 : 0.035;
    f.pivot.rotation.y = f.baseRotY + f.side * fWave * amp;
    f.pivot.rotation.x = f.baseRotX + Math.cos(t * omega - f.phase) * (amp * 0.55);
  }

  // Synchronized serene levitation lift (body rises gently on the downstroke)
  const hoverY = animateWings ? Math.sin(t * omega - 0.4) * 0.12 + Math.sin(t * 0.9) * 0.05 : 0;
  rig.bodyGroup.position.y = hoverY;
  rig.bodyGroup.rotation.x = animateWings ? Math.sin(t * omega - 0.9) * 0.045 : 0.02;

  // Halo subtle counter-rotation and breath
  rig.haloGroup.position.y = 2.16 + (animateWings ? Math.sin(t * 1.4) * 0.025 : 0);
  rig.haloOuterRing.rotation.z = t * 0.28;

  // Halo volumetric glow softly breathes in sync with wingbeat
  const glowScale = 5.5 + (animateWings ? primaryWave * 0.28 : 0);
  rig.glowSprite.scale.set(glowScale, glowScale * 0.92, 1);

  // Subtle floor ripple expansion
  for (let i = 0; i < rig.rippleRings.length; i++) {
    const ring = rig.rippleRings[i];
    const pulse = animateWings ? 1 + Math.sin(t * 1.3 - i * 1.05) * 0.055 : 1;
    ring.scale.set(pulse, pulse, 1);
  }

  // Ascending luminous particles
  if (animateWings) {
    const attr = rig.particles.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < rig.particleSpeeds.length; i++) {
      const idx = i * 3 + 1;
      const y = ((rig.particleBaseY[i] + elapsed * rig.particleSpeeds[i] + 0.6) % 4.0) - 0.6;
      arr[idx] = y;
      // Gentle horizontal sway
      arr[i * 3] += Math.sin(elapsed * 0.6 + rig.particlePhases[i]) * 0.0008;
    }
    attr.needsUpdate = true;
  }
}

export function disposeAnjoGabriel(rig: AngelRig): void {
  rig.disposables.geometries.forEach((g) => g.dispose());
  rig.disposables.materials.forEach((m) => m.dispose());
  rig.disposables.textures.forEach((t) => t.dispose());
}

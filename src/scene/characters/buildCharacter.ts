import * as THREE from 'three';
import type { CharacterRig, CharacterVariant } from './types';

/**
 * Generates a crisp procedural pink heart emblem CanvasTexture for Leo's white hoodie.
 */
function createHeartEmblemTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, size * 0.52);

  // Cute outline-style vibrant rose-pink heart matching the reference hoodie
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.bezierCurveTo(-18, 30, -58, 2, -58, -28);
  ctx.bezierCurveTo(-58, -56, -24, -64, 0, -34);
  ctx.bezierCurveTo(24, -64, 58, -56, 58, -28);
  ctx.bezierCurveTo(58, 2, 18, 30, 0, 46);
  ctx.closePath();

  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d42e6c';
  ctx.stroke();

  // Subtle soft inner tint
  ctx.fillStyle = 'rgba(212, 46, 108, 0.14)';
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds adorable chibi vinyl-toy 3D characters inspired closely by the user's
 * reference image:
 * - Big round sweet heads, glossy catchlight eyes, rosy round cheeks, tiny button noses
 * - Leo: fluffy dark curly bubble hair, white hoodie with pink heart emblem, drawstrings,
 *   kangaroo pocket, puffy waist hem, black wristband, black cargo pants, chunky white sneakers
 * - Maya: glossy black dome hair with plump puff bangs, twin thick wavy side braids,
 *   pale-pink side ribbon bow, vibrant magenta sweater with cuffs, flared white mini skirt,
 *   bare legs, short white socks, chunky white sneakers
 *
 * Facing: +Z | Left: +X | Right: -X | Foot soles strictly flush at local y = 0
 */
export function buildStylizedCharacter(variant: CharacterVariant): CharacterRig {
  const isFemale = variant === 'female';
  const disposables: { dispose: () => void }[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    disposables.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    disposables.push(mat);
    return mat;
  };

  // Soft plush vinyl-toy PBR palette matching the reference closely
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f0b8a8',
      roughness: 0.68,
      metalness: 0.02,
    }),
  );
  const blushMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e57b88',
      roughness: 0.72,
      transparent: true,
      opacity: 0.62,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isFemale ? '#120f15' : '#1b1416',
      roughness: 0.48,
      metalness: 0.06,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.16,
    }),
  );
  const pupilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b100e',
      roughness: 0.08,
      metalness: 0.1,
    }),
  );
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const mouthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b84266',
      roughness: 0.55,
    }),
  );
  const lashMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0e0b10',
      roughness: 0.5,
    }),
  );
  const whiteFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ece7f2',
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const skirtWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e8e4f5',
      roughness: 0.74,
      metalness: 0.03,
      side: THREE.DoubleSide,
    }),
  );
  const magentaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d42674',
      roughness: 0.7,
      metalness: 0.04,
    }),
  );
  const magentaCuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b91f63',
      roughness: 0.74,
    }),
  );
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e6a8c0',
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const cargoBlackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111018',
      roughness: 0.86,
      metalness: 0.04,
    }),
  );
  const sockWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eceaf2',
      roughness: 0.82,
    }),
  );
  const shoeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ebe8f2',
      roughness: 0.5,
      metalness: 0.04,
    }),
  );
  const soleDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#252130',
      roughness: 0.82,
    }),
  );

  // Cute chunky chibi proportions (exact local y = 0 at bottom of sneaker soles!)
  const hipRestY = isFemale ? 0.58 : 0.6;
  const upperLegLen = isFemale ? 0.21 : 0.22;
  const lowerLegLen = isFemale ? 0.24 : 0.25;
  const ankleToSole = 0.13; // exact height from ankle pivot down to sole bottom
  // Verify: hipRestY - upperLegLen - lowerLegLen - ankleToSole == 0.00!
  const hipX = isFemale ? 0.1 : 0.115;
  const shoulderX = isFemale ? 0.212 : 0.236;
  const upperArmLen = 0.2;
  const foreArmLen = 0.18;

  const root = new THREE.Group();
  root.name = isFemale ? 'Character_Maya' : 'Character_Leo';

  const hips = new THREE.Group();
  hips.name = 'Hips';
  hips.position.set(0, hipRestY, 0);
  root.add(hips);

  // Lower garment anchored to Hips
  if (isFemale) {
    // Crisp flared A-line white mini skirt
    const skirtProfile = [
      new THREE.Vector2(0.0, 0.08),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.24, -0.08),
      new THREE.Vector2(0.32, -0.22),
      new THREE.Vector2(0.33, -0.24),
    ];
    const skirtGeo = trackGeo(new THREE.LatheGeometry(skirtProfile, 28));
    const skirt = new THREE.Mesh(skirtGeo, skirtWhiteMat);
    skirt.position.y = 0.0;
    hips.add(skirt);

    // Subtle soft white underside cap
    const skirtUnder = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.32, 24)),
      skirtWhiteMat,
    );
    skirtUnder.rotation.x = Math.PI / 2;
    skirtUnder.position.y = -0.22;
    hips.add(skirtUnder);
  } else {
    // Chunky black cargo pants pelvis
    const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.215, 0.205, 0.16, 20));
    const pelvis = new THREE.Mesh(pelvisGeo, cargoBlackMat);
    pelvis.scale.set(1.04, 1, 0.88);
    pelvis.position.y = 0.01;
    hips.add(pelvis);
  }

  // SPINE & CHEST (compact plush torso)
  const spine = new THREE.Group();
  spine.name = 'Spine';
  spine.position.set(0, 0.06, 0);
  hips.add(spine);

  const chest = new THREE.Group();
  chest.name = 'Chest';
  chest.position.set(0, 0.04, 0);
  spine.add(chest);

  if (isFemale) {
    // Vibrant magenta-pink rounded sweater torso
    const torsoGeo = trackGeo(new THREE.CapsuleGeometry(0.215, 0.18, 12, 24));
    const torso = new THREE.Mesh(torsoGeo, magentaMat);
    torso.scale.set(1.04, 1.0, 0.9);
    torso.position.y = 0.17;
    chest.add(torso);
  } else {
    // Cozy white pullover hoodie torso
    const hoodieGeo = trackGeo(new THREE.CapsuleGeometry(0.23, 0.22, 12, 24));
    const hoodie = new THREE.Mesh(hoodieGeo, whiteFabricMat);
    hoodie.scale.set(1.05, 1.0, 0.9);
    hoodie.position.y = 0.19;
    chest.add(hoodie);

    // Soft cozy hood collar roll framing Leo's neck
    const collarGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.042, 10, 22));
    const collar = new THREE.Mesh(collarGeo, whiteFabricMat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.scale.set(1.06, 0.94, 0.85);
    collar.position.set(0, 0.375, -0.01);
    chest.add(collar);

    // Subtle ribbed white bottom hem ring (tucked cleanly, never bulky)
    const hemGeo = trackGeo(new THREE.TorusGeometry(0.228, 0.034, 12, 28));
    const hem = new THREE.Mesh(hemGeo, whiteFabricMat);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1.05, 0.91, 0.65);
    hem.position.y = 0.016;
    chest.add(hem);

    // Tucked wide kangaroo pocket pouch seated flush into lower hoodie
    const pocketGeo = trackGeo(new THREE.SphereGeometry(0.135, 18, 12));
    const pocket = new THREE.Mesh(pocketGeo, whiteFabricMat);
    pocket.scale.set(1.18, 0.52, 0.24);
    pocket.position.set(0, 0.088, 0.196);
    chest.add(pocket);

    // Crisp procedural rose-pink heart emblem decal positioned cleanly below drawstring tips
    const heartTex = createHeartEmblemTexture();
    disposables.push(heartTex);
    const heartMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: heartTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const heartPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.142, 0.142)), heartMat);
    heartPlane.position.set(0, 0.2, 0.214);
    chest.add(heartPlane);

    // Cute shorter hoodie drawstrings resting cleanly wide of the heart emblem
    [-0.072, 0.072].forEach((dx) => {
      const string = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.105, 6)),
        sockWhiteMat,
      );
      string.position.set(dx, 0.305, 0.205);
      string.rotation.z = dx > 0 ? 0.06 : -0.06;
      chest.add(string);

      const aglet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.01, 8, 8)),
        sockWhiteMat,
      );
      aglet.position.set(dx + (dx > 0 ? -0.003 : 0.003), 0.252, 0.208);
      chest.add(aglet);
    });
  }

  // NECK & BIG ADORABLE CHIBI HEAD
  const neck = new THREE.Group();
  neck.name = 'Neck';
  neck.position.set(0, isFemale ? 0.37 : 0.41, 0);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.08, 0.09, 12)),
    skinMat,
  );
  neckCyl.position.y = 0.03;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.06, 0);
  neck.add(head);

  const headR = isFemale ? 0.33 : 0.345;
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(headR, 30, 26)), skinMat);
  cranium.scale.set(1.04, 0.96, 0.98);
  cranium.position.y = headR * 0.92;
  head.add(cranium);

  // Tiny cute rounded ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), skinMat);
    ear.scale.set(0.62, 0.9, 0.72);
    ear.position.set(side * (headR * 1.02), headR * 0.88, -0.02);
    head.add(ear);
  });

  // Cute round button nose
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 12, 10)), skinMat);
  nose.scale.set(1.05, 0.92, 1.15);
  nose.position.set(0, headR * 0.84, headR * 0.97);
  head.add(nose);

  // Wide rosy round blush cheeks (signature reference detail!)
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 14, 10)), blushMat);
    blush.scale.set(1.18, 0.68, 0.32);
    blush.position.set(side * 0.165, headR * 0.72, headR * 0.82);
    blush.rotation.y = side * 0.36;
    head.add(blush);
  });

  // Big glossy expressive vinyl-toy eyes + catchlights + Maya's flicked lashes!
  const eyes: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.118, headR * 0.99, headR * 0.84);
    eyeGroup.rotation.y = side * 0.2;

    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 16, 14)), eyeWhiteMat);
    sclera.scale.set(0.88, 1.08, 0.45);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 16, 14)), pupilMat);
    pupil.scale.set(0.88, 1.08, 0.42);
    pupil.position.set(0, -0.004, 0.022);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.016, 10, 10)),
      catchlightMat,
    );
    catchlight.position.set(-0.012, 0.022, 0.044);
    eyeGroup.add(catchlight);

    if (isFemale) {
      // Cute flicked-up eyelashes at outer upper corner matching reference
      const lash1 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.008, 0.036, 4, 6)),
        lashMat,
      );
      lash1.position.set(side * 0.046, 0.056, 0.025);
      lash1.rotation.z = side * -0.58;
      eyeGroup.add(lash1);

      const lash2 = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.006, 0.026, 4, 6)),
        lashMat,
      );
      lash2.position.set(side * 0.028, 0.068, 0.026);
      lash2.rotation.z = side * -0.22;
      eyeGroup.add(lash2);
    }

    head.add(eyeGroup);
    eyes.push(eyeGroup);
  });

  // Sweet tiny U-curved pink smile
  const smileGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.0085, 8, 16, Math.PI * 0.85));
  const smile = new THREE.Mesh(smileGeo, mouthMat);
  smile.position.set(0, headR * 0.63, headR * 0.9);
  smile.rotation.z = Math.PI + Math.PI * 0.075;
  smile.rotation.x = 0.2;
  head.add(smile);

  // SIGNATURE HAIRSTYLES MATCHING REFERENCE EXACTLY
  if (isFemale) {
    // Glossy black crown dome cap
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.07, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat,
    );
    dome.position.set(0, headR * 1.01, -0.02);
    dome.rotation.x = -0.14;
    head.add(dome);

    // Back hair rounding
    const backMass = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.02, 20, 16)),
      hairMat,
    );
    backMass.scale.set(1.0, 0.98, 0.88);
    backMass.position.set(0, headR * 0.84, -0.09);
    head.add(backMass);

    // Smooth blended three-puff curved front bangs tucked snugly into the hairline
    const bangSpecs: [number, number, number, number, number, number][] = [
      [-0.125, headR * 1.44, headR * 0.58, 1.18, 0.66, 0.22],
      [0, headR * 1.49, headR * 0.64, 1.02, 0.62, 0],
      [0.125, headR * 1.44, headR * 0.58, 1.18, 0.66, -0.22],
    ];
    bangSpecs.forEach(([bx, by, bz, sx, sy, rz]) => {
      const puff = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.118, 18, 14)),
        hairMat,
      );
      puff.scale.set(sx, sy, 0.78);
      puff.position.set(bx, by, bz);
      puff.rotation.z = rz;
      head.add(puff);
    });

    // Twin thick wavy black side braids / pigtails hanging down to waist!
    [-1, 1].forEach((side) => {
      const braidTiers: [number, number, number, number][] = [
        [headR * 0.94, headR * 0.72, -0.06, 0.142],
        [headR * 1.03, headR * 0.24, -0.05, 0.15],
        [headR * 1.01, -headR * 0.24, -0.04, 0.142],
        [headR * 0.97, -headR * 0.7, -0.03, 0.125],
        [headR * 0.94, -headR * 1.06, -0.02, 0.088],
      ];
      braidTiers.forEach(([x, y, z, r]) => {
        const lobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 16, 14)), hairMat);
        lobe.scale.set(0.92, 1.38, 0.92);
        lobe.position.set(side * x, y, z);
        head.add(lobe);
      });
    });

    // Adorable pale-pink ribbon bow angled slightly forward so loops pop from front/3-4 views
    const bowGroup = new THREE.Group();
    bowGroup.position.set(headR * 0.99, headR * 1.18, 0.05);
    bowGroup.rotation.set(0.06, 0.98, -0.22);

    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 12, 10)), ribbonMat);
    bowGroup.add(knot);

    [-1, 1].forEach((bs) => {
      const loop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 12)), ribbonMat);
      loop.scale.set(0.58, 1.12, 0.36);
      loop.position.set(0.015, bs * 0.068, 0);
      loop.rotation.z = bs * -0.42;
      bowGroup.add(loop);

      const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.17, 0.012)), ribbonMat);
      tail.position.set(0.03 + bs * 0.016, -0.095, 0.0);
      tail.rotation.z = 0.22 + bs * 0.22;
      bowGroup.add(tail);
    });
    head.add(bowGroup);
  } else {
    // Leo: adorable fluffy dark espresso curly bubble-puff afro/curl crown!
    const baseCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headR * 1.05, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      hairMat,
    );
    baseCap.position.set(0, headR * 1.02, -0.025);
    head.add(baseCap);

    // Rich cluster of plump glossy curl puffs covering crown, front forehead, sides & back
    const curlSpecs: [number, number, number, number][] = [
      // Top crown volume
      [0, headR * 1.98, 0.02, 0.135],
      [-0.14, headR * 1.92, 0.04, 0.125],
      [0.14, headR * 1.92, 0.04, 0.125],
      [-0.08, headR * 1.88, -0.14, 0.13],
      [0.08, headR * 1.88, -0.14, 0.13],
      // Fluffy forehead curls
      [0, headR * 1.68, headR * 0.66, 0.118],
      [-0.16, headR * 1.62, headR * 0.58, 0.118],
      [0.16, headR * 1.62, headR * 0.58, 0.118],
      [-0.29, headR * 1.48, headR * 0.36, 0.115],
      [0.29, headR * 1.48, headR * 0.36, 0.115],
      // Upper front fluff row
      [-0.1, headR * 1.82, headR * 0.38, 0.122],
      [0.1, headR * 1.82, headR * 0.38, 0.122],
      [-0.26, headR * 1.72, headR * 0.16, 0.12],
      [0.26, headR * 1.72, headR * 0.16, 0.12],
      // Side puffs hugging ears
      [-0.35, headR * 1.24, 0.08, 0.112],
      [0.35, headR * 1.24, 0.08, 0.112],
      [-0.34, headR * 1.05, -0.12, 0.115],
      [0.34, headR * 1.05, -0.12, 0.115],
      // Back curl fullness
      [0, headR * 1.54, -headR * 0.68, 0.14],
      [-0.18, headR * 1.42, -headR * 0.62, 0.13],
      [0.18, headR * 1.42, -headR * 0.62, 0.13],
      [0, headR * 1.08, -headR * 0.72, 0.14],
      [-0.18, headR * 1.02, -headR * 0.62, 0.125],
      [0.18, headR * 1.02, -headR * 0.62, 0.125],
    ];
    const sharedCurlGeo = trackGeo(new THREE.SphereGeometry(1, 14, 12));
    curlSpecs.forEach(([x, y, z, r]) => {
      const curl = new THREE.Mesh(sharedCurlGeo, hairMat);
      curl.position.set(x, y, z);
      curl.scale.setScalar(r);
      head.add(curl);
    });
  }

  // CUTE STUBBY ROUNDED ARMS (Left = +X, Right = -X)
  const buildArm = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const armMat = isFemale ? magentaMat : whiteFabricMat;

    const upper = new THREE.Group();
    upper.name = isLeft ? 'LeftUpperArm' : 'RightUpperArm';
    upper.position.set(side * shoulderX, isFemale ? 0.225 : 0.24, 0);
    chest.add(upper);

    const shoulderCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.082, 16, 12)),
      armMat,
    );
    shoulderCap.scale.set(1.04, 0.92, 0.96);
    upper.add(shoulderCap);

    const upperMesh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.072, upperArmLen - 0.08, 8, 14)),
      armMat,
    );
    upperMesh.position.y = -upperArmLen * 0.5;
    upper.add(upperMesh);

    const fore = new THREE.Group();
    fore.name = isLeft ? 'LeftForeArm' : 'RightForeArm';
    fore.position.set(0, -upperArmLen, 0);
    upper.add(fore);

    const foreMesh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.068, foreArmLen - 0.08, 8, 14)),
      armMat,
    );
    foreMesh.position.y = -foreArmLen * 0.5;
    fore.add(foreMesh);

    // Cute wrist cuff for Maya or sleek black wristband/watch for Leo!
    if (isFemale) {
      const cuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.066, 0.018, 8, 18)),
        magentaCuffMat,
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -foreArmLen + 0.025;
      fore.add(cuff);
    } else if (!isLeft) {
      // Sleek black watch band on Leo's right outer wrist
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.044, 14)),
        cargoBlackMat,
      );
      band.position.y = -foreArmLen + 0.032;
      fore.add(band);
    }

    const hand = new THREE.Group();
    hand.name = isLeft ? 'LeftHand' : 'RightHand';
    hand.position.set(0, -foreArmLen - 0.02, 0);
    fore.add(hand);

    // Sweet rounded chibi spherical mitten hand
    const handSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.062, 14, 12)),
      skinMat,
    );
    handSphere.position.y = -0.02;
    hand.add(handSphere);

    return { upper, fore, hand };
  };

  const leftArm = buildArm(true);
  const rightArm = buildArm(false);

  // CUTE CHUNKY LEGS + SOCKS + ROUNDED WHITE SNEAKERS (sole strictly at local y = 0!)
  const buildLeg = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const legMat = isFemale ? skinMat : cargoBlackMat;

    const upper = new THREE.Group();
    upper.name = isLeft ? 'LeftUpperLeg' : 'RightUpperLeg';
    upper.position.set(side * hipX, 0, 0);
    hips.add(upper);

    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isFemale ? 0.068 : 0.095, isFemale ? 0.064 : 0.092, upperLegLen, 14)),
      legMat,
    );
    thigh.position.y = -upperLegLen * 0.5;
    upper.add(thigh);

    // Cute cargo side pockets on Leo's black pants!
    if (!isFemale) {
      const pocket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.055, 0.14, 0.115)),
        cargoBlackMat,
      );
      pocket.position.set(side * 0.105, -upperLegLen * 0.58, 0.0);
      upper.add(pocket);
    }

    const lower = new THREE.Group();
    lower.name = isLeft ? 'LeftLowerLeg' : 'RightLowerLeg';
    lower.position.set(0, -upperLegLen, 0);
    upper.add(lower);

    const calf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isFemale ? 0.064 : 0.092, isFemale ? 0.062 : 0.088, lowerLegLen, 14)),
      legMat,
    );
    calf.position.y = -lowerLegLen * 0.5;
    lower.add(calf);

    const foot = new THREE.Group();
    foot.name = isLeft ? 'LeftFoot' : 'RightFoot';
    foot.position.set(0, -lowerLegLen, 0);
    lower.add(foot);

    // Short white ankle sock peeking above Maya's chunky sneaker
    if (isFemale) {
      const sock = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.072, 0.076, 0.085, 14)),
        sockWhiteMat,
      );
      sock.position.y = 0.015;
      foot.add(sock);
    }

    // Chunky adorable rounded white vinyl-toy sneaker (bottom sole at exact y = -ankleToSole)
    const soleRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.112, 0.118, 0.032, 18)),
      soleDarkMat,
    );
    soleRim.scale.set(0.95, 1, 1.32);
    soleRim.position.set(0, -ankleToSole + 0.016, 0.048);
    foot.add(soleRim);

    const midsole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.106, 0.112, 0.036, 18)),
      shoeWhiteMat,
    );
    midsole.scale.set(0.95, 1, 1.3);
    midsole.position.set(0, -ankleToSole + 0.044, 0.048);
    foot.add(midsole);

    const shoeDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.105, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      shoeWhiteMat,
    );
    shoeDome.scale.set(0.95, 0.88, 1.32);
    shoeDome.position.set(0, -ankleToSole + 0.045, 0.052);
    foot.add(shoeDome);

    return { upper, lower, foot };
  };

  const leftLeg = buildLeg(true);
  const rightLeg = buildLeg(false);

  // Scale slightly so total height stays iconic (~1.85 Leo / ~1.72 Maya) in the plaza
  root.scale.setScalar(isFemale ? 1.18 : 1.24);

  return {
    root,
    hips,
    spine,
    chest,
    neck,
    head,
    leftUpperArm: leftArm.upper,
    leftForeArm: leftArm.fore,
    leftHand: leftArm.hand,
    rightUpperArm: rightArm.upper,
    rightForeArm: rightArm.fore,
    rightHand: rightArm.hand,
    leftUpperLeg: leftLeg.upper,
    leftLowerLeg: leftLeg.lower,
    leftFoot: leftLeg.foot,
    rightUpperLeg: rightLeg.upper,
    rightLowerLeg: rightLeg.lower,
    rightFoot: rightLeg.foot,
    eyes,
    hipRestY,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

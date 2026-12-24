"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function useFabricMaterial(colorHex, garmentType) {
  return useMemo(() => {
    const isLeatherOrMetal = garmentType === "bag" || garmentType === "belt" || garmentType === "accessory";
    const isDenim = garmentType === "jacket" || garmentType === "pants";
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex || "#991b1b"),
      roughness: isLeatherOrMetal ? 0.35 : isDenim ? 0.82 : 0.76,
      metalness: garmentType === "accessory" ? 0.25 : 0.02,
      sheen: isLeatherOrMetal ? 0.2 : 0.75,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color("#ffffff"),
      clearcoat: garmentType === "accessory" ? 0.6 : 0.0,
    });
  }, [colorHex, garmentType]);
}

/**
 * Creates a smooth, tailored 3D torso geometry with natural shoulder slope,
 * chest fullness, waist taper, and rounded edges (no boxy corners).
 */
function createTailoredTorsoGeometry(width = 0.96, height = 1.05, depth = 0.34, isCropped = false) {
  const h = isCropped ? height * 0.82 : height;
  const halfW = width / 2;
  const halfH = h / 2;

  const shape = new THREE.Shape();
  // Start at bottom-left hem
  shape.moveTo(-halfW * 0.92, -halfH);
  // Bottom hem (subtle natural curve)
  shape.quadraticCurveTo(0, -halfH - 0.03, halfW * 0.92, -halfH);
  // Right side seam up to underarm
  shape.bezierCurveTo(halfW * 0.94, -halfH * 0.3, halfW * 0.98, halfH * 0.35, halfW, halfH * 0.72);
  // Right shoulder slope to neckline
  shape.quadraticCurveTo(halfW * 0.85, halfH * 0.96, halfW * 0.38, halfH);
  // Curved crew neckline dip
  shape.quadraticCurveTo(0, halfH - 0.16, -halfW * 0.38, halfH);
  // Left shoulder slope
  shape.quadraticCurveTo(-halfW * 0.85, halfH * 0.96, -halfW, halfH * 0.72);
  // Left side seam down to hem
  shape.bezierCurveTo(-halfW * 0.98, halfH * 0.35, -halfW * 0.94, -halfH * 0.3, -halfW * 0.92, -halfH);

  const extrudeSettings = {
    depth: depth * 0.55,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 2,
    bevelSize: depth * 0.24,
    bevelThickness: depth * 0.24,
    curveSegments: 24,
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();
  return geo;
}

/**
 * Creates a smooth, naturally draped sleeve using TubeGeometry along a curved path.
 */
function createDrapedSleeveGeometry(side = -1, isShort = false) {
  const s = side; // -1 for left, 1 for right
  const points = isShort
    ? [
        new THREE.Vector3(s * 0.42, 0.28, 0),
        new THREE.Vector3(s * 0.62, 0.18, 0.01),
        new THREE.Vector3(s * 0.76, 0.04, 0.02),
      ]
    : [
        new THREE.Vector3(s * 0.42, 0.28, 0),
        new THREE.Vector3(s * 0.64, 0.12, 0.02),
        new THREE.Vector3(s * 0.78, -0.18, 0.03),
        new THREE.Vector3(s * 0.88, -0.46, 0.04),
      ];

  const curve = new THREE.CatmullRomCurve3(points);
  const radius = isShort ? 0.145 : 0.135;
  return new THREE.TubeGeometry(curve, 24, radius, 20, false);
}

/**
 * 3D Daisy appliqué motif for the sweatshirt sleeves.
 */
function DaisyApplique({ position, rotation, scale = 1 }) {
  const petalAngles = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Golden-yellow center */}
      <mesh>
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      {/* White petals */}
      {petalAngles.map((angle, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(angle) * 0.036, Math.sin(angle) * 0.036, -0.002]}
          rotation={[0, 0, angle]}
        >
          <capsuleGeometry args={[0.011, 0.02, 4, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function GarmentMesh({ garmentType, colorHex, autoRotate, isInteracting, pointerOffset }) {
  const groupRef = useRef(null);
  const material = useFabricMaterial(colorHex, garmentType);
  const accentMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#d4d4d8"),
        roughness: 0.3,
        metalness: 0.7,
      }),
    []
  );

  const torsoGeo = useMemo(() => {
    const isCropped = garmentType === "sweatshirt";
    return createTailoredTorsoGeometry(0.96, 1.08, 0.32, isCropped);
  }, [garmentType]);

  const leftSleeveGeo = useMemo(() => {
    const isShort = garmentType === "tee";
    return createDrapedSleeveGeometry(-1, isShort);
  }, [garmentType]);

  const rightSleeveGeo = useMemo(() => {
    const isShort = garmentType === "tee";
    return createDrapedSleeveGeometry(1, isShort);
  }, [garmentType]);

  useEffect(() => {
    return () => {
      material.dispose();
      accentMaterial.dispose();
      torsoGeo.dispose();
      leftSleeveGeo.dispose();
      rightSleeveGeo.dispose();
    };
  }, [material, accentMaterial, torsoGeo, leftSleeveGeo, rightSleeveGeo]);

  // Smooth auto-rotation (oscillating left-to-right & right-to-left + 360° feel) & floating
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();

    // Subtle floating
    groupRef.current.position.y = Math.sin(t * 1.4) * 0.045;

    // Subtle pointer parallax tilt
    const targetTiltX = (pointerOffset?.y || 0) * 0.12;
    const targetTiltZ = -(pointerOffset?.x || 0) * 0.08;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetTiltX, 0.06);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetTiltZ, 0.06);

    if (autoRotate && !isInteracting) {
      // Smoothly sweep left-to-right and right-to-left with gentle 360° drift
      groupRef.current.rotation.y += delta * 0.45 * Math.sin(t * 0.35 + 0.8);
    }
  });

  const renderGarment = () => {
    switch (garmentType) {
      case "tee":
      case "shirt":
      case "sweatshirt":
      case "hoodie":
      case "jacket": {
        const isTee = garmentType === "tee";
        const isSweatshirt = garmentType === "sweatshirt";
        const isHoodie = garmentType === "hoodie";
        const isJacket = garmentType === "jacket";
        const daisyPositions = [
          { y: 0.08, x: 0.69, rot: 0.38 },
          { y: -0.05, x: 0.74, rot: 0.34 },
          { y: -0.18, x: 0.79, rot: 0.30 },
          { y: -0.31, x: 0.84, rot: 0.26 },
          { y: -0.43, x: 0.88, rot: 0.22 },
        ];
        return (
          <group position={[0, isSweatshirt ? 0.08 : 0.02, 0]}>
            {/* Tailored Contoured Torso */}
            <mesh geometry={torsoGeo} material={material} castShadow receiveShadow position={[0, 0.02, 0]} />

            {/* Ribbed Bottom Hem */}
            <mesh material={material} castShadow position={[0, isSweatshirt ? -0.44 : -0.54, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.45, 0.44, 0.08, 32]} />
            </mesh>

            {/* Smooth Draped Sleeves */}
            <mesh geometry={leftSleeveGeo} material={material} castShadow receiveShadow />
            <mesh geometry={rightSleeveGeo} material={material} castShadow receiveShadow />

            {/* Ribbed Wrist Cuffs for Long-Sleeve Tops */}
            {!isTee && (
              <>
                <mesh material={material} castShadow position={[-0.89, -0.51, 0.04]} rotation={[0, 0, -0.25]}>
                  <cylinderGeometry args={[0.115, 0.105, 0.11, 24]} />
                </mesh>
                <mesh material={material} castShadow position={[0.89, -0.51, 0.04]} rotation={[0, 0, 0.25]}>
                  <cylinderGeometry args={[0.115, 0.105, 0.11, 24]} />
                </mesh>
              </>
            )}

            {/* Signature Daisy Sleeve Appliqués for Sweatshirt */}
            {isSweatshirt &&
              daisyPositions.map((d, idx) => (
                <group key={idx}>
                  <DaisyApplique
                    position={[-d.x - 0.11, d.y, 0.04]}
                    rotation={[0, -Math.PI / 2, d.rot]}
                    scale={0.95}
                  />
                  <DaisyApplique
                    position={[d.x + 0.11, d.y, 0.04]}
                    rotation={[0, Math.PI / 2, -d.rot]}
                    scale={0.95}
                  />
                </group>
              ))}

            {/* Ribbed Crew Collar */}
            <mesh material={material} castShadow position={[0, isSweatshirt ? 0.49 : 0.56, 0.01]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
              <torusGeometry args={[0.21, 0.042, 16, 36]} />
            </mesh>
            {/* Inner Neck Lining */}
            <mesh position={[0, isSweatshirt ? 0.47 : 0.54, -0.02]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
              <torusGeometry args={[0.185, 0.018, 12, 32]} />
              <meshStandardMaterial color="#f5f5f4" roughness={0.8} />
            </mesh>

            {/* Hood for Hoodie */}
            {isHoodie && (
              <mesh material={material} castShadow position={[0, 0.72, -0.08]}>
                <sphereGeometry args={[0.29, 28, 24, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
              </mesh>
            )}

            {/* Zipper / Placket for Jacket & Shirt */}
            {(isJacket || garmentType === "shirt") && (
              <mesh material={accentMaterial} position={[0, 0.02, 0.18]}>
                <boxGeometry args={[0.022, 0.96, 0.015]} />
              </mesh>
            )}
          </group>
        );
      }
      case "pants":
        return (
          <group>
            {/* Waistband */}
            <mesh material={material} castShadow position={[0, 0.62, 0]}>
              <boxGeometry args={[0.82, 0.14, 0.3]} />
            </mesh>
            {/* Left Leg */}
            <mesh material={material} castShadow position={[-0.22, -0.15, 0]} rotation={[0, 0, -0.03]}>
              <cylinderGeometry args={[0.19, 0.17, 1.45, 24]} />
            </mesh>
            {/* Right Leg */}
            <mesh material={material} castShadow position={[0.22, -0.15, 0]} rotation={[0, 0, 0.03]}>
              <cylinderGeometry args={[0.19, 0.17, 1.45, 24]} />
            </mesh>
            {/* Button */}
            <mesh material={accentMaterial} position={[0, 0.62, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.02, 16]} />
            </mesh>
          </group>
        );
      case "dress":
        return (
          <group>
            {/* Bodice */}
            <mesh material={material} castShadow position={[0, 0.38, 0]}>
              <cylinderGeometry args={[0.32, 0.28, 0.65, 24]} />
            </mesh>
            {/* Flared Skirt */}
            <mesh material={material} castShadow position={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.28, 0.56, 0.95, 28]} />
            </mesh>
            {/* Straps */}
            <mesh material={material} position={[-0.18, 0.78, 0]}>
              <boxGeometry args={[0.03, 0.22, 0.04]} />
            </mesh>
            <mesh material={material} position={[0.18, 0.78, 0]}>
              <boxGeometry args={[0.03, 0.22, 0.04]} />
            </mesh>
          </group>
        );
      case "cap":
        return (
          <group position={[0, -0.1, 0]}>
            <mesh material={material} castShadow>
              <sphereGeometry args={[0.52, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            </mesh>
            <mesh material={material} castShadow position={[0, 0.02, 0.45]} rotation={[0.12, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.45, 0.04, 24, 1, false, -Math.PI * 0.4, Math.PI * 0.8]} />
            </mesh>
          </group>
        );
      case "bag":
        return (
          <group>
            <mesh material={material} castShadow position={[0, -0.1, 0]}>
              <boxGeometry args={[0.85, 0.68, 0.28]} />
            </mesh>
            <mesh material={accentMaterial} position={[0, 0.05, 0.15]}>
              <boxGeometry args={[0.18, 0.08, 0.02]} />
            </mesh>
            <mesh material={material} position={[0, 0.25, 0]}>
              <torusGeometry args={[0.38, 0.035, 12, 32, Math.PI]} />
            </mesh>
          </group>
        );
      case "sneaker":
        return (
          <group rotation={[0, -0.4, 0]}>
            <mesh material={accentMaterial} castShadow position={[0, -0.22, 0]}>
              <boxGeometry args={[1.15, 0.18, 0.46]} />
            </mesh>
            <mesh material={material} castShadow position={[-0.08, 0.05, 0]}>
              <boxGeometry args={[0.92, 0.38, 0.42]} />
            </mesh>
          </group>
        );
      case "belt":
        return (
          <group>
            <mesh material={material} castShadow rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.55, 0.06, 16, 48]} />
            </mesh>
            <mesh material={accentMaterial} position={[0, 0, 0.56]}>
              <boxGeometry args={[0.22, 0.16, 0.04]} />
            </mesh>
          </group>
        );
      default:
        // Sunglasses / accessory
        return (
          <group>
            <mesh material={material} castShadow position={[-0.28, 0, 0]}>
              <boxGeometry args={[0.42, 0.24, 0.06]} />
            </mesh>
            <mesh material={material} castShadow position={[0.28, 0, 0]}>
              <boxGeometry args={[0.42, 0.24, 0.06]} />
            </mesh>
            <mesh material={accentMaterial} position={[0, 0.04, 0]}>
              <boxGeometry args={[0.16, 0.04, 0.05]} />
            </mesh>
          </group>
        );
    }
  };

  return <group ref={groupRef}>{renderGarment()}</group>;
}

export default function Product3DViewer({
  garmentType,
  colorHex,
  fallbackImage,
  productName,
  autoRotate = true,
  pointerOffset = { x: 0, y: 0 },
}) {
  const [webglSupported, setWebglSupported] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleStart = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    setIsInteracting(true);
  };

  const handleEnd = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setIsInteracting(false);
    }, 1800);
  };

  if (!webglSupported) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <img
          src={fallbackImage}
          alt={productName}
          className="max-h-[70%] w-auto object-contain drop-shadow-2xl"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full cursor-grab active:cursor-grabbing touch-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.15, 3.1], fov: 40 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: false }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 5]} intensity={1.1} castShadow />
        <directionalLight position={[-4, 2, -4]} intensity={0.45} />
        <Suspense fallback={null}>
          <GarmentMesh
            garmentType={garmentType}
            colorHex={colorHex}
            autoRotate={autoRotate}
            isInteracting={isInteracting}
            pointerOffset={pointerOffset}
          />
          <ContactShadows
            position={[0, -1.05, 0]}
            opacity={0.28}
            scale={4.5}
            blur={2.4}
            far={2.5}
          />
          <Environment preset="studio" />
        </Suspense>
        <OrbitControls
          enableZoom={true}
          minDistance={2.0}
          maxDistance={4.8}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          onStart={handleStart}
          onEnd={handleEnd}
        />
      </Canvas>
    </div>
  );
}

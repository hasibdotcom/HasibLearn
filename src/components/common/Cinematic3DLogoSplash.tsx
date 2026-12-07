import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'motion/react';

interface Cinematic3DLogoSplashProps {
  onComplete: () => void;
  targetDurationMs?: number; // 9000ms (9.0s target duration, strictly inside 8–10s range)
}

export const Cinematic3DLogoSplash: React.FC<Cinematic3DLogoSplashProps> = ({
  onComplete,
  targetDurationMs = 9000,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isExiting, setIsExiting] = useState(false);
  const [showTypography, setShowTypography] = useState(false);
  const [showTagline, setShowTagline] = useState(false);

  useEffect(() => {
    // Accessibility: instantly complete if user explicitly turned on in-app reduced motion
    const prefersReducedMotion =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('hl-reduce-motion');

    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let aspect = width / height;

    // 1. Scene & Depth Fog matching Login/Signup Master Dark Canvas (#05090C)
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05090c, 0.024);

    // Camera setup with safe 34° FOV for true perspective without wide-angle distortion
    const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 100);

    // Mathematically Guaranteed Non-Clipping Safe Camera Distance
    const computeSafeCameraZ = (asp: number) => {
      const radius = 2.0;
      const vFovRad = (34 * Math.PI) / 180;
      const reqZVertical = (radius / Math.tan(vFovRad / 2)) * 1.55;
      const reqZHorizontal = (radius / (Math.tan(vFovRad / 2) * Math.min(asp, 1.0))) * 1.55;
      return Math.max(reqZVertical, reqZHorizontal, 18.2);
    };

    const initialZ = computeSafeCameraZ(aspect);
    camera.position.set(0, 0, initialZ);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      container.appendChild(renderer.domElement);
    } catch (e) {
      console.warn('WebGL initialization fallback notice:', e);
    }

    // 2. Studio Lighting Rig (Subtle Emerald & Teal Ambient Palette)
    const ambientLight = new THREE.AmbientLight(0x0a261f, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(6, 8, 9);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x10b981, 1.8);
    fillLight.position.set(-7, -4, 7);
    scene.add(fillLight);

    // Scene 2 & 3: Center Light Formation & Glow Aura
    const centerFormationLight = new THREE.PointLight(0x2dd4bf, 0.1, 18);
    centerFormationLight.position.set(0, 0, 1.2);
    scene.add(centerFormationLight);

    // Scene 3: Elegant Teal Light Sweep
    const tealSweepLight = new THREE.PointLight(0x2dd4bf, 0.1, 22);
    tealSweepLight.position.set(-8, 1, 3.5);
    scene.add(tealSweepLight);

    // 3. Materials Library: Exact Reference Logo Materials
    const cardMaterial = new THREE.MeshStandardMaterial({
      color: 0x091316,
      roughness: 0.22,
      metalness: 0.72,
    });

    const cardBevelMaterial = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      roughness: 0.16,
      metalness: 0.85,
      emissive: 0x10b981,
      emissiveIntensity: 0.35,
    });

    // Reference Outer Frame Material (Thick White/Silver Continuous Frame)
    const bookOuterFrameMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.15,
      metalness: 0.35,
      emissive: 0x0f2b23,
      emissiveIntensity: 0.12,
    });

    // Reference Left Page Material (Pristine White with Soft Pearl Shading)
    const leftPageMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.25,
      emissive: 0x081f18,
      emissiveIntensity: 0.1,
    });

    // Reference Right Page Material
    const rightPageMaterial = new THREE.MeshStandardMaterial({
      color: 0xfcfdfd,
      roughness: 0.2,
      metalness: 0.25,
      emissive: 0x081f18,
      emissiveIntensity: 0.1,
    });

    // Underleaf Depth Layers (Lower Folios at bottom corners)
    const underleafMaterial = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.35,
      emissive: 0x0d392e,
      emissiveIntensity: 0.15,
    });

    // Scene 3: Elegant Emerald Light Wave Material (Outward Expanding Ring)
    const waveRingMaterial = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    // 4. Procedural 3D Mesh Construction: Exact Reference Logo
    const logoGroup = new THREE.Group();
    scene.add(logoGroup);

    // Responsive scaling with safe zero-clipping margins
    const isPortrait = aspect < 1.0;
    const baseScale = isPortrait ? 0.54 : 0.72;
    logoGroup.scale.set(baseScale, baseScale, baseScale);
    logoGroup.position.set(0, isPortrait ? 0.7 : 0.8, 0);

    // A. Base Squircle Plate (Dimensions: 4.8 x 4.8 units, cSize = 2.4)
    const cardShape = new THREE.Shape();
    const cSize = 2.4;
    const cRadius = 0.65;
    cardShape.moveTo(-cSize + cRadius, -cSize);
    cardShape.lineTo(cSize - cRadius, -cSize);
    cardShape.quadraticCurveTo(cSize, -cSize, cSize, -cSize + cRadius);
    cardShape.lineTo(cSize, cSize - cRadius);
    cardShape.quadraticCurveTo(cSize, cSize, cSize - cRadius, cSize);
    cardShape.lineTo(-cSize + cRadius, cSize);
    cardShape.quadraticCurveTo(-cSize, cSize, -cSize, cSize - cRadius);
    cardShape.lineTo(-cSize, -cSize + cRadius);
    cardShape.quadraticCurveTo(-cSize, -cSize, -cSize + cRadius, -cSize);

    const cardGeom = new THREE.ExtrudeGeometry(cardShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.06,
    });
    cardGeom.center();
    const cardMesh = new THREE.Mesh(cardGeom, cardMaterial);
    cardMesh.position.z = -0.22;
    logoGroup.add(cardMesh);

    // Squircle Bevel Rim Ring
    const rimGeom = new THREE.RingGeometry(2.46, 2.55, 64);
    const rimMesh = new THREE.Mesh(rimGeom, cardBevelMaterial);
    rimMesh.position.z = 0.12;
    logoGroup.add(rimMesh);

    // Scene 3: Elegant Emerald Light Wave Mesh (Behind book, on face of card)
    const waveGeom = new THREE.RingGeometry(0.6, 0.72, 64);
    const waveMesh = new THREE.Mesh(waveGeom, waveRingMaterial);
    waveMesh.position.z = -0.04;
    logoGroup.add(waveMesh);

    // B. Exact Reference Outer Book Frame (Continuous Thick White Contour with Bottom Notch & Top Valley)
    const outerContourShape = new THREE.Shape();
    // Outer Path
    outerContourShape.moveTo(0, -1.35); // Bottom center notch
    outerContourShape.bezierCurveTo(-0.55, -0.95, -1.3, -0.85, -1.82, -0.72);
    outerContourShape.lineTo(-1.82, 0.62);
    outerContourShape.bezierCurveTo(-1.82, 1.05, -1.35, 1.35, -0.85, 1.35);
    outerContourShape.bezierCurveTo(-0.45, 1.35, -0.15, 1.15, 0, 0.85); // Top center valley
    outerContourShape.bezierCurveTo(0.15, 1.15, 0.45, 1.35, 0.85, 1.35);
    outerContourShape.bezierCurveTo(1.35, 1.35, 1.82, 1.05, 1.82, 0.62);
    outerContourShape.lineTo(1.82, -0.72);
    outerContourShape.bezierCurveTo(1.3, -0.85, 0.55, -0.95, 0, -1.35);
    outerContourShape.closePath();

    // Inner Cutout
    const innerHole = new THREE.Path();
    innerHole.moveTo(0, -1.05);
    innerHole.bezierCurveTo(-0.48, -0.72, -1.15, -0.62, -1.6, -0.5);
    innerHole.lineTo(-1.6, 0.52);
    innerHole.bezierCurveTo(-1.6, 0.88, -1.22, 1.12, -0.85, 1.12);
    innerHole.bezierCurveTo(-0.45, 1.12, -0.15, 0.95, 0, 0.68);
    innerHole.bezierCurveTo(0.15, 0.95, 0.45, 1.12, 0.85, 1.12);
    innerHole.bezierCurveTo(1.22, 1.12, 1.6, 0.88, 1.6, 0.52);
    innerHole.lineTo(1.6, -0.5);
    innerHole.bezierCurveTo(1.15, -0.62, 0.48, -0.72, 0, -1.05);
    innerHole.closePath();
    outerContourShape.holes.push(innerHole);

    const outerBookGeom = new THREE.ExtrudeGeometry(outerContourShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    const outerBookMesh = new THREE.Mesh(outerBookGeom, bookOuterFrameMaterial);
    outerBookMesh.position.set(0, -0.1, 0.04);
    logoGroup.add(outerBookMesh);

    // C. The Book's Two Pages (Left & Right Folio Groups hinged at the center spine)
    const leftPagePivot = new THREE.Group();
    const rightPagePivot = new THREE.Group();
    logoGroup.add(leftPagePivot);
    logoGroup.add(rightPagePivot);

    // Left Page Geometry (Exact Reference Folio Shape)
    const leftPageShape = new THREE.Shape();
    leftPageShape.moveTo(0, 0.58);
    leftPageShape.bezierCurveTo(-0.35, 0.9, -0.75, 1.0, -1.35, 0.88);
    leftPageShape.lineTo(-1.35, -0.32);
    leftPageShape.bezierCurveTo(-0.85, -0.42, -0.45, -0.62, 0, -0.92);
    leftPageShape.closePath();

    const leftPageGeom = new THREE.ExtrudeGeometry(leftPageShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    const leftPageMesh = new THREE.Mesh(leftPageGeom, leftPageMaterial);
    leftPageMesh.position.set(-0.06, -0.1, 0.12);
    leftPagePivot.add(leftPageMesh);

    // Left Underleaf Depth Layer (bottom outer corner)
    const leftUnderShape = new THREE.Shape();
    leftUnderShape.moveTo(0, -0.92);
    leftUnderShape.bezierCurveTo(-0.45, -0.62, -0.85, -0.42, -1.35, -0.32);
    leftUnderShape.lineTo(-1.38, -0.46);
    leftUnderShape.bezierCurveTo(-0.9, -0.56, -0.48, -0.76, 0, -1.02);
    leftUnderShape.closePath();

    const leftUnderGeom = new THREE.ExtrudeGeometry(leftUnderShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    const leftUnderMesh = new THREE.Mesh(leftUnderGeom, underleafMaterial);
    leftUnderMesh.position.set(-0.06, -0.1, 0.06);
    leftPagePivot.add(leftUnderMesh);

    // Right Page Geometry (Symmetrical Exact Reference Folio)
    const rightPageShape = new THREE.Shape();
    rightPageShape.moveTo(0, 0.58);
    rightPageShape.bezierCurveTo(0.35, 0.9, 0.75, 1.0, 1.35, 0.88);
    rightPageShape.lineTo(1.35, -0.32);
    rightPageShape.bezierCurveTo(0.85, -0.42, 0.45, -0.62, 0, -0.92);
    rightPageShape.closePath();

    const rightPageGeom = new THREE.ExtrudeGeometry(rightPageShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    const rightPageMesh = new THREE.Mesh(rightPageGeom, rightPageMaterial);
    rightPageMesh.position.set(0.06, -0.1, 0.12);
    rightPagePivot.add(rightPageMesh);

    // Right Underleaf Depth Layer
    const rightUnderShape = new THREE.Shape();
    rightUnderShape.moveTo(0, -0.92);
    rightUnderShape.bezierCurveTo(0.45, -0.62, 0.85, -0.42, 1.35, -0.32);
    rightUnderShape.lineTo(1.38, -0.46);
    rightUnderShape.bezierCurveTo(0.9, -0.56, 0.48, -0.76, 0, -1.02);
    rightUnderShape.closePath();

    const rightUnderGeom = new THREE.ExtrudeGeometry(rightUnderShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    });
    const rightUnderMesh = new THREE.Mesh(rightUnderGeom, underleafMaterial);
    rightUnderMesh.position.set(0.06, -0.1, 0.06);
    rightPagePivot.add(rightUnderMesh);

    // 5. Converging Inward Starlight Particle Field (Scene 1)
    const particleCount = 80;
    const particleGeom = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities: { x: number; y: number; z: number }[] = [];

    for (let i = 0; i < particleCount; i++) {
      // Particles start around the outer perimeter of the space
      const angle = Math.random() * Math.PI * 2;
      const dist = 7.0 + Math.random() * 8.0;
      particlePositions[i * 3] = Math.cos(angle) * dist;
      particlePositions[i * 3 + 1] = Math.sin(angle) * dist;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 6.0;

      particleVelocities.push({
        x: -Math.cos(angle) * 0.012,
        y: -Math.sin(angle) * 0.012,
        z: (Math.random() - 0.5) * 0.004,
      });
    }
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x34d399,
      size: 0.065,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const particleField = new THREE.Points(particleGeom, particleMat);
    scene.add(particleField);

    // 6. EXACT 4-SCENE CINEMATIC ANIMATION SEQUENCE (Total 9.0s)
    let animationFrameId: number;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsedMs = currentTime - startTime;
      const progress = Math.min(elapsedMs / targetDurationMs, 1.0);

      // --- SCENE 1 – Cinematic Introduction (0.0s – 2.0s / 0% – 22.2%) ---
      // Deep dark background, subtle emerald/teal ambient lighting, particles drifting inwards
      if (progress < 0.222) {
        const p1 = progress / 0.222;

        cardMesh.position.z = -1.2 + p1 * 1.0;
        cardMesh.scale.setScalar(0.75 + p1 * 0.25);
        cardMaterial.opacity = p1;

        // Pages are initially closed in the center
        leftPagePivot.rotation.y = 1.15;
        rightPagePivot.rotation.y = -1.15;
        outerBookMesh.scale.setScalar(0.75 + p1 * 0.25);

        centerFormationLight.intensity = 0.05 + p1 * 0.4;
        tealSweepLight.intensity = 0.05;
        waveRingMaterial.opacity = 0;
      }
      // --- SCENE 2 – Logo Reveal & 3D Book Opening (2.0s – 4.5s / 22.2% – 50.0%) ---
      // Premium light formation in center; book pages gracefully swing open with realistic 3D motion
      else if (progress < 0.50) {
        const p2 = (progress - 0.222) / 0.278;
        // Smooth cubic ease-out for realistic page movement
        const ease2 = 1 - Math.pow(1 - p2, 3);

        cardMesh.position.z = -0.22;
        cardMesh.scale.setScalar(1.0);

        // Center light formation expands
        centerFormationLight.intensity = 0.45 + ease2 * 2.8;
        centerFormationLight.color.setHex(0x2dd4bf);

        // 3D Pages open gracefully from 1.15 rad to 0 rad (fully open)
        leftPagePivot.rotation.y = 1.15 * (1 - ease2);
        rightPagePivot.rotation.y = -1.15 * (1 - ease2);

        // Natural soft perspective tilt while opening
        logoGroup.rotation.y = Math.sin(p2 * Math.PI) * 0.07;
        logoGroup.rotation.x = Math.sin(p2 * Math.PI) * -0.03;
      }
      // --- SCENE 3 – Premium Visual Effect (4.5s – 6.5s / 50.0% – 72.2%) ---
      // Elegant Emerald Light Wave expands outward + Teal Light Sweep across pages
      else if (progress < 0.722) {
        const p3 = (progress - 0.50) / 0.222;

        leftPagePivot.rotation.y = 0;
        rightPagePivot.rotation.y = 0;
        logoGroup.rotation.y = THREE.MathUtils.lerp(logoGroup.rotation.y, 0, 0.12);
        logoGroup.rotation.x = THREE.MathUtils.lerp(logoGroup.rotation.x, 0, 0.12);

        // A. Elegant Emerald Light Wave (expands outward from behind the logo)
        const waveProgress = p3;
        waveMesh.scale.setScalar(1.0 + waveProgress * 2.4);
        waveRingMaterial.opacity = Math.sin(waveProgress * Math.PI) * 0.45;

        // B. Beautiful Teal Light Sweep gliding across the open pages from left to right
        const sweepX = -4.5 + p3 * 9.0;
        tealSweepLight.position.set(sweepX, 0.5, 3.2);
        tealSweepLight.intensity = 4.5 - Math.abs(p3 - 0.5) * 1.6;

        centerFormationLight.intensity = 2.4;
      }
      // --- SCENE 4 – Brand Reveal & Stable Premium Composition (6.5s – 8.8s / 72.2% – 97.8%) ---
      // Logo settles into grounded hero composition; HasibLearn brand name reveals below
      else if (progress < 0.978) {
        if (!showTypography) setShowTypography(true);
        if (!showTagline && progress > 0.78) setShowTagline(true);

        waveRingMaterial.opacity = 0;
        tealSweepLight.intensity = 1.8;

        // Subtle, dignified resting floating hover
        const tHover = elapsedMs * 0.002;
        logoGroup.position.y = (isPortrait ? 0.7 : 0.8) + Math.sin(tHover) * 0.03;
      }
      // --- Transition Out to App (8.8s – 9.0s) ---
      else {
        if (!isExiting) {
          setIsExiting(true);
          setTimeout(() => {
            onComplete();
          }, 350);
        }
      }

      // Continuous inward drift of starlight particles
      const posAttr = particleGeom.getAttribute('position') as THREE.BufferAttribute;
      const positions = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] += particleVelocities[i].x;
        positions[i * 3 + 1] += particleVelocities[i].y;
        positions[i * 3 + 2] += particleVelocities[i].z;

        // Wrap around when reaching close to center
        const rSq = positions[i * 3] * positions[i * 3] + positions[i * 3 + 1] * positions[i * 3 + 1];
        if (rSq < 0.8) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 9.0 + Math.random() * 4.0;
          positions[i * 3] = Math.cos(angle) * dist;
          positions[i * 3 + 1] = Math.sin(angle) * dist;
        }
      }
      posAttr.needsUpdate = true;

      if (renderer) {
        renderer.render(scene, camera);
      }

      if (progress < 1.0) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    // Responsive Resize Handler with Guaranteed Safe Distance
    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / h;
      camera.aspect = asp;
      camera.position.z = computeSafeCameraZ(asp);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);

      const portrait = asp < 1.0;
      const sc = portrait ? 0.54 : 0.72;
      logoGroup.scale.set(sc, sc, sc);
      logoGroup.position.set(0, portrait ? 0.7 : 0.8, 0);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup resources cleanly on unmount (prevents mobile memory leak)
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);

      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }

      [
        cardGeom,
        rimGeom,
        waveGeom,
        outerBookGeom,
        leftPageGeom,
        leftUnderGeom,
        rightPageGeom,
        rightUnderGeom,
        particleGeom,
      ].forEach((g) => g.dispose());

      [
        cardMaterial,
        cardBevelMaterial,
        waveRingMaterial,
        bookOuterFrameMaterial,
        leftPageMaterial,
        rightPageMaterial,
        underleafMaterial,
        particleMat,
      ].forEach((m) => m.dispose());
    };
  }, [onComplete, targetDurationMs]);

  const handleSkip = () => {
    setIsExiting(true);
    setTimeout(() => {
      onComplete();
    }, 200);
  };

  return (
    <div
      role="banner"
      aria-label="Hasib Learn 3D Brand Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between select-none overflow-hidden bg-[#05090c] transition-opacity duration-300 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Radial Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-950/20 via-[#05090c]/80 to-[#05090c] pointer-events-none" />

      {/* Top Bar with Safe Padding and Skip Action */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-6 pt-6 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/80 border border-emerald-500/20 text-emerald-300 text-xs font-semibold backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>HASIBLEARN 2026</span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="px-3.5 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-emerald-500/30 hover:border-emerald-400 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer backdrop-blur-md active:scale-95 shadow-sm"
        >
          স্প্ল্যাশ স্কিপ করুন &rarr;
        </button>
      </div>

      {/* 3D WebGL Canvas Viewport with Guaranteed Ample Safe Margin */}
      <div
        ref={mountRef}
        onClick={handleSkip}
        className="absolute inset-0 w-full h-full cursor-pointer"
        title="ক্লিক করে স্কিপ করুন"
      />

      {/* Synchronized Typography & Tagline Presentation - Placed with Clean Separation Below the Logo */}
      <div className="relative z-10 pb-10 sm:pb-14 flex flex-col items-center text-center px-4 pointer-events-none">
        <AnimatePresence>
          {showTypography && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-1.5"
            >
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white font-english flex items-center justify-center gap-1.5 drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">
                <span>Hasib</span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300">
                  Learn
                </span>
              </h1>

              {showTagline && (
                <motion.p
                  initial={{ opacity: 0, letterSpacing: '2px' }}
                  animate={{ opacity: 1, letterSpacing: '5px' }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="text-xs sm:text-sm font-bold uppercase tracking-[5px] text-emerald-400/90 font-english drop-shadow-md"
                >
                  LEARN • GROW • SUCCEED
                </motion.p>
              )}

              <p className="text-[11px] font-medium text-slate-400 pt-1 font-hind">
                শিক্ষা ও পরীক্ষার পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্ম
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

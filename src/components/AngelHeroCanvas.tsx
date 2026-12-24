import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildAnjoGabriel,
  disposeAnjoGabriel,
  updateAnjoGabriel,
} from './three/buildAnjoGabriel';
import { resolveAssetUrl } from '../utils/assets';

interface AngelHeroCanvasProps {
  animateWings: boolean;
  fallbackImage: string;
  fallbackAlt: string;
}

export function AngelHeroCanvas({
  animateWings,
  fallbackImage,
  fallbackAlt,
}: AngelHeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animateRef = useRef<boolean>(animateWings);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    animateRef.current = animateWings;
  }, [animateWings]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Software WebGL detection from GPU renderer string (never UA)
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0d2159, 0.055);

    // Mandatory Studio Environment Reflections for brushed gold & pearl feathers
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || 680;

    const camera = new THREE.PerspectiveCamera(40, initialW / initialH, 0.1, 60);
    camera.position.set(0, 1.62, 6.2);

    // Three-point warm/cool celestial studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xaee6ff, 0x0f255c, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe8ba, 2.4);
    keyLight.position.set(4.5, 6.2, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLightTurquoise = new THREE.DirectionalLight(0x72dcd8, 2.1);
    rimLightTurquoise.position.set(-4.2, 3.4, -3.5);
    scene.add(rimLightTurquoise);

    const rimLightGold = new THREE.PointLight(0xf6d57a, 3.2, 12, 1.8);
    rimLightGold.position.set(0, 2.4, -1.6);
    scene.add(rimLightGold);

    // Assemble procedural Anjo Gabriel sculpture
    const angelRig = buildAnjoGabriel();
    scene.add(angelRig.root);

    // Helper: position angel cleanly to the right on desktop so left headline breathes
    const applyLayoutFraming = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);

      if (w >= 1024) {
        angelRig.root.position.set(1.95, -0.92, 0);
        angelRig.root.scale.setScalar(0.95);
        camera.position.set(0.15, 0.96, 7.65);
        camera.lookAt(0.35, 0.55, 0);
      } else if (w >= 768) {
        angelRig.root.position.set(1.15, -0.9, 0);
        angelRig.root.scale.setScalar(0.84);
        camera.position.set(0, 0.95, 7.9);
        camera.lookAt(0.15, 0.55, 0);
      } else {
        angelRig.root.position.set(0, 0.08, -0.6);
        angelRig.root.scale.setScalar(0.68);
        camera.position.set(0, 1.05, 7.8);
        camera.lookAt(0, 0.6, 0);
      }
    };

    applyLayoutFraming(initialW, initialH);

    // Pre-compile shaders on hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle pointer parallax
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // ResizeObserver for crisp responsive framing
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.round(entry.contentRect.width));
      const h = Math.max(1, Math.round(entry.contentRect.height));
      applyLayoutFraming(w, h);
    });
    resizeObserver.observe(container);

    // WebGL context loss/restore protection
    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Animation loop (paced properly on software WebGL via fenceSync + afterDraw)
    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 120);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      if (!contextLost) {
        if (animateRef.current) {
          elapsed += delta;
        }

        // Exponentially damped parallax rotation for silky response
        pointerCurrent.x = THREE.MathUtils.damp(
          pointerCurrent.x,
          pointerTarget.x,
          3.2,
          delta
        );
        pointerCurrent.y = THREE.MathUtils.damp(
          pointerCurrent.y,
          pointerTarget.y,
          3.2,
          delta
        );

        angelRig.root.rotation.y = -0.22 + pointerCurrent.x * 0.24;
        angelRig.root.rotation.x = pointerCurrent.y * 0.08;

        updateAnjoGabriel(angelRig, elapsed, animateRef.current);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposeAnjoGabriel(angelRig);
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <img
        src={resolveAssetUrl(fallbackImage)}
        alt={fallbackAlt}
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full"
      aria-label="Representação 3D interativa do Anjo Gabriel batendo as asas"
    />
  );
}

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { layoutLearning, todayInTimezone } from "@/lib/learning-layout";
import type { BranchData, LearningItem } from "@/lib/learning-layout";

type Ribbon = { curve: THREE.Curve<THREE.Vector3>; radius: number; weight: number };
type Branch = {
  data: BranchData;
  group: THREE.Group;
  lineMaterials: THREE.ShaderMaterial[];
  particleMaterial: THREE.ShaderMaterial;
  hover: number;
  color: THREE.Color;
  hitMeshes: THREE.Mesh[];
  anchor: THREE.Vector3;
  label: HTMLButtonElement;
  detail: HTMLElement;
  speed: number;
};

function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function createLearningScene(host: HTMLElement, source: LearningItem[]) {
  const {
    branches: data,
    range,
    ticks,
  } = layoutLearning(source, todayInTimezone(host.dataset.timezone || "Asia/Shanghai"));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const random = seededRandom(4721);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 0.3, Math.max(11.5, (range.maxY + 1.2) / Math.tan((24 * Math.PI) / 180)));
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  const pixelRatio = Math.min(window.devicePixelRatio, innerWidth < 700 ? 1 : 1.2);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.append(renderer.domElement);
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio * 0.85);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(800, 500), 0, 0.45, 0.65);
  bloom.strength = 0;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const themeColor = (name: string) =>
    new THREE.Color(getComputedStyle(host).getPropertyValue(name).trim());
  const accent = themeColor("--stream");
  const secondary = themeColor("--archive");
  const muted = themeColor("--quiet");
  const statusColor = (status: string) =>
    ["completed", "settling"].includes(status)
      ? secondary
      : ["in-progress", "watching"].includes(status)
        ? accent
        : muted;
  const luminous = { value: document.documentElement.dataset.theme === "dark" ? 1 : 0 };
  const particleVertex = `attribute float aSize; attribute float aPhase; attribute float aBrightness; attribute float aProgress; attribute float aTint; uniform float uTime; uniform float uPixelRatio; uniform float uGrowth; uniform float uHover; varying float vBrightness; varying float vTint; varying float vAlpha; void main(){vBrightness=aBrightness;vTint=aTint;vAlpha=smoothstep(aProgress-.1,aProgress,uGrowth);vec3 drift=position;drift.y+=sin(uTime*.3+aPhase)*(.022+uHover*.014);drift.z+=cos(uTime*.2+aPhase)*.035;vec4 mvPosition=modelViewMatrix*vec4(drift,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=min(22.,aSize*(1.+uHover*.2)*uPixelRatio*(8.5/-mvPosition.z));}`;
  const particleFragment = `uniform vec3 uColor;uniform vec3 uSecondary;uniform float uTime;uniform float uOpacity;uniform float uHover;uniform float uLuminous;varying float vBrightness;varying float vTint;varying float vAlpha;void main(){float radius=length(gl_PointCoord-.5)*2.;if(radius>1.)discard;float glow=exp(-radius*radius*4.5);float core=exp(-radius*radius*30.);float twinkle=.9+.1*sin(uTime*.45+vBrightness*31.);vec3 color=mix(uColor,uSecondary,vTint*mix(.035,.28,uLuminous));float energy=(.42+core*.48+uHover*.22)*vBrightness;vec3 outputColor=color*(1.+uLuminous*(energy-1.));gl_FragColor=vec4(outputColor,(glow*.26+core*.2)*twinkle*vAlpha*uOpacity*mix(.6,1.,uLuminous));}`;
  function createParticles(
    positions: number[],
    brightness: number[],
    sizes: number[],
    progress: number[],
    opacity = 1,
  ) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aBrightness", new THREE.Float32BufferAttribute(brightness, 1));
    geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progress, 1));
    geometry.setAttribute(
      "aPhase",
      new THREE.Float32BufferAttribute(
        sizes.map(() => random() * Math.PI * 2),
        1,
      ),
    );
    geometry.setAttribute(
      "aTint",
      new THREE.Float32BufferAttribute(
        sizes.map(() => random()),
        1,
      ),
    );
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uGrowth: { value: reducedMotion.matches ? 1 : 0 },
        uHover: { value: 0 },
        uOpacity: { value: opacity },
        uLuminous: luminous,
        uColor: { value: accent },
        uSecondary: { value: secondary },
      },
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      transparent: true,
      depthWrite: false,
      blending: luminous.value ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    return { particles: new THREE.Points(geometry, material), material };
  }
  const ambientPositions: number[] = [],
    ambientBrightness: number[] = [],
    ambientSizes: number[] = [],
    ambientProgress: number[] = [];
  for (let index = 0; index < 0; index++) {
    ambientPositions.push(
      (random() - 0.3) * 32,
      (random() - 0.5) * 3.8,
      (random() - 0.5) * 5.5 - 2,
    );
    ambientBrightness.push(0.12 + random() * 0.3);
    ambientSizes.push(1.3 + random() * 3.8);
    ambientProgress.push(random());
  }
  const ambient = createParticles(
    ambientPositions,
    ambientBrightness,
    ambientSizes,
    ambientProgress,
    0,
  );
  ambient.particles.frustumCulled = false;
  scene.add(ambient.particles);
  function onTrunk(x: number, target = new THREE.Vector3()) {
    return target.set(x, Math.sin(x * 2.7) * 0.012 + Math.sin(x * 6.3) * 0.004, 0);
  }
  class TrunkCurve extends THREE.Curve<THREE.Vector3> {
    override getPoint(time: number, target = new THREE.Vector3()) {
      const from = range.startX - 30;
      const to = range.endX + 30;
      return onTrunk(from + time * (to - from), target);
    }
  }
  const trunkCurve = new TrunkCurve();
  function pointAtX(curve: THREE.Curve<THREE.Vector3>, x: number) {
    let low = 0,
      high = 1;
    for (let iteration = 0; iteration < 20; iteration++) {
      const middle = (low + high) / 2;
      if (curve.getPoint(middle).x < x) low = middle;
      else high = middle;
    }
    return curve.getPoint((low + high) / 2);
  }
  function tangentAtX(curve: THREE.Curve<THREE.Vector3>, x: number) {
    const before = pointAtX(curve, x - 0.02);
    const after = pointAtX(curve, x + 0.02);
    const dx = Math.max(0.001, after.x - before.x);
    return new THREE.Vector3(1, (after.y - before.y) / dx, (after.z - before.z) / dx);
  }
  function makeCurve(
    start: THREE.Vector3,
    end: THREE.Vector3,
    laneY: number,
    closed: boolean,
    startTangent: THREE.Vector3,
    endTangent: THREE.Vector3,
  ) {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const span = Math.max(0.001, end.x - start.x);
    const bend = Math.min(1.2, span * (closed ? 0.3 : 0.45));
    const laneStart = new THREE.Vector3(start.x + bend, laneY, 0);
    const startControl = start.clone().addScaledVector(startTangent, bend * 0.45);
    curve.add(
      new THREE.CubicBezierCurve3(
        start,
        startControl,
        new THREE.Vector3(laneStart.x - bend * 0.4, laneY, 0),
        laneStart,
      ),
    );
    const laneEnd = new THREE.Vector3(closed ? end.x - bend : end.x, laneY, 0);
    if (laneEnd.x > laneStart.x) curve.add(new THREE.LineCurve3(laneStart, laneEnd));
    if (closed) {
      curve.add(
        new THREE.CubicBezierCurve3(
          laneEnd,
          new THREE.Vector3(laneEnd.x + bend * 0.4, laneY, 0),
          end.clone().addScaledVector(endTangent, -bend * 0.45),
          end,
        ),
      );
    }
    return curve;
  }
  function createRibbon(
    curve: THREE.Curve<THREE.Vector3>,
    radius: number,
    color: THREE.Color,
    opacity: number,
    phase: number,
    delay = 0,
  ) {
    const segments = Math.max(256, Math.ceil(curve.getLength() * 12)),
      positions: number[] = [],
      progress: number[] = [],
      sides: number[] = [],
      indices: number[] = [],
      point = new THREE.Vector3();
    for (let index = 0; index <= segments; index++) {
      const time = index / segments;
      curve.getPoint(time, point);
      const taper = Math.sin(time * Math.PI) ** 2;
      const wobble =
        (Math.sin(point.x * 3.8 + phase * 2.3) * 0.018 +
          Math.sin(point.x * 11.2 + phase * 1.7) * 0.007) *
        taper;
      const width = radius * (0.92 + Math.sin(index * 0.63 + phase * 3) * 0.08);
      positions.push(
        point.x,
        point.y + wobble + width,
        point.z,
        point.x,
        point.y + wobble - width,
        point.z,
      );
      progress.push(time, time);
      sides.push(-1, 1);
      if (index < segments) {
        const vertex = index * 2;
        indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aProgress", new THREE.Float32BufferAttribute(progress, 1));
    geometry.setAttribute("aSide", new THREE.Float32BufferAttribute(sides, 1));
    geometry.setIndex(indices);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: color },
        uSecondary: { value: secondary },
        uOpacity: { value: opacity },
        uGrowth: { value: reducedMotion.matches ? 1 : 0 },
        uHover: { value: 0 },
        uPhase: { value: phase },
        uDelay: { value: delay },
        uReturnFlow: { value: 0 },
        uLuminous: luminous,
      },
      vertexShader: `attribute float aProgress;attribute float aSide;varying float vProgress;varying float vSide;void main(){vProgress=aProgress;vSide=aSide;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 uColor;uniform float uOpacity;uniform float uGrowth;uniform float uHover;uniform float uPhase;uniform float uDelay;varying float vProgress;varying float vSide;void main(){if(vProgress>clamp(uGrowth*1.35-uDelay,0.,1.))discard;float edge=pow(max(0.,1.-abs(vSide)),.45);float grain=.9+.07*sin(vProgress*347.+uPhase*4.)+.03*sin(vProgress*913.+uPhase*7.);gl_FragColor=vec4(uColor,edge*grain*uOpacity*(1.+uHover*.25));}`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    return { mesh: new THREE.Mesh(geometry, material), material };
  }
  const trunk = new THREE.Group(),
    trunkRibbons: Ribbon[] = [],
    trunkMaterials: THREE.ShaderMaterial[] = [];
  for (let index = 0; index < 2; index++) {
    const radius = index === 0 ? 0.025 : 0.014,
      ribbon = createRibbon(trunkCurve, radius, accent, index === 0 ? 0.88 : 0.3, index * 2.5);
    trunk.add(ribbon.mesh);
    trunkMaterials.push(ribbon.material);
    trunkRibbons.push({
      curve: trunkCurve,
      radius: radius * 0.8,
      weight: index === 0 ? 0.5 : 0.15,
    });
  }
  scene.add(trunk);
  function cloudAlong(ribbons: Ribbon[], color: THREE.Color, density: number, opacity = 1) {
    const positions: number[] = [],
      brightness: number[] = [],
      sizes: number[] = [],
      progress: number[] = [],
      point = new THREE.Vector3();
    for (const ribbon of ribbons) {
      const count = Math.round(ribbon.curve.getLength() * density * ribbon.weight);
      for (let index = 0; index < count; index++) {
        const time = (index + 0.5) / count;
        ribbon.curve.getPoint(time, point);
        const spread = ribbon.radius * (0.04 + Math.pow(random(), 1.7) * 0.38),
          theta = time * 44 + (Math.floor(random() * 3) * Math.PI * 2) / 3 + random() * 0.95,
          taper = 0.2 + Math.sin(time * Math.PI) * 0.8;
        positions.push(
          point.x + (random() - 0.5) * spread * 0.2,
          point.y + Math.sin(theta) * spread * taper + (random() - 0.5) * 0.012,
          point.z + Math.cos(theta) * spread * taper + (random() - 0.5) * 0.018,
        );
        brightness.push(0.4 + Math.pow(random(), 1.7) * 1.4);
        sizes.push(1.2 + Math.pow(random(), 2) * 1.8);
        progress.push(time);
      }
    }
    const cloud = createParticles(positions, brightness, sizes, progress, opacity);
    cloud.material.uniforms.uColor.value = color;
    return cloud;
  }
  const trunkCloud = cloudAlong(trunkRibbons, accent, 0, 0);
  const labels = Array.from(host.querySelectorAll<HTMLButtonElement>("[data-node]")),
    tooltip = host.querySelector<HTMLElement>("[data-tooltip]")!,
    tooltipTitle = tooltip.querySelector<HTMLElement>("[data-tooltip-title]")!,
    tooltipSummary = tooltip.querySelector<HTMLElement>("[data-tooltip-summary]")!,
    curves = new Map<string, THREE.Curve<THREE.Vector3>>();
  const tickElements = ticks.map((tick) => {
    const element = document.createElement("span");
    element.className = "timeline-tick";
    if (tick.today) element.classList.add("timeline-tick-today");
    element.textContent = tick.label;
    element.setAttribute("aria-hidden", "true");
    host.append(element);
    return { tick, element };
  });
  const branches: Branch[] = data.map((branchData, index) => {
    const group = new THREE.Group(),
      color = statusColor(branchData.status).clone(),
      planned = branchData.status === "planned",
      active = ["in-progress", "watching"].includes(branchData.status),
      strength = active ? 1 : branchData.status === "frozen" ? 0.62 : 0.86,
      parent = branchData.parentId ? curves.get(branchData.parentId) : undefined;
    if (branchData.parentId && !parent) throw new Error(`找不到父分支 ${branchData.parentId}`);
    const start = parent ? pointAtX(parent, branchData.forkX) : onTrunk(branchData.forkX),
      end = branchData.closed
        ? parent
          ? pointAtX(parent, branchData.endX)
          : onTrunk(branchData.endX)
        : new THREE.Vector3(range.endX + 30, branchData.laneY, 0),
      curve = planned
        ? new THREE.LineCurve3(start, start.clone().add(new THREE.Vector3(0.001, 0, 0)))
        : makeCurve(
            start,
            end,
            branchData.laneY,
            branchData.closed,
            parent ? tangentAtX(parent, branchData.forkX) : new THREE.Vector3(1, 0, 0),
            parent ? tangentAtX(parent, branchData.endX) : new THREE.Vector3(1, 0, 0),
          );
    curves.set(branchData.id, curve);
    const ribbons: Ribbon[] = [{ curve, radius: 0.022, weight: 0.5 }],
      lineMaterials: THREE.ShaderMaterial[] = [];
    const addLine = (
      path: THREE.Curve<THREE.Vector3>,
      radius: number,
      opacity: number,
      phase: number,
    ) => {
      const line = createRibbon(path, radius, color, opacity * strength, phase);
      group.add(line.mesh);
      lineMaterials.push(line.material);
    };
    if (!planned) {
      addLine(curve, active ? 0.031 : 0.026, 0.9, index * 0.55);
      addLine(curve, active ? 0.016 : 0.014, 0.32, index * 0.55 + 1.4);
    }
    const anchor = planned
        ? start.clone()
        : pointAtX(
            curve,
            branchData.closed
              ? branchData.forkX + (branchData.endX - branchData.forkX) * 0.55
              : Math.max(branchData.forkX, branchData.endX - 0.7),
          ),
      cloud = cloudAlong(planned ? [] : ribbons, color, 0, 0);
    scene.add(group);
    const hitMaterial = new THREE.MeshBasicMaterial({ visible: false }),
      hitMeshes = planned
        ? [new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), hitMaterial)]
        : [
            new THREE.Mesh(
              new THREE.TubeGeometry(
                curve,
                Math.max(96, Math.ceil(curve.getLength() * 8)),
                0.18,
                4,
                false,
              ),
              hitMaterial,
            ),
          ];
    hitMeshes.forEach((hit) => {
      if (planned) hit.position.copy(anchor);
      hit.userData.branchId = branchData.id;
      group.add(hit);
    });
    return {
      data: branchData,
      group,
      lineMaterials,
      particleMaterial: cloud.material,
      hover: 0,
      color,
      hitMeshes,
      anchor,
      speed:
        active || branchData.status === "settling"
          ? 1
          : branchData.status === "completed"
            ? 0.25
            : 0,
      label: labels[index],
      detail: document.getElementById(labels[index].getAttribute("aria-controls")!)!,
    };
  });
  const raycaster = new THREE.Raycaster(),
    pointer = new THREE.Vector2(3, 3),
    projected = new THREE.Vector3();
  let hovered: Branch | undefined, pinned: Branch | undefined;
  let startTravel = range.startX + 4,
    endTravel = Math.max(startTravel, range.endX - 4),
    width = 1,
    height = 1,
    targetTravel = startTravel,
    travel = startTravel,
    growth = reducedMotion.matches ? 1 : 0,
    pointerX = 0,
    pointerY = 0,
    frame = 0,
    running = false,
    lastTime = 0,
    elapsed = 0,
    inView = true,
    sampledFrames = 0,
    sampledTime = 0,
    qualityReduced = false;
  const resize = () => {
    const firstResize = width === 1;
    ({ width, height } = host.getBoundingClientRect());
    camera.aspect = width / height;
    camera.fov = width < 700 ? 62 : 48;
    camera.updateProjectionMatrix();
    const halfWidth = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
    startTravel = range.startX + Math.min(4, halfWidth * 0.9);
    endTravel = Math.max(startTravel, range.endX - Math.min(4, halfWidth * 0.55));
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    ambient.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    trunkCloud.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    branches.forEach((branch) => {
      branch.particleMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    });
    onScroll();
    if (firstResize) travel = targetTravel;
    if (!running) draw(0);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const onScroll = () => {
    const world = host.closest<HTMLElement>("[data-learning]")!,
      distance = Math.max(1, world.offsetHeight - innerHeight),
      progress = Math.min(1, Math.max(0, -world.getBoundingClientRect().top / distance));
    targetTravel = startTravel + progress * (endTravel - startTravel);
    if (reducedMotion.matches) draw(0);
  };
  function render(now: number) {
    if (!running) return;
    frame = requestAnimationFrame(render);
    if (now - lastTime < 1000 / 30) return;
    const delta = Math.min(0.06, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += delta;
    if (elapsed > 5 && !qualityReduced) {
      sampledFrames++;
      sampledTime += delta;
      if (sampledFrames >= 50) {
        if (sampledTime / sampledFrames > 0.055) {
          qualityReduced = true;
          composer.setPixelRatio(renderer.getPixelRatio() * 0.65);
          composer.setSize(host.clientWidth, host.clientHeight);
          bloom.radius = 0.55;
        } else {
          sampledFrames = 0;
          sampledTime = 0;
        }
      }
    }
    draw(delta);
  }
  function draw(delta: number) {
    const still = reducedMotion.matches;
    travel = still ? targetTravel : THREE.MathUtils.damp(travel, targetTravel, 4.5, delta);
    growth = still ? 1 : THREE.MathUtils.damp(growth, 1, 1.15, delta);
    camera.position.x = travel + (still ? 0 : pointerX * 0.24);
    camera.position.y = 0.3 + (still ? 0 : pointerY * 0.16);
    camera.lookAt(travel, 0, 0);
    camera.updateMatrixWorld();
    ambient.material.uniforms.uTime.value = elapsed;
    ambient.material.uniforms.uGrowth.value = growth;
    trunkCloud.material.uniforms.uTime.value = elapsed;
    trunkCloud.material.uniforms.uGrowth.value = Math.min(1, growth * 1.2);
    trunkMaterials.forEach((material) => {
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uGrowth.value = 1;
    });
    branches.forEach((branch, index) => {
      const highlight =
        hovered === branch ? 1 : hovered?.data.topic === branch.data.topic ? 0.28 : 0;
      branch.hover = still ? highlight : THREE.MathUtils.damp(branch.hover, highlight, 7, delta);
      const branchGrowth = Math.max(0, Math.min(1, growth * 1.7 - Math.min(index, 7) * 0.08));
      branch.lineMaterials.forEach((material) => {
        material.uniforms.uGrowth.value = branchGrowth;
        material.uniforms.uTime.value = elapsed * branch.speed;
        material.uniforms.uHover.value = branch.hover;
      });
      branch.particleMaterial.uniforms.uTime.value = elapsed * branch.speed + index;
      branch.particleMaterial.uniforms.uGrowth.value = branchGrowth;
      branch.particleMaterial.uniforms.uHover.value = branch.hover;
      projected.copy(branch.anchor).project(camera);
      const x = Math.round(((projected.x + 1) * width) / 2),
        y = Math.round(((1 - projected.y) * height) / 2),
        visible = branchGrowth >= 0.95 && x >= 16 && x <= width - 16 && y > 54 && y < height - 16;
      if (branch.label.hidden === visible) branch.label.hidden = !visible;
      if (visible) {
        const transform = `translate(${x - 16}px, ${y - 16}px)`;
        if (branch.label.style.transform !== transform) branch.label.style.transform = transform;
        const edge = x < width * 0.3 ? "left" : x > width * 0.7 ? "right" : "center";
        if (branch.label.dataset.edge !== edge) branch.label.dataset.edge = edge;
      }
    });
    tickElements.forEach(({ tick, element }) => {
      projected.set(tick.x, 0, 0).project(camera);
      const x = ((projected.x + 1) * width) / 2;
      const y = ((1 - projected.y) * height) / 2;
      element.hidden = x < 24 || x > width - 24;
      if (!element.hidden)
        element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + 17)}px) translateX(-50%)`;
    });
    composer.render();
  }
  function syncPlayback() {
    const shouldRun = inView && !document.hidden && !reducedMotion.matches;
    if (shouldRun === running) return;
    running = shouldRun;
    if (running) {
      lastTime = performance.now();
      frame = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(frame);
      composer.render();
    }
  }
  function positionTooltip(clientX: number, clientY: number) {
    const bounds = host.getBoundingClientRect();
    tooltip.style.left = `${Math.max(12, Math.min(clientX - bounds.left + 16, width - tooltip.offsetWidth - 12))}px`;
    tooltip.style.top = `${Math.max(60, Math.min(clientY - bounds.top + 16, height - tooltip.offsetHeight - 12))}px`;
  }
  function select(branch?: Branch, clientX?: number, clientY?: number) {
    if (hovered === branch) return;
    hovered = branch;
    tooltip.hidden = !branch || Boolean(pinned);
    if (branch && !pinned) {
      tooltipTitle.textContent = branch.data.title;
      tooltipSummary.textContent = branch.data.summary;
      if (clientX !== undefined && clientY !== undefined) positionTooltip(clientX, clientY);
      else {
        const bounds = branch.label.getBoundingClientRect();
        positionTooltip(bounds.right, bounds.top);
      }
    }
    host.style.cursor = branch ? "pointer" : "crosshair";
    if (reducedMotion.matches) draw(0);
  }
  function pin(branch?: Branch) {
    if (pinned) {
      pinned.detail.hidden = true;
      pinned.label.setAttribute("aria-expanded", "false");
    }
    pinned = branch;
    if (pinned) {
      pinned.detail.hidden = false;
      pinned.label.setAttribute("aria-expanded", "true");
    }
    tooltip.hidden = Boolean(pinned) || !hovered;
  }
  function pick(event: MouseEvent) {
    const target = event.target instanceof Element ? event.target : null,
      label = target?.closest<HTMLButtonElement>("[data-node]");
    if (label) return branches[Number(label.dataset.node)];
    const bounds = host.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    pointerX = pointer.x;
    pointerY = pointer.y;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(
      branches.filter((branch) => branch.group.visible).flatMap((branch) => branch.hitMeshes),
      false,
    );
    return branches.find((branch) => branch.data.id === hits[0]?.object.userData.branchId);
  }
  const onPointerMove = (event: PointerEvent) => {
    if (
      !pinned &&
      event.pointerType !== "touch" &&
      !(event.target as Element).closest(".study-detail")
    ) {
      const branch = pick(event);
      select(branch, event.clientX, event.clientY);
      if (branch) positionTooltip(event.clientX, event.clientY);
    }
  };
  const onClick = (event: MouseEvent) => {
    if ((event.target as Element).closest(".study-detail")) return;
    const branch = pick(event);
    pin(pinned === branch ? undefined : branch);
    select(pinned, event.clientX, event.clientY);
  };
  const onFocus = (event: FocusEvent) => {
    const label = (event.target as Element).closest<HTMLButtonElement>("[data-node]");
    if (label) {
      pin();
      select(branches[Number(label.dataset.node)]);
    }
  };
  const onBlur = () => select(pinned),
    onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        pin();
        select();
      }
    },
    onPointerLeave = () => {
      select(pinned);
      pointerX = 0;
      pointerY = 0;
    },
    onVisibility = () => syncPlayback();
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(host);
  const themeObserver = new MutationObserver(() => {
    accent.copy(themeColor("--stream"));
    secondary.copy(themeColor("--archive"));
    muted.copy(themeColor("--quiet"));
    luminous.value = document.documentElement.dataset.theme === "dark" ? 1 : 0;
    bloom.strength = 0;
    branches.forEach((branch) => {
      branch.color.copy(statusColor(branch.data.status));
    });
    if (!running) composer.render();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  const onMotionChange = () => {
      growth = reducedMotion.matches ? 1 : 0;
      onScroll();
      syncPlayback();
    },
    contextLost = (event: Event) => {
      event.preventDefault();
      running = false;
      cancelAnimationFrame(frame);
    },
    contextRestored = () => syncPlayback(),
    interactions = new AbortController(),
    options = { signal: interactions.signal };
  host.addEventListener("click", onClick, options);
  host.addEventListener("focusin", onFocus, options);
  host.addEventListener("focusout", onBlur, options);
  document.addEventListener("keydown", onKey, options);
  host.addEventListener("pointermove", onPointerMove);
  host.addEventListener("pointerleave", onPointerLeave);
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  renderer.domElement.addEventListener("webglcontextrestored", contextRestored);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener("change", onMotionChange);
  onScroll();
  resize();
  if (reducedMotion.matches) composer.render();
  else syncPlayback();
  return () => {
    running = false;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    observer.disconnect();
    themeObserver.disconnect();
    interactions.abort();
    host.removeEventListener("pointermove", onPointerMove);
    host.removeEventListener("pointerleave", onPointerLeave);
    renderer.domElement.removeEventListener("webglcontextlost", contextLost);
    renderer.domElement.removeEventListener("webglcontextrestored", contextRestored);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    reducedMotion.removeEventListener("change", onMotionChange);
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
    composer.passes.forEach((pass) => pass.dispose());
    composer.dispose();
    renderer.dispose();
    tickElements.forEach(({ element }) => element.remove());
    renderer.domElement.remove();
  };
}

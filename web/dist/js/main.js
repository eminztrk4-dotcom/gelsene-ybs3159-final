const screenNames = ["home", "search", "create", "messages", "settings"];
const screenLabels = {
  home: "Ana sayfa",
  search: "Keşfet",
  create: "Etkinlik ekle",
  messages: "Mesajlar",
  settings: "Profil"
};
const screenTextures = new Map();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const touchPointer = window.matchMedia("(pointer: coarse)").matches;
const intro = document.getElementById("intro");
const canvas = document.getElementById("phone-canvas");
const loader = document.getElementById("phone-loader");
const fallbackScreen = document.querySelector(".loader-screen");
const dragHint = document.getElementById("drag-hint");
const switcherCount = document.getElementById("switcher-count");
const storyVisual = document.querySelector(".story-visual");
const storyScreen = document.getElementById("story-screen");
const storySteps = [...document.querySelectorAll(".story-step")];
const downloadButton = document.querySelector(".top-cta");
const downloadOptions = document.getElementById("download-options");
downloadButton?.addEventListener("click", function () {
  const expanded = downloadButton.getAttribute("aria-expanded") === "true";
  downloadButton.setAttribute("aria-expanded", String(!expanded));
  downloadOptions.hidden = expanded;
});
document.addEventListener("click", function (event) {
  if (!event.target.closest(".download-menu") && downloadOptions && downloadButton) {
    downloadOptions.hidden = true;
    downloadButton.setAttribute("aria-expanded", "false");
  }
});
const storyProgress = document.getElementById("story-progress-path");
const scrollProgress = document.getElementById("scroll-progress-bar");
let activeScreen = "home";
let activeStep = -1;
let replaceScreenTexture = null;
let introFinished = true;
let pointerHasMoved = false;
let scrollFrame = 0;

function urlForScreen(id) {
  const file = id === "settings" ? "profile" : id;
  return new URL(`../assets/phone-screens/${file}.png`, import.meta.url).href;
}

function showFallbackScreen(id) {
  if (!fallbackScreen) return;
  const image = document.createElement("img");
  image.alt = "";
  image.src = urlForScreen(id);
  image.decoding = "async";
  fallbackScreen.replaceChildren(image);
}

function updateTabState(id) {
  const index = screenNames.indexOf(id);
  document.querySelectorAll(".screen-tab").forEach(function (button) {
    const selected = button.dataset.screen === id;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", selected ? "true" : "false");
    if (selected) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (switcherCount) switcherCount.innerHTML = String(index + 1).padStart(2, "0") + ' <i>/</i> 05';
  if (canvas) canvas.setAttribute("aria-label", "Telefon modeli. Ekranda " + screenLabels[id] + ". Sağ ve sol oklarla döndür, fare veya parmakla sürükle.");
}

function selectScreen(id) {
  if (!screenNames.includes(id)) return;
  activeScreen = id;
  updateTabState(id);
  showFallbackScreen(id);
  if (replaceScreenTexture) replaceScreenTexture(id);
}

document.getElementById("screen-tabs")?.addEventListener("click", function (event) {
  const button = event.target.closest("[data-screen]");
  if (button) selectScreen(button.dataset.screen);
});
showFallbackScreen(activeScreen);
updateTabState(activeScreen);

document.querySelectorAll(".title-word").forEach(function (word) {
  const lines = [...word.querySelectorAll(".title-line")];
  const label = lines.length ? lines.map(function (line) { return line.textContent; }).join(" ") : word.textContent.trim();
  word.setAttribute("aria-label", label);
  if (lines.length) {
    lines.forEach(function (line) {
      const suffix = line.querySelector(".title-suffix");
      const lineLabel = line.textContent;
      line.setAttribute("aria-label", lineLabel);
      if (suffix) {
        const prefix = line.textContent.slice(0, line.textContent.length - suffix.textContent.length);
        line.innerHTML = [...prefix].map(function (character, index) {
          if (character === " ") return '<span class="title-space" aria-hidden="true"> </span>';
          return '<span class="glyph-mask"><span class="glyph" style="--glyph-index:' + index + '">' + character + "</span></span>";
        }).join("") + '<span class="title-suffix">' + [...suffix.textContent].map(function (character, index) {
          return '<span class="glyph-mask"><span class="glyph" style="--glyph-index:' + (prefix.length + index) + '">' + character + "</span></span>";
        }).join("") + "</span>";
        return;
      }
      line.innerHTML = [...lineLabel].map(function (character, index) {
        return '<span class="glyph-mask"><span class="glyph" style="--glyph-index:' + index + '">' + character + "</span></span>";
      }).join("");
    });
    return;
  }
  word.innerHTML = [...label].map(function (character, index) {
    if (character === " ") return '<span class="title-space" aria-hidden="true"> </span>';
    return '<span class="glyph-mask"><span class="glyph" style="--glyph-index:' + index + '">' + character + "</span></span>";
  }).join("");
});

const introSeenKey = "gelsene-intro-seen";
let shouldShowIntro = false;
try { shouldShowIntro = !sessionStorage.getItem(introSeenKey); } catch { shouldShowIntro = true; }
if (intro && shouldShowIntro) {
  intro.hidden = false;
  document.body.classList.remove("is-ready");
  document.body.classList.add("is-intro");
  introFinished = false;
  document.getElementById("skip-intro")?.addEventListener("click", finishIntro);
  if (reducedMotion) finishIntro();
  else {
    window.setTimeout(function () { if (!introFinished) intro?.classList.add("is-white"); }, 900);
    window.setTimeout(finishIntro, 3800);
  }
}

function finishIntro() {
  if (introFinished) return;
  introFinished = true;
  try { sessionStorage.setItem(introSeenKey, "1"); } catch {}
  intro?.classList.add("is-exiting");
  document.body.classList.remove("is-intro");
  document.body.classList.add("is-ready");
  window.setTimeout(function () { if (intro) { intro.hidden = true; intro.classList.remove("is-exiting", "is-white"); } }, reducedMotion ? 30 : 700);
}

function setActiveStep(index) {
  const step = storySteps[index];
  if (!step || activeStep === index) return;
  activeStep = index;
  storySteps.forEach(function (item, itemIndex) {
    const selected = itemIndex === index;
    item.classList.toggle("is-active", selected);
    item.querySelector(".story-step-button")?.setAttribute("aria-pressed", selected ? "true" : "false");
  });

  const screen = step.dataset.screen;
  if (storyVisual) storyVisual.dataset.active = String(index);
  const count = document.getElementById("story-count");
  const kicker = document.getElementById("story-active-kicker");
  const title = document.getElementById("story-active-title");
  const detail = document.getElementById("story-active-detail");
  if (count) count.textContent = String(index + 1).padStart(2, "0") + " / " + String(storySteps.length).padStart(2, "0");
  if (kicker) kicker.textContent = step.dataset.kicker || "";
  if (title) title.textContent = step.dataset.title || "";
  if (detail) detail.textContent = step.dataset.detail || "";
  if (storyScreen && screen) {
    storyScreen.src = urlForScreen(screen);
    storyScreen.alt = "Gelsene uygulaması: " + screenLabels[screen];
  }
  if (storyProgress) {
    const length = storyProgress.getTotalLength();
    storyProgress.style.strokeDasharray = String(length);
    storyProgress.style.strokeDashoffset = String(length * (1 - index / Math.max(1, storySteps.length - 1)));
  }
  if (screen && screen !== activeScreen) selectScreen(screen);
}

storySteps.forEach(function (step, index) {
  step.querySelector(".story-step-button")?.addEventListener("click", function () {
    setActiveStep(index);
    step.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "center" });
  });
});
if (storySteps[0]) {
  storyScreen.src = urlForScreen(storySteps[0].dataset.screen);
  storyScreen.alt = "Gelsene uygulaması: " + screenLabels[storySteps[0].dataset.screen];
}

function makeEnvironment(THREE) {
  const envCanvas = document.createElement("canvas");
  envCanvas.width = 512;
  envCanvas.height = 256;
  const context = envCanvas.getContext("2d");
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#b4b6bf");
  gradient.addColorStop(.28, "#f7f4f0");
  gradient.addColorStop(.52, "#d5d3d4");
  gradient.addColorStop(.72, "#fdfaf3");
  gradient.addColorStop(1, "#8b8d94");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 256);
  context.fillStyle = "rgba(255,255,255,.94)";
  context.fillRect(70, 36, 118, 18);
  context.fillRect(303, 28, 142, 22);
  context.fillRect(218, 125, 54, 7);
  context.fillStyle = "rgba(32,32,40,.2)";
  context.fillRect(0, 90, 512, 8);
  const texture = new THREE.CanvasTexture(envCanvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function loadSvgTexture(THREE, id, maxAnisotropy) {
  if (screenTextures.has(id)) return Promise.resolve(screenTextures.get(id));
  return new Promise(function (resolve, reject) {
    const image = new Image();
    image.decoding = "async";
    image.onload = function () {
      // The screenshots start below the phone's camera cutout.
      const raster = document.createElement("canvas");
      raster.width = image.naturalWidth;
      raster.height = Math.round(image.naturalHeight / 0.93);
      const context = raster.getContext("2d");
      if (context) {
        context.fillStyle = "#fff9f5";
        context.fillRect(0, 0, raster.width, raster.height);
        context.drawImage(image, 0, raster.height - image.naturalHeight);
      }
      const texture = new THREE.Texture(context ? raster : image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = touchPointer ? Math.min(maxAnisotropy, 4) : maxAnisotropy;
      texture.needsUpdate = true;
      screenTextures.set(id, texture);
      resolve(texture);
    };
    image.onerror = reject;
    image.src = urlForScreen(id);
  });
}

async function createIphone17Pro(THREE, scene, GLTFLoader) {
  const modelUrl = new URL("../../assets/iphone-17-pro/iphone-17-pro.glb", import.meta.url);
  const gltf = await new GLTFLoader().loadAsync(modelUrl.href);
  const phone = new THREE.Group();
  const model = new THREE.Group();
  model.add(gltf.scene);
  phone.add(model);

  let screen = null;
  let screenTransitionUniforms = null;
  model.traverse(function (object) {
    if (!object.isMesh || object.material?.name !== "Screen_BG") return;
    const positions = object.geometry.getAttribute("position");
    const uvs = object.geometry.getAttribute("uv");
    if (!positions || !uvs) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let index = 0; index < positions.count; index += 1) {
      minX = Math.min(minX, positions.getX(index));
      maxX = Math.max(maxX, positions.getX(index));
      minZ = Math.min(minZ, positions.getZ(index));
      maxZ = Math.max(maxZ, positions.getZ(index));
    }
    const width = Math.max(.0001, maxX - minX);
    const height = Math.max(.0001, maxZ - minZ);
    for (let index = 0; index < positions.count; index += 1) {
      uvs.setXY(index, (positions.getX(index) - minX) / width, (positions.getZ(index) - minZ) / height);
    }
    uvs.needsUpdate = true;
    screenTransitionUniforms = {
      previous: { value: null },
      progress: { value: 1 }
    };
    const screenMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: THREE.DoubleSide });
    screenMaterial.onBeforeCompile = function (shader) {
      shader.uniforms.uPreviousScreen = screenTransitionUniforms.previous;
      shader.uniforms.uScreenProgress = screenTransitionUniforms.progress;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uPreviousScreen;\nuniform float uScreenProgress;"
      ).replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n#ifdef USE_MAP\nvec4 previousScreenColor = texture2D( uPreviousScreen, vMapUv );\ndiffuseColor.rgb = mix( previousScreenColor.rgb, diffuseColor.rgb, uScreenProgress );\n#endif"
      );
    };
    screenMaterial.customProgramCacheKey = function () { return "gelsene-screen-crossfade-v1"; };
    object.material = screenMaterial;
    object.userData.transitionUniforms = screenTransitionUniforms;
    object.renderOrder = 5;
    screen = object;
  });

  if (!screen) throw new Error("The iPhone model has no screen surface.");
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 4.66 / size.y;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

  // The GLB already defines the phone upright; only the outer group receives interaction rotations.
  phone.rotation.set(-.075, -.42, .025);
  phone.userData.screen = screen;
  phone.userData.targetY = -.42;
  phone.userData.targetX = -.075;
  scene.add(phone);
  return phone;
}

async function bootThree(THREE) {
  if (!canvas) throw new Error("WebGL canvas is unavailable");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 60);
  camera.position.set(0, .04, 8.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    premultipliedAlpha: true
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.75 : 2.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  scene.environment = makeEnvironment(THREE);

  const hemi = new THREE.HemisphereLight(0xfff7f1, 0x605a63, 2.1);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 3.1);
  key.position.set(-3.5, 5.2, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc1a5, 2.6);
  rim.position.set(4, 1.2, -4);
  scene.add(rim);
  const edge = new THREE.PointLight(0xffffff, 17, 10);
  edge.position.set(2.5, 3.2, 4);
  scene.add(edge);

  const groundShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 64),
    new THREE.MeshBasicMaterial({ color: "#5b3226", transparent: true, opacity: .13, depthWrite: false })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.scale.set(1.1, .47, 1);
  groundShadow.position.set(.1, -2.37, -.12);
  scene.add(groundShadow);

  const GLTFLoader = (await import("./vendor/GLTFLoader.js")).GLTFLoader;
  const phone = await createIphone17Pro(THREE, scene, GLTFLoader);
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  let screenRequest = 0;
  let activeScreenTransition = null;

  async function setScreen(id, required = false) {
    const request = ++screenRequest;
    try {
      const nextTexture = await loadSvgTexture(THREE, id, maxAnisotropy);
      if (request !== screenRequest) return;
      const screen = phone.userData.screen;
      const uniforms = screen.userData.transitionUniforms;
      if (screen.material.map === nextTexture) return;
      const interruptedTransition = activeScreenTransition;
      if (interruptedTransition) {
        cancelAnimationFrame(interruptedTransition.frame);
        // Settle an interrupted fade on its target texture. The next shader
        // fade then starts from one complete screen instead of a mixed frame.
        screen.material.map = interruptedTransition.toTexture;
        uniforms.previous.value = interruptedTransition.toTexture;
        uniforms.progress.value = 1;
        activeScreenTransition = null;
      }
      const previous = screen.material.map;
      if (previous === nextTexture) return;
      if (!previous?.image || !nextTexture.image) {
        uniforms.previous.value = nextTexture;
        uniforms.progress.value = 1;
        screen.material.map = nextTexture;
        screen.material.needsUpdate = true;
        activeScreenTransition = null;
        return;
      }
      // Mix two complete page textures in the existing screen shader. This
      // avoids per-frame canvas uploads and leaves the separate bezel mesh alone.
      uniforms.previous.value = previous;
      uniforms.progress.value = 0;
      screen.material.map = nextTexture;
      const transition = { toTexture: nextTexture, frame: 0 };
      activeScreenTransition = transition;
      const start = performance.now();
      const fade = function (time) {
        if (activeScreenTransition !== transition) return;
        const progress = Math.min(1, (time - start) / (reducedMotion ? 1 : 320));
        uniforms.progress.value = progress;
        if (progress < 1) transition.frame = requestAnimationFrame(fade);
        else {
          uniforms.previous.value = nextTexture;
          uniforms.progress.value = 1;
          screen.material.map = nextTexture;
          activeScreenTransition = null;
        }
      };
      transition.frame = requestAnimationFrame(fade);
    } catch (error) {
      console.warn("Gelsene screen could not be loaded.", error);
      if (required) throw error;
    }
  }

  replaceScreenTexture = setScreen;
  await setScreen(activeScreen, true);
  // Size the renderer and camera before the first WebGL frame. Without this,
  // the canvas renders once at its default 300x150 aspect and visibly jumps
  // when ResizeObserver applies the real stage dimensions.
  const initialWidth = Math.max(1, canvas.clientWidth);
  const initialHeight = Math.max(1, canvas.clientHeight);
  renderer.setSize(initialWidth, initialHeight, false);
  camera.aspect = initialWidth / initialHeight;
  camera.fov = initialWidth < 500 ? 36 : 34;
  camera.position.z = initialWidth < 500 ? 8.4 : 8.2;
  camera.updateProjectionMatrix();
  phone.userData.fitScale = initialWidth < 500 ? .93 : initialWidth < 760 ? .98 : 1;
  phone.scale.setScalar(phone.userData.fitScale);
  // Let WebGL upload and draw the first screen texture before fading away
  // the HTML phone placeholder. Otherwise slow devices can show a blank panel.
  await new Promise(function (resolve) { requestAnimationFrame(function () { requestAnimationFrame(resolve); }); });
  renderer.render(scene, camera);
  loader?.classList.add("is-ready");
  window.setTimeout(function () { if (!pointerHasMoved) dragHint?.classList.add("is-gone"); }, 5200);

  const pointer = { down: false, x: 0, y: 0, lastX: 0, lastY: 0, horizontal: false, axis: null, touch: false, velocityY: 0 };
  canvas.tabIndex = 0;
  canvas.addEventListener("pointerdown", function (event) {
    pointer.down = true;
    pointer.x = pointer.lastX = event.clientX;
    pointer.y = pointer.lastY = event.clientY;
    pointer.horizontal = false;
    pointer.axis = null;
    pointer.touch = event.pointerType === "touch";
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    canvas.style.cursor = "grabbing";
    pointerHasMoved = true;
    dragHint?.classList.add("is-gone");
    if (pointer.touch && event.cancelable) event.preventDefault();
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!pointer.down) return;
    const dx = event.clientX - pointer.lastX;
    const dy = event.clientY - pointer.lastY;
    const totalX = event.clientX - pointer.x;
    const totalY = event.clientY - pointer.y;
    if (pointer.touch && !pointer.axis && Math.max(Math.abs(totalX), Math.abs(totalY)) > 5) {
      pointer.axis = Math.abs(totalX) >= Math.abs(totalY) ? "x" : "y";
    }
    if (pointer.touch && pointer.axis === "y") {
      window.scrollBy(0, -dy);
      if (event.cancelable) event.preventDefault();
    } else if (pointer.touch && pointer.axis === "x") {
      const turn = dx * .014;
      phone.userData.targetY += turn;
      pointer.velocityY = turn * 12;
      phone.userData.targetX = THREE.MathUtils.clamp(phone.userData.targetX + dy * .004, -.36, .36);
      if (event.cancelable) event.preventDefault();
    } else {
      if (!pointer.horizontal && Math.abs(totalX) > 5 && Math.abs(totalX) > Math.abs(totalY) * 1.12) pointer.horizontal = true;
      if (pointer.horizontal) {
        const turn = dx * .012;
        phone.userData.targetY += turn;
        pointer.velocityY = turn * 12;
        phone.userData.targetX = THREE.MathUtils.clamp(phone.userData.targetX + dy * .004, -.36, .36);
        event.preventDefault();
      }
    }
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
  });

  function endDrag(event) {
    pointer.down = false;
    pointer.horizontal = false;
    pointer.axis = null;
    pointer.touch = false;
    canvas.style.cursor = "grab";
    if (event && canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", function () { pointer.down = false; pointer.axis = null; pointer.touch = false; canvas.style.cursor = "grab"; });
  canvas.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft") { phone.userData.targetY -= .28; event.preventDefault(); }
    if (event.key === "ArrowRight") { phone.userData.targetY += .28; event.preventDefault(); }
    if (event.key === "ArrowUp") { phone.userData.targetX = THREE.MathUtils.clamp(phone.userData.targetX - .1, -.36, .36); event.preventDefault(); }
    if (event.key === "ArrowDown") { phone.userData.targetX = THREE.MathUtils.clamp(phone.userData.targetX + .1, -.36, .36); event.preventDefault(); }
  });

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 500 ? 36 : 34;
    camera.position.z = width < 500 ? 8.4 : 8.2;
    camera.updateProjectionMatrix();
    phone.userData.fitScale = width < 500 ? .93 : width < 760 ? .98 : 1;
    phone.scale.setScalar(phone.userData.fitScale);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  let stageVisible = true;
  const stageObserver = new IntersectionObserver(function (entries) {
    stageVisible = entries[0]?.isIntersecting ?? true;
  }, { rootMargin: "120px 0px" });
  stageObserver.observe(document.getElementById("phone") || canvas);
  let previousTime = performance.now();
  renderer.setAnimationLoop(function (now) {
    if (document.hidden || !stageVisible) { previousTime = now; return; }
    const delta = Math.min(.04, Math.max(0, (now - previousTime) / 1000));
    previousTime = now;
    if (!pointer.down && Math.abs(pointer.velocityY) > .001) {
      phone.userData.targetY += pointer.velocityY * delta * 60;
      pointer.velocityY *= Math.pow(.9, delta * 60);
    }
    const rotateBlend = 1 - Math.exp(-delta * 8.5);
    phone.rotation.y += (phone.userData.targetY - phone.rotation.y) * rotateBlend;
    phone.rotation.x += (phone.userData.targetX - phone.rotation.x) * rotateBlend;
    phone.rotation.z += (.025 - phone.rotation.z) * rotateBlend;
    phone.scale.setScalar(phone.userData.fitScale);
    const elapsed = now / 1000;
    phone.position.y = reducedMotion ? 0 : Math.sin(elapsed * .82) * .034;
    groundShadow.material.opacity = .12 - Math.abs(phone.position.y) * .35;
    renderer.render(scene, camera);
  });
}

try {
  const THREE = await import("./vendor/three.module.js");
  await bootThree(THREE);
} catch (error) {
  console.warn("The interactive phone preview is unavailable.", error);
  loader?.classList.remove("is-ready");
  document.getElementById("phone")?.classList.add("is-fallback");
  showFallbackScreen(activeScreen);
  if (dragHint) dragHint.textContent = "Önizleme yüklenemedi";
}

function initReveals() {
  const revealTargets = document.querySelectorAll("[data-reveal], .manifesto-main, .showcase-heading, .how-heading, .closing-lockup, .closing h2, .closing-bottom, .closing-seal");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach(function (element) { element.classList.add("is-visible"); });
    return;
  }
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: .12, rootMargin: "0px 0px -5% 0px" });
  revealTargets.forEach(function (element) { observer.observe(element); });
}
initReveals();

const ribbonPaths = [...document.querySelectorAll(".flow-ribbon .flow-path, .closing-silk path")];
const ribbonLengths = new Map();
ribbonPaths.forEach(function (path) {
  try {
    const length = path.getTotalLength();
    ribbonLengths.set(path, length);
    path.style.strokeDasharray = String(length);
  } catch (_) { /* SVG path drawing is optional in older engines. */ }
});

function updateStoryFromScroll() {
  if (!storySteps.length) return;
  const section = document.getElementById("nasil-calisir");
  if (!section) return;
  const bounds = section.getBoundingClientRect();
  if (bounds.bottom < -window.innerHeight * .2 || bounds.top > window.innerHeight * 1.2) return;
  const targetY = window.innerHeight * .5;
  let nearest = 0;
  let nearestDistance = Infinity;
  storySteps.forEach(function (step, index) {
    const rect = step.getBoundingClientRect();
    const distance = Math.abs(rect.top + rect.height / 2 - targetY);
    if (distance < nearestDistance) { nearestDistance = distance; nearest = index; }
  });
  setActiveStep(nearest);
}

function updateScrollExperience() {
  scrollFrame = 0;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (scrollProgress) scrollProgress.style.transform = "scaleX(" + Math.min(1, window.scrollY / maxScroll) + ")";

  ribbonPaths.forEach(function (path) {
    const length = ribbonLengths.get(path);
    if (!length) return;
    const rect = path.closest("svg").getBoundingClientRect();
    const progress = reducedMotion ? 1 : Math.max(0, Math.min(1, (window.innerHeight * .78 - rect.top) / (window.innerHeight * .62 + rect.height)));
    path.style.strokeDashoffset = String(length * (1 - progress));
  });

  if (!reducedMotion) {
    document.querySelectorAll("[data-parallax]").forEach(function (art) {
      const rect = art.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const travel = ((rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight) * -12;
      art.style.setProperty("--parallax-y", travel.toFixed(1) + "px");
    });
  }
  updateStoryFromScroll();
}

function scheduleScrollUpdate() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(updateScrollExperience);
}
window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
window.addEventListener("resize", scheduleScrollUpdate, { passive: true });
scheduleScrollUpdate();

const navLinks = [...document.querySelectorAll('.topbar nav a[href^="#"]')];
if (navLinks.length && "IntersectionObserver" in window) {
  let activeNavId = "top";
  const navObserver = new IntersectionObserver(function (entries) {
    const entering = entries.filter(function (entry) { return entry.isIntersecting; });
    if (entering.length) activeNavId = entering[entering.length - 1].target.id;
    else if (entries.some(function (entry) { return entry.target.id === activeNavId; })) activeNavId = "";
    navLinks.forEach(function (link) {
      const current = link.hash === "#" + activeNavId;
      link.classList.toggle("is-current", current);
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-40% 0px -50% 0px" });
  ["top", "yakinda"].forEach(function (id) {
    const section = document.getElementById(id);
    if (section) navObserver.observe(section);
  });
}

const stage = document.getElementById("phone");
if (stage && !reducedMotion) {
  stage.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    stage.style.setProperty("--px", Math.max(-1, Math.min(1, x * 2)).toFixed(2));
    stage.style.setProperty("--py", Math.max(-1, Math.min(1, y * 2)).toFixed(2));
  });
  stage.addEventListener("pointerleave", function () {
    stage.style.setProperty("--px", "0");
    stage.style.setProperty("--py", "0");
  });
}

const cursor = document.getElementById("cursor-orb");
if (cursor && finePointer && !reducedMotion) {
  document.body.classList.add("has-custom-cursor");
  window.addEventListener("pointermove", function (event) {
    cursor.style.left = event.clientX + "px";
    cursor.style.top = event.clientY + "px";
    cursor.classList.add("is-visible");
  }, { passive: true });
  document.addEventListener("pointerover", function (event) {
    if (event.target.closest("a, button, [role=tab], .feature-hit")) cursor.classList.add("is-hover");
  });
  document.addEventListener("pointerout", function (event) {
    if (event.target.closest("a, button, [role=tab], .feature-hit")) cursor.classList.remove("is-hover");
  });

  document.querySelectorAll(".magnetic").forEach(function (element) {
    element.addEventListener("pointermove", function (event) {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      element.style.transform = "translate3d(" + (x * .08).toFixed(1) + "px," + (y * .12).toFixed(1) + "px,0)";
    });
    element.addEventListener("pointerleave", function () { element.style.transform = ""; });
  });
}



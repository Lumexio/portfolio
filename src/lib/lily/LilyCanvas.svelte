<script>
  import { onMount } from 'svelte';
  import { lilyRenderer } from './lily.js';

  /** Element whose box the flower fills; the canvas itself covers the whole hero. */
  export let anchor;

  let canvas;
  let ready = false;

  onMount(() => {
    const ctx = canvas.getContext('2d');
    const haloCanvas = document.createElement('canvas');
    const haloCtx = haloCanvas.getContext('2d');
    const renderer = lilyRenderer();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(pointer: fine)');
    const FONT = '"Martian Mono", ui-monospace, monospace';

    const ZOOM = 1.2;
    let cw = 7, ch = 14, fontSize = 12, view = {};
    let raf = 0, sized = false, visible = true, last = 0, start = performance.now();
    let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;

    function resize() {
      const cr = canvas.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
      const { width, height } = cr;
      if (!width || !height || !ar.width || !ar.height) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // smaller glyphs on narrow screens: about 70+ columns across the flower keeps it detailed
      fontSize = Math.max(7, Math.min(12, ar.height / 58, ar.width / 49));
      ctx.font = `${fontSize}px ${FONT}`;
      cw = ctx.measureText('@').width;
      ch = cw * 2; // the renderer assumes terminal-shaped cells, twice as tall as wide
      renderer.setSize(Math.floor(width / cw), Math.floor(height / ch));
      haloCanvas.width = Math.floor(width / cw);
      haloCanvas.height = Math.floor(height / ch);
      // flower placement in cells, taken from the anchor's box inside the canvas
      const bw = ar.width / cw, bh = ar.height / ch;
      view = {
        cx: (ar.left - cr.left) / cw + bw / 2,
        cy: (ar.top - cr.top) / ch + bh / 2 + bh * 0.04,
        S: Math.min(bw * 0.62, bh * 1.9) * ZOOM,
        hw: bw / 2,
        hh: bh / 2,
      };
      sized = true;
      if (reduce.matches) draw(1.3);
    }

    function draw(t) {
      if (!sized) return; // layout has not given the canvas a size yet
      const f = renderer.render(t, yaw, pitch, view);
      const w = f.W * cw, h = f.H * ch;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      haloCtx.putImageData(f.halo, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(haloCanvas, 0, 0, w, h);
      ctx.font = `${fontSize}px ${FONT}`;
      ctx.textBaseline = 'top';
      let style = '';
      for (let i = 0; i < f.chars.length; i++) {
        const c = f.chars[i];
        if (c === ' ') continue;
        const next = `rgb(${f.fg[i * 3]},${f.fg[i * 3 + 1]},${f.fg[i * 3 + 2]})`;
        if (next !== style) ctx.fillStyle = style = next;
        ctx.fillText(c, (i % f.W) * cw, Math.floor(i / f.W) * ch + ch * 0.25);
      }
      ready = true;
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 1000 / 30) return;
      last = now;
      yaw += (targetYaw - yaw) * 0.06;
      pitch += (targetPitch - pitch) * 0.06;
      draw((now - start) / 1000);
    }

    function play() {
      cancelAnimationFrame(raf);
      if (reduce.matches) draw(1.3);
      else raf = requestAnimationFrame(loop);
    }

    function onPointer(e) {
      if (!fine.matches) return;
      targetYaw = (e.clientX / innerWidth - 0.5) * 0.8;
      targetPitch = (e.clientY / innerHeight - 0.5) * 0.2;
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    ro.observe(anchor);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(canvas);
    addEventListener('pointermove', onPointer);
    reduce.addEventListener('change', play);
    // re-measure once the web font replaces the fallback
    document.fonts?.ready.then(resize);

    resize();
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener('pointermove', onPointer);
      reduce.removeEventListener('change', play);
    };
  });
</script>

<canvas bind:this="{canvas}" class:ready aria-hidden="true"></canvas>

<style>
  /* Full window width behind the hero, running under the next section and fading out there,
     so the art has no visible edges. The parent must be position: relative. */
  canvas {
    position: absolute;
    top: 0;
    left: 50%;
    z-index: -1;
    display: block;
    width: 100vw;
    height: calc(100% + var(--space-6));
    transform: translateX(-50%);
    pointer-events: none;
    -webkit-mask-image: linear-gradient(to bottom, var(--void) 72%, transparent);
    mask-image: linear-gradient(to bottom, var(--void) 72%, transparent);
    opacity: 0;
    transition: opacity var(--reveal) ease-out;
  }
  canvas.ready {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    canvas {
      transition: none;
    }
  }
</style>

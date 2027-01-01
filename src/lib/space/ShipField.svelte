<script>
  import { onMount } from 'svelte';

  let canvas;
  let opacity = 0;
  let artView = false; // "Hide text": fades the page text so the ASCII art shows at full brightness
  let redraw = () => {};

  function toggleArt() {
    artView = !artView;
    document.body.classList.toggle('art-view', artView);
    redraw();
  }

  onMount(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(pointer: fine)');
    const FONT = '"Martian Mono", ui-monospace, monospace';
    const hero = document.querySelector('.hero');

    let ships = null, renderer = null, loading = false; // loaded on first scroll past the hero
    let cw = 7, ch = 14, fontSize = 12, sized = false, cleared = true;
    let raf = 0, last = 0, prev = performance.now(), start = prev;
    let camZ = 0, target = 0, pointer = null, column = 0.6;
    const excite = [0, 0, 0, 0];

    const clamp01 = (x) => Math.min(1, Math.max(0, x));

    /** Layer fades in as the hero leaves; the camera's flight maps to the scroll below the hero. */
    function readScroll() {
      const heroH = hero ? hero.offsetHeight : innerHeight;
      const max = document.documentElement.scrollHeight - innerHeight;
      opacity = clamp01((scrollY - heroH * 0.35) / (heroH * 0.45));
      target = -clamp01((scrollY - heroH * 0.5) / Math.max(1, max - heroH * 0.5)) * ships.FLIGHT;
    }

    function load() {
      if (loading) return;
      loading = true;
      import('./ships.js').then((mod) => {
        ships = mod;
        renderer = mod.shipRenderer();
        resize();
        camZ = target = 0;
        readScroll();
        camZ = target;
        kick();
      });
    }

    function resize() {
      if (!renderer) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // smaller glyphs on narrow screens: about 70+ columns across keeps the models detailed
      fontSize = Math.max(7, Math.min(12, innerWidth / 49));
      ctx.font = `${fontSize}px ${FONT}`;
      cw = ctx.measureText('@').width;
      ch = cw * 2; // terminal-shaped cells, twice as tall as wide
      renderer.setSize(Math.floor(innerWidth / cw), Math.floor(innerHeight / ch));
      // where the text column ends, so ships can be bright only in the empty margins
      const section = document.getElementById('projects');
      if (section) {
        const pad = parseFloat(getComputedStyle(section).paddingLeft) || 0;
        column = (section.getBoundingClientRect().width / 2 - pad) / (innerWidth / 2);
      }
      sized = true;
      if (reduce.matches) kick();
    }

    function draw(t) {
      const f = renderer.render(t, camZ, excite, artView ? -1 : column);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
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
      cleared = false;
    }

    function step(now) {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      if (!ships) {
        // nothing to draw until the reader scrolls past the hero
        if (scrollY > (hero ? hero.offsetHeight : innerHeight) * 0.3) load();
        return;
      }
      readScroll();
      if (opacity <= 0) {
        if (!cleared) { ctx.clearRect(0, 0, canvas.width, canvas.height); cleared = true; }
        return;
      }
      if (!sized) return;
      if (reduce.matches) {
        camZ = target;
        draw(2);
        return;
      }
      camZ += (target - camZ) * Math.min(1, dt * 2); // smooth flight
      const hit = pointer && fine.matches ? renderer.hovered(Math.floor(pointer[0] / cw), Math.floor(pointer[1] / ch)) : -1;
      ships.react(excite, hit, dt);
      draw((now - start) / 1000);
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 30) return;
      last = now;
      step(now);
    }

    // reduced motion: no animation loop, just redraw when the reader scrolls or resizes
    function kick() {
      if (!reduce.matches) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    }

    function play() {
      cancelAnimationFrame(raf);
      if (reduce.matches) kick();
      else raf = requestAnimationFrame(loop);
    }

    const onPointer = (e) => (pointer = [e.clientX, e.clientY]);
    const onLeave = () => (pointer = null);
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', resize);
    addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    reduce.addEventListener('change', play);
    document.fonts?.ready.then(resize);
    redraw = kick;
    play();

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', kick);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      reduce.removeEventListener('change', play);
      document.body.classList.remove('art-view');
    };
  });
</script>

<canvas bind:this="{canvas}" style="opacity: {opacity}" aria-hidden="true"></canvas>

{#if opacity > 0.5 || artView}
  <button type="button" class="art-toggle" aria-pressed="{artView}" on:click="{toggleArt}">
    {artView ? 'Show text' : 'Hide text'}
  </button>
{/if}

<style>
  /* Fixed behind all content, below the hero lily. Decorative only. */
  canvas {
    position: fixed;
    inset: 0;
    z-index: -2;
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .art-toggle {
    position: fixed;
    right: max(var(--space-2), env(safe-area-inset-right));
    bottom: max(var(--space-2), env(safe-area-inset-bottom));
    z-index: 10;
    min-height: 2.75rem; /* comfortable tap target */
    padding: 0 var(--space-2);
    border: var(--stroke) solid var(--line);
    border-radius: var(--radius-s);
    background: var(--plum);
    color: var(--paper);
    font-family: var(--font-display);
    font-size: var(--step--1);
    cursor: pointer;
    transition: border-color var(--quick);
  }

  .art-toggle:hover {
    border-color: var(--neon);
  }
</style>

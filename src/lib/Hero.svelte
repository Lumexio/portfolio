<script>
  import LilyCanvas from './lily/LilyCanvas.svelte';

  let stage;
</script>

<header class="hero wrap">
  <div class="intro">
    <h1>Francisco Salazar Mendoza</h1>
    <p class="lede">
      Full-stack developer. I design, build and ship software products: the API, the web, desktop and
      Android apps, and the server they run on. Four of them are live.
    </p>
    <p class="actions">
      <a class="primary" href="#projects">See the live products</a>
      <a href="mailto:lumexio.dev@gmail.com">lumexio.dev@gmail.com</a>
    </p>
  </div>

  {#if stage}<LilyCanvas anchor="{stage}" />{/if}

  <figure class="art">
    <div
      class="stage"
      bind:this="{stage}"
      role="img"
      aria-label="A pink lily drawn in text characters, slowly turning among small stars"
    ></div>
    <figcaption>Drawn in text characters by a 3D renderer I wrote, running live in your browser.</figcaption>
  </figure>
</header>

<style>
  .hero {
    min-height: 100svh;
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    align-items: center;
    gap: var(--space-4);
    padding-block: var(--space-4);
    position: relative; /* the lily canvas is positioned against the hero */
  }

  .intro {
    position: relative;
    z-index: 1;
  }

  h1 {
    font-size: var(--step-name);
    font-weight: 600;
    font-variation-settings: 'wdth' 112.5;
    letter-spacing: -0.035em;
    line-height: 0.95;
    text-wrap: balance;
  }

  .lede {
    margin-top: var(--space-3);
    max-width: 30rem;
    font-size: var(--step-2);
    line-height: 1.4;
    color: var(--haze);
  }

  .actions {
    margin-top: var(--space-4);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    font-size: var(--step-0);
  }

  .primary {
    display: inline-block;
    padding: 0.8em 1.3em;
    border-radius: var(--radius-s);
    background: var(--neon);
    color: var(--void);
    font-family: var(--font-display);
    font-weight: 600;
    text-decoration: none;
    transition: background-color var(--quick);
  }

  .primary:hover {
    background: var(--paper);
  }

  .art {
    /* the flower's box: bleeds into the column gap and out to the right edge of the window */
    margin: 0 calc(-1 * (max(0px, (100vw - var(--page)) / 2) + var(--gutter))) 0 calc(-1 * var(--space-4));
    height: min(86svh, 50rem);
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .stage {
    min-height: 0;
  }

  figcaption {
    justify-self: end;
    max-width: 24rem;
    margin-right: calc(max(0px, (100vw - var(--page)) / 2) + var(--gutter));
    text-align: right;
    font-size: var(--step--1);
    color: var(--haze);
  }

  @media (max-width: 56rem) {
    .hero {
      min-height: auto;
      grid-template-columns: minmax(0, 1fr);
      padding-block: var(--space-5) var(--space-3);
    }

    .art {
      margin-inline: calc(-1 * var(--gutter));
      height: min(88vw, 32rem); /* the flower is width-limited on phones; a tighter box wastes less space */
    }

    figcaption {
      justify-self: start;
      margin-inline: var(--gutter);
      text-align: left;
    }
  }
</style>

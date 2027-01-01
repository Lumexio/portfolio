<script>
  import { projects } from './projects.js';
  const domain = (url) => new URL(url).hostname;
</script>

<section id="projects" class="wrap" aria-labelledby="projects-title">
  <h2 id="projects-title">Live products</h2>
  <p class="intro">I built and run all four. Each row lists what it does, where it runs and what it is made of.</p>

  <ol class="list">
    {#each projects as p (p.id)}
      <li class="project">
        <div class="head">
          <h3>{p.name}</h3>
          <p class="status">{p.status}</p>
          <a class="visit" href="{p.url}" rel="noopener">Visit {domain(p.url)}</a>
        </div>

        <div class="body">
          <p class="what">{p.what}</p>
          {#if p.highlight}<p class="highlight">{p.highlight}</p>{/if}

          <dl class="facts">
            <div>
              <dt>Runs on</dt>
              <dd>{p.platforms}</dd>
            </div>
            {#each Object.entries(p.stack) as [layer, tech]}
              <div>
                <dt>{layer}</dt>
                <dd>
                  <ul class="tech">
                    {#each tech as t}<li>{t}</li>{/each}
                  </ul>
                </dd>
              </div>
            {/each}
          </dl>
        </div>
      </li>
    {/each}
  </ol>

  <p class="ops">
    StockMachine, MerchantGo and QuiroMedic share one Linux server that I set up and maintain. Each
    product runs in its own Docker Compose stack behind nginx, and Caddy routes every domain to the right
    one over HTTPS. Windows, Linux and Android builds are published through GitHub Releases.
  </p>
</section>

<style>
  section {
    padding-block: var(--space-6) var(--space-5);
  }

  .intro {
    margin-top: var(--space-2);
    max-width: var(--measure);
    color: var(--haze);
  }

  .list {
    list-style: none;
    margin: var(--space-5) 0 0;
    padding: 0;
  }

  .project {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
    gap: var(--space-2) var(--space-4);
    padding-block: var(--space-4);
    border-top: var(--stroke) solid var(--line);
  }

  .project:last-child {
    border-bottom: var(--stroke) solid var(--line);
  }

  .status {
    margin-top: var(--space-1);
    font-size: var(--step-0);
    color: var(--lime);
  }

  .status::before {
    content: '';
    display: inline-block;
    width: 0.5em;
    height: 0.5em;
    margin-right: 0.5em;
    border-radius: 50%;
    background: currentColor;
    vertical-align: 0.05em;
  }

  .visit {
    display: inline-block;
    margin-top: var(--space-2);
    font-size: var(--step-0);
  }

  .what {
    max-width: var(--measure);
  }

  .highlight {
    margin-top: var(--space-1);
    max-width: var(--measure);
    color: var(--haze);
  }

  .facts {
    margin: var(--space-3) 0 0;
    display: grid;
    gap: var(--space-1);
    font-size: var(--step-0);
  }

  .facts > div {
    display: grid;
    grid-template-columns: 6rem minmax(0, 1fr);
    gap: var(--space-2);
    align-items: baseline;
  }

  dt {
    color: var(--haze);
  }

  dd {
    margin: 0;
  }

  .tech {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }

  .tech li {
    padding: 0.1em 0.55em;
    border: var(--stroke) solid var(--line);
    border-radius: var(--radius-s);
    background: var(--plum);
  }

  .ops {
    margin-top: var(--space-4);
    max-width: var(--measure);
    color: var(--haze);
  }

  @media (max-width: 48rem) {
    .project {
      grid-template-columns: minmax(0, 1fr);
    }

    .facts > div {
      grid-template-columns: minmax(0, 1fr);
      gap: 0.25rem;
    }
  }
</style>

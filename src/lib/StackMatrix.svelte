<script>
  import { projects, matrixRows, uses } from './projects.js';
</script>

<section id="stack" class="wrap" aria-labelledby="stack-title">
  <h2 id="stack-title">Where I have used each technology</h2>
  <p class="intro">A mark means the technology ships in that product today.</p>

  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th scope="col"><span class="visually-hidden">Technology</span></th>
          {#each projects as p (p.id)}
            <th scope="col">
              <span class="long">{p.name}</span>
              <span class="short" aria-hidden="true">{p.short}</span>
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each matrixRows as row (row.label)}
          <tr>
            <th scope="row">{row.label}</th>
            {#each projects as p (p.id)}
              <td>
                {#if uses(p, row)}
                  <span class="mark" aria-hidden="true"></span><span class="visually-hidden">Used</span>
                {:else}
                  <span class="visually-hidden">Not used</span>
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  section {
    padding-block: var(--space-5);
  }

  .intro {
    margin-top: var(--space-2);
    color: var(--haze);
  }

  .scroll {
    margin-top: var(--space-4);
    overflow-x: auto;
  }

  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: var(--step-0);
  }

  thead th:first-child {
    width: 30%;
  }

  th,
  td {
    padding: 0.55rem var(--space-2);
    border-bottom: var(--stroke) solid var(--line);
  }

  thead th {
    font-weight: 500;
    color: var(--haze);
    text-align: center;
    vertical-align: bottom;
  }

  tbody th {
    font-weight: 400;
    text-align: left;
    white-space: nowrap;
  }

  td {
    text-align: center;
  }

  tbody tr:hover {
    background: var(--plum);
  }

  .mark {
    display: inline-block;
    width: 0.75rem;
    height: 0.75rem;
    border-radius: var(--radius-s);
    background: var(--neon);
  }

  .short {
    display: none;
  }

  @media (max-width: 40rem) {
    table {
      font-size: var(--step--1);
    }

    thead th:first-child {
      width: 36%;
    }

    th,
    td {
      padding-inline: 0.25rem;
    }

    tbody th {
      white-space: normal;
    }

    .long {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }

    .short {
      display: inline;
    }
  }
</style>

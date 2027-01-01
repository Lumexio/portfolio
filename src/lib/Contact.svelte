<footer id="contact" class="wrap" aria-labelledby="contact-title">
  <h2 id="contact-title">Contact</h2>
  <p class="intro">Email is the quickest way to reach me.</p>
  <ul class="links">
    <li><a class="email" href="mailto:lumexio.dev@gmail.com">lumexio.dev@gmail.com</a></li>
    <li><a href="https://github.com/Lumexio" rel="noopener">GitHub</a></li>
    <li><a href="https://www.linkedin.com/in/francisco-salazar-mendoza/" rel="noopener">LinkedIn</a></li>
  </ul>
</footer>

<style>
  footer {
    padding-block: var(--space-5) var(--space-6);
  }

  .intro {
    margin-top: var(--space-2);
    color: var(--haze);
  }

  .links {
    list-style: none;
    margin: var(--space-3) 0 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2) var(--space-4);
  }

  .email {
    font-family: var(--font-display);
    font-size: clamp(var(--step-0), 5.4vw, var(--step-2));
    overflow-wrap: anywhere;
  }
</style>

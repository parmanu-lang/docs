import "@angular/compiler";
import {
  Component,
  signal,
  provideZonelessChangeDetection,
  afterEveryRender,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

@Component({
  selector: "docs-root",
  template: `
    <header>
      <button
        class="mobile"
        aria-label="Toggle chapters"
        (click)="open = !open"
      >
        ☰
      </button>
      <a class="brand" [href]="link('quickstart')"
        ><svg width="36" height="36" viewBox="-20 -20 40 40" aria-hidden="true">
          @for (a of [0, 60, 120]; track a) {
            <ellipse
              rx="18"
              ry="7"
              [attr.transform]="'rotate(' + a + ')'"
              stroke="currentColor"
              stroke-width="1.8"
              fill="none"
            />
          }
          <circle r="3" fill="currentColor" /></svg
        >Parmanu <span>Docs</span></a
      >
      <select
        aria-label="Documentation version"
        [value]="version"
        (change)="switchTo($event.target.value)"
      >
        <option value="main">main · Development</option>
        <option value="v0.1.0-dev">v0.1.0-dev · Prerelease</option>
      </select>
      <div class="search">
        <input
          #search
          type="search"
          aria-label="Search documentation"
          placeholder="Search documentation     /"
          [value]="q"
          (input)="q = search.value"
          (keydown.escape)="q = ''"
        />
        @if (q.trim()) {
          <div class="results">
            @for (r of results(); track r.id) {
              <a [href]="link(r.id)" (click)="close()"
                >{{ r.title }}<small>{{ r.preview }}</small></a
              >
            } @empty {
              <p>No matching pages</p>
            }
          </div>
        }
      </div>
      <button aria-label="Switch color theme" (click)="theme()">◐</button>
      <a href="https://github.com/parmanu-lang/parmanu">GitHub ↗</a>
    </header>
    @if (error()) {
      <p role="alert">Could not load this edition. Reload to retry.</p>
    }
    @if (current(); as page) {
      <div class="layout">
        <nav [class.open]="open">
          @for (p of pages; track p.id; let i = $index) {
            @if (groups[i]) {
              <h4>{{ groups[i] }}</h4>
            }
            <a
              [attr.aria-current]="p === page ? 'page' : null"
              [href]="link(p.id)"
              (click)="close()"
              >{{ p.title }}</a
            >
          }
        </nav>
        <main>
          <div class="meta">
            Parmanu / {{ page.title }}
            <b>{{ version === "main" ? "Development" : "Prerelease" }}</b>
          </div>
          @if (page.id === "install") {
            <p class="notice">
              <b>Deprecated</b> Separate cross-compilers apply to v0.1.0-dev
              only. Development builds use --target.
            </p>
          }
          @if (
            ["language", "ownership", "packages", "documentation"].includes(
              page.id
            )
          ) {
            <p class="notice">
              <b>Specification</b> Some features are planned.
              <a [href]="link('status')">Check implementation status</a>.
            </p>
          }
          <article [innerHTML]="page.html"></article>
          <footer>
            <a [href]="page.source">View source ↗</a>
            @if (pages[index + 1]; as next) {
              <a [href]="link(next.id)">Next · {{ next.title }} →</a>
            }
          </footer>
        </main>
        <aside>
          <h4>On this page</h4>
          @for (h of headings(); track h.slug) {
            <a [href]="link(page.id) + '/' + h.slug">{{ h.text }}</a>
          }
        </aside>
      </div>
    }
  `,
  host: {
    "(window:hashchange)": "load()",
    "(document:keydown)": "shortcut($event)",
  },
})
class Docs {
  version = "";
  pages = [];
  current = signal(null);
  headings = signal([]);
  error = signal(false);
  groups = { 0: "Get started", 3: "The language", 7: "Guides", 10: "Internals" };
  index = 0;
  open = false;
  q = "";
  render = false;
  request = 0;

  constructor() {
    afterEveryRender(() => {
      if (!this.render) return;
      this.render = false;
      const seen = new Set();
      const headings = Array.from(
        document.querySelectorAll("article h2, article h3"),
      ).map((el) => {
        const text = el.textContent;
        const base = text
          .toLowerCase()
          .replace(/[^\p{L}\p{N} _-]/gu, "")
          .replaceAll(" ", "-");
        let slug = base;
        for (let n = 1; seen.has(slug); n++) slug = base + "-" + n;
        seen.add(slug);
        el.id = slug;
        return { slug, text, level: el.tagName };
      });
      this.headings.set(headings.filter((h) => h.level === "H2"));
      document.querySelectorAll("pre").forEach((pre) => {
        if (pre.querySelector("button")) return;
        const button = document.createElement("button");
        const code = pre.textContent;
        button.textContent = "Copy";
        button.onclick = async () => {
          try {
            await navigator.clipboard.writeText(code);
            button.textContent = "Copied";
          } catch {
            button.textContent = "Select manually";
          }
          setTimeout(() => (button.textContent = "Copy"), 1800);
        };
        pre.append(button);
      });
      const target = document.getElementById(location.hash.split("/")[3]);
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    });
    document.documentElement.classList.toggle(
      "dark",
      localStorage.theme === "dark",
    );
    this.load();
  }

  async load() {
    const seq = ++this.request;
    const [, edition, id] = location.hash.split("/");
    const version = edition === "v0.1.0-dev" ? edition : "main";
    this.close();
    if (this.version !== version) {
      try {
        const response = await fetch(version + ".json");
        const pages = await response.json();
        if (seq !== this.request) return;
        this.pages = pages;
        this.version = version;
        this.error.set(false);
      } catch {
        if (seq === this.request) this.error.set(true);
        return;
      }
    }
    this.index = Math.max(
      0,
      this.pages.findIndex((p) => p.id === id),
    );
    const page = this.pages[this.index];
    this.render = true;
    this.current.set(page);
    document.title = page.title + " · Parmanu " + version;
  }

  link(id) {
    return "#/" + this.version + "/" + id;
  }
  switchTo(v) {
    location.hash = "/" + v + "/" + (this.current()?.id || "quickstart");
  }
  close() {
    this.q = "";
    this.open = false;
  }
  theme() {
    localStorage.theme = document.documentElement.classList.toggle("dark")
      ? "dark"
      : "light";
  }
  shortcut(e) {
    if (e.key === "/" && e.target.tagName !== "INPUT") {
      e.preventDefault();
      document.querySelector("input").focus();
    }
    if (e.key === "Escape") this.close();
  }
  results() {
    const query = this.q.trim().toLowerCase();
    return this.pages.flatMap((p) => {
      const text =
        p.title + " " + p.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      const at = text.toLowerCase().indexOf(query);
      return at < 0
        ? []
        : [{ ...p, preview: text.slice(Math.max(0, at - 24), at + 75) }];
    });
  }
}
bootstrapApplication(Docs, { providers: [provideZonelessChangeDetection()] });

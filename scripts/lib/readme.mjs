const badge = (link) => {
  const label = encodeURIComponent(link.label.replaceAll("-", "--").replaceAll(" ", "_"));
  return `<a href="${link.url}"><img alt="${link.label}" src="https://img.shields.io/badge/${label}-${link.color}?style=flat-square&logo=${link.logo}&logoColor=white"></a>`;
};

// A <picture> that follows the viewer's GitHub theme.
const themed = (base, alt, width = "100%") => `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/${base}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/${base}-light.svg">
  <img src="./assets/${base}-dark.svg" alt="${alt}" width="${width}">
</picture>`;

const attr = (s) => String(s).replaceAll("&", "&amp;").replaceAll('"', "&quot;");

function yaml(value, indent = 0) {
  const sp = " ".repeat(indent);
  return Object.entries(value)
    .map(([key, v]) => {
      if (Array.isArray(v)) return `${sp}${key}:\n${v.map((item) => `${sp}  - ${item}`).join("\n")}`;
      if (v && typeof v === "object") return `${sp}${key}:\n${yaml(v, indent + 2)}`;
      return `${sp}${key}: ${v}`;
    })
    .join("\n");
}

function requirements(groups) {
  return groups.map((g) => `# ${g.group}\n${g.items.join("  ")}`).join("\n\n");
}

function projectGrid(projects) {
  const cells = projects.map(
    (p) => `<td width="50%"><a href="${p.url}">${themed(`cards/${p.id}`, attr(`${p.name}: ${p.metric} ${p.metricLabel}`))}</a></td>`
  );
  const rows = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(`<tr>\n${cells.slice(i, i + 2).join("\n")}\n</tr>`);
  return `<table>\n${rows.join("\n")}\n</table>`;
}

function research(r) {
  if (!r) return "";
  const items = r.threads.map((th) => `- **${th.name}**: ${th.detail}`).join("\n");
  return `### \`$ cat research/open_questions.md\` &nbsp;·&nbsp; what I'm researching

${r.intro}

${items}
`;
}

function hackathons(h) {
  if (!h) return "";
  const width = Math.max(...h.log.map((e) => e.role.length));
  const log = h.log.map((e) => `[${e.year}] ${e.role.padEnd(width)}  ${e.event}`).join("\n");
  const rec = h.recognitions?.length ? `\n<sub>Also: ${h.recognitions.join(" · ")}</sub>\n` : "";
  return `### \`$ tail hackathons.log\` &nbsp;·&nbsp; weekends well spent

${h.intro}

\`\`\`log
${log}
[next] ???       your hackathon, if you need a KG person
\`\`\`
${rec}`;
}

function kgLive(config) {
  const k = config.kgLive;
  if (!k) return "";
  return `### \`kg$ build --incremental --watch\` &nbsp;·&nbsp; a knowledge graph building itself

${themed("kg-live", attr(`Animation: ${k.sources.map((s) => s.id).join(", ")} stream triples into a graph across ${k.domains.join(", ")}; an agent then answers ${k.queries.map((q) => `"${q.ask}"`).join(" and ")} by walking multi-hop paths with citations`))}

<sub>${k.caption}</sub>

`;
}

export function readme(config) {
  const p = config.profile;
  const me = p.short ?? p.name.split(" ")[0];
  const handle = p.handle ?? me.toLowerCase();
  const links = [...config.links];
  if (p.email) links.push({ label: "Email", url: `mailto:${p.email}`, logo: "gmail", color: "EA4335" });
  const contact = p.email ? { label: p.email, url: `mailto:${p.email}` } : p.contact;
  const hubs = config.graph.hubs.map((h) => h.name).join(", ");
  const career = config.career.map((c) => c.title).join(", ");

  return `<!-- Generated from profile.json by scripts/build.mjs. Edit the JSON, not this file. -->
<div align="center">

${themed("hero", attr(`${p.name} — ${p.headline}. ${p.tagline}`))}

${links.map(badge).join(" ")}

</div>

### \`$ cat model_card.yaml\`

\`\`\`yaml
${yaml({ model_id: `${p.username}/${handle}`, ...config.modelCard })}
\`\`\`

### \`neo4j$ MATCH (me)-[*]->(work)\` &nbsp;·&nbsp; my work as a knowledge graph

${themed("graph", attr(`Knowledge graph: ${me} linked to ${config.graph.hubs.length} areas (${hubs}), each linked to the work built in it and the tools it uses`))}

${research(config.research)}
### \`$ ls ./graphs\` &nbsp;·&nbsp; selected work

${projectGrid(config.projects)}

<sub>${config.projectsNote ?? ""}</sub>

### \`>>> ${handle}.fit()\` &nbsp;·&nbsp; training log

${themed("career", attr(`Career as a rising training curve: ${career}`))}

${hackathons(config.hackathons)}
<details>
<summary><b><code>$ cat requirements.txt</code></b> &nbsp;·&nbsp; tech stack</summary>

\`\`\`python
${requirements(config.requirements)}
\`\`\`

</details>

${kgLive(config)}<div align="center">

<br>

**${p.status}** → [${contact.label}](${contact.url})

<sub><code>${p.signoff ?? ""}</code></sub>

</div>
`;
}

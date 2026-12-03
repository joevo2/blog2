import { readdir, readFile, writeFile } from "node:fs/promises";
import { kebabCase } from "lodash-es";
import { markdownToPortableText } from "emdash/client";
import { parse } from "yaml";

const categories = new Map();
const tags = new Map();
const redirects = {};
const content = { pages: [], posts: [] };

function terms(labels, registry) {
  return [...new Set(labels.map((label) => {
    const slug = kebabCase(label);
    if (!registry.has(slug)) registry.set(slug, { slug, label });
    return slug;
  }))];
}

function stableKeys(value, key = "content") {
  if (Array.isArray(value)) {
    value.forEach((child, index) => stableKeys(child, key + "-" + index));
  } else if (value && typeof value === "object") {
    if ("_key" in value) value._key = key;
    const definitions = new Map((value.markDefs ?? []).map((mark, index) => [mark._key, key + "-markDefs-" + index]));
    for (const span of [...(value.children ?? []), ...(Array.isArray(value.content) ? value.content : [])]) {
      if (span.marks) span.marks = span.marks.map((mark) => definitions.get(mark) ?? mark);
    }
    for (const [name, child] of Object.entries(value)) stableKeys(child, key + "-" + name);
  }
}

for (const collection of Object.keys(content)) {
  const directory = new URL("../content/" + collection + "/", import.meta.url);
  for (const filename of (await readdir(directory)).filter((name) => name.endsWith(".md")).sort()) {
    const source = await readFile(new URL(filename, directory), "utf8");
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!match) throw new Error("Invalid frontmatter in " + filename);
    const [, frontmatter, markdown] = match;
    const fields = parse(frontmatter);
    const parts = (fields.slug ?? "/" + collection + "/" + filename.slice(0, -3)).split("/").filter(Boolean);
    const slug = parts.at(-1) ?? "about";
    const path = "/" + parts.join("/");
    const canonical = "/" + collection + "/" + slug;
    if (path !== "/" && path !== canonical && !fields.draft) redirects[path] = canonical;
    const body = markdownToPortableText(markdown);
    stableKeys(body);
    const entry = {
      id: collection + "-" + slug,
      slug,
      status: fields.draft ? "draft" : "published",
      data: { title: fields.title, content: body },
    };
    if (collection === "posts") {
      entry.data.excerpt = fields.description ?? "";
      entry.data.original_date = new Date(fields.date).toISOString();
      entry.taxonomies = {
        category: terms(fields.category ? [fields.category] : [], categories),
        tag: terms(fields.tags ?? [], tags),
      };
    }
    content[collection].push(entry);
  }
}

const fields = [
  { slug: "title", label: "Title", type: "string", required: true, searchable: true },
  { slug: "content", label: "Content", type: "portableText", searchable: true },
];
const seed = {
  $schema: "https://emdashcms.com/seed.schema.json",
  version: "1",
  meta: { name: "Joel Yek" },
  settings: { title: "Joel Yek", tagline: "Web and mobile development, talks, and workshops." },
  collections: [
    { slug: "pages", label: "Pages", labelSingular: "Page", urlPattern: "/pages/{slug}", fields },
    {
      slug: "posts", label: "Posts", labelSingular: "Post", urlPattern: "/posts/{slug}",
      commentsEnabled: true,
      fields: [
        ...fields,
        { slug: "excerpt", label: "Description", type: "text" },
        { slug: "original_date", label: "Original publication date", type: "datetime" },
      ],
    },
  ].map((collection) => ({ ...collection, supports: ["drafts", "revisions", "preview", "search", "seo"] })),
  taxonomies: [
    { name: "category", label: "Categories", labelSingular: "Category", hierarchical: true, collections: ["posts"], terms: [...categories.values()] },
    { name: "tag", label: "Tags", labelSingular: "Tag", hierarchical: false, collections: ["posts"], terms: [...tags.values()] },
  ],
  content,
};
await writeFile(new URL("../seed/seed.json", import.meta.url), JSON.stringify(seed, null, 2) + "\n");
await writeFile(new URL("../src/legacy-routes.json", import.meta.url), JSON.stringify(redirects, null, 2) + "\n");

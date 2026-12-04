const path = require('node:path');
const yaml = require('js-yaml');
const markdownIt = require('markdown-it');

const md = markdownIt({ html: true });

// Images are resized at build time: every <img src="/assets/images/…"> in the
// built pages gets WebP copies in these widths, a srcset so the browser picks
// the size it needs, and lazy loading. The originals stay in assets/images/.
const IMAGE_WIDTHS = [400, 800, 1600];
// How wide an image shows: full width on phones, at most the 700px column.
// Templates can give their own `sizes` (the event cards do).
const IMAGE_SIZES = '(max-width: 768px) 100vw, 700px';

module.exports = async function (eleventyConfig) {
  const { default: Image, generateObject } = await import('@11ty/eleventy-img');

  async function optimiseImage(node) {
    const { src } = node.attrs;
    try {
      const metadata = await Image(path.join(__dirname, decodeURI(src)), {
        widths: IMAGE_WIDTHS,
        formats: ['webp'],
        outputDir: path.join(eleventyConfig.directories.output, 'img'),
        urlPath: '/img/',
      });
      const { img } = generateObject(metadata, {
        loading: 'lazy',
        decoding: 'async',
        sizes: IMAGE_SIZES,
        ...node.attrs,
      });
      node.attrs = img;
    } catch (error) {
      // A missing or unreadable file keeps its original tag instead of failing
      // the build, so a CMS edit never blocks a deploy.
      console.warn(`[images] ${src} left as is: ${error.message}`);
    }
  }

  eleventyConfig.htmlTransformer.addPosthtmlPlugin('html', () => async (tree) => {
    const jobs = [];
    tree.match({ tag: 'img' }, (node) => {
      if (node.attrs?.src?.startsWith('/assets/images/')) jobs.push(optimiseImage(node));
      return node;
    });
    await Promise.all(jobs);
    return tree;
  });

  // Enable YAML data files (e.g. src/_data/home.yml)
  eleventyConfig.addDataExtension('yml', (contents) => yaml.load(contents));

  // Events collection — all .md files under src/events/, sorted newest first
  eleventyConfig.addCollection('events', (collectionApi) =>
    collectionApi.getFilteredByGlob('src/events/*.md').reverse(),
  );

  // Upcoming events: date >= today (includes today), sorted soonest first
  eleventyConfig.addCollection('upcomingEvents', (collectionApi) => {
    const todayStr = new Date().toISOString().split('T')[0];
    return collectionApi
      .getFilteredByGlob('src/events/*.md')
      .filter(
        (post) => new Date(post.date).toISOString().split('T')[0] >= todayStr,
      )
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  });

  // Past events: date < today, sorted most recent first
  eleventyConfig.addCollection('pastEvents', (collectionApi) => {
    const todayStr = new Date().toISOString().split('T')[0];
    return collectionApi
      .getFilteredByGlob('src/events/*.md')
      .filter(
        (post) => new Date(post.date).toISOString().split('T')[0] < todayStr,
      )
      .reverse();
  });

  // Prev/next navigation for event posts (collection is newest-first)
  // "Previous" = up the list = newer event (lower index)
  // "Next"     = down the list = older event (higher index)
  eleventyConfig.addFilter('prevEvent', (collection, url) => {
    const i = collection.findIndex((e) => e.url === url);
    return i > 0 ? collection[i - 1] : null;
  });
  eleventyConfig.addFilter('nextEvent', (collection, url) => {
    const i = collection.findIndex((e) => e.url === url);
    return i !== -1 && i < collection.length - 1 ? collection[i + 1] : null;
  });

  // Render markdown strings from YAML data in templates: {{ value | markdownify }}
  eleventyConfig.addFilter('markdownify', (str) => md.render(str ?? ''));

  // Date filters for news posts
  eleventyConfig.addFilter('htmlDateString', (date) => {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  });
  eleventyConfig.addFilter('readableDate', (date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  });

  // Copy static assets from project root into the output folder
  eleventyConfig.addPassthroughCopy({ assets: 'assets' });
  eleventyConfig.addPassthroughCopy({ 'styles.css': 'styles.css' });
  eleventyConfig.addPassthroughCopy({ scripts: 'scripts' });
  eleventyConfig.addPassthroughCopy('CNAME');
  // Copy the CMS config and preview templates so they're served under /admin/
  eleventyConfig.addPassthroughCopy({
    'src/admin/config.yml': 'admin/config.yml',
    'src/admin/preview.js': 'admin/preview.js',
  });
  eleventyConfig.addPassthroughCopy({ 'styles.css': 'styles.css' });

  return {
    dir: {
      input: 'src',
      output: '_site',
      includes: '_includes',
    },
    templateFormats: ['njk', 'html', 'md'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
  };
};

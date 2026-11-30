const root = new URL('../', import.meta.url);
const main = document.querySelector('main');
const page = document.body.dataset.page;
const homeUrl = root.href;
const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const workUrl = id => new URL('works/?id=' + encodeURIComponent(id), root).href;
const characterUrl = id => new URL('characters/?id=' + encodeURIComponent(id), root).href;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
  node.append(...children.flat().filter(child => child != null));
  return node;
}

function show(...sections) {
  main.append(...sections.filter(Boolean));
}

function link(text, href, className) {
  return el('a', className ? { href, class: className } : { href }, text);
}

function heading(english, chinese, level = 'h2') {
  return el('div', { class: 'section-heading' },
    el(level, {}, chinese), el('span', { class: 'eyebrow', lang: 'en' }, english));
}

function section(english, chinese, content, id) {
  return el('section', id ? { class: 'editorial-section', id } : { class: 'editorial-section' },
    heading(english, chinese), content);
}

function paragraphs(lines) {
  return lines.filter(line => line.trim()).map(line => el('p', {}, line));
}

async function read(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('读取失败 ' + response.status);
  return response.json();
}

async function entry(group, id, filename) {
  if (!validId.test(id)) throw new Error('无效的条目编号');
  const folder = new URL('content/' + group + '/' + id + '/', root);
  const data = await read(new URL(filename + '.json', folder));
  return { ...data, id, folder };
}

function imageUrl(folder, path) {
  if (typeof path !== 'string' || !path.startsWith('images/')) return null;
  const url = new URL(path, folder);
  return url.href.startsWith(new URL('images/', folder).href) ? url.href : null;
}

function imageNode(src, alt, eager = false) {
  return el('img', { src, alt, loading: eager ? 'eager' : 'lazy', decoding: 'async' });
}

function art(data, asset, variant, label, eager = false) {
  const name = data.title || data.name;
  const placeholder = el('div', { class: 'art-placeholder' },
    variant === 'hero' ? el('span', { class: 'plate-grid', 'aria-hidden': 'true' },
      Array.from({ length: 8 }, () => el('span'))) : null,
    el('span', { class: 'plate-mark', 'aria-hidden': 'true' }),
    el('span', { class: 'plate-label' }, label),
    el('span', { class: 'plate-name', 'aria-hidden': 'true' }, data.subtitle || name));
  const frame = el('figure', { class: 'art art--' + variant }, placeholder);
  const url = imageUrl(data.folder, asset?.file);
  if (url) {
    const img = imageNode(url, asset.alt || name, eager);
    img.addEventListener('error', () => img.replaceWith(placeholder), { once: true });
    placeholder.replaceWith(img);
  }
  return frame;
}

function navigation() {
  const wordmark = () => el('a', { href: homeUrl, class: 'wordmark' },
    el('b', { lang: 'ja' }, '樹の魚'), el('span', { lang: 'en' }, 'TREEFISH'));
  const items = [
    ['', 'HOME', '首页'],
    ['works', 'WORKS', '漫画作品'],
    ['characters', 'CHARACTERS', '登场人物'],
    ['news', 'NEWS', '更新公告'],
    ['about', 'ABOUT', '关于作者']
  ];
  const nav = el('nav', { 'aria-label': '主导航' }, items.map(([id, en, zh]) => {
    const item = el('a', { href: homeUrl + (id ? '#' + id : '') },
      el('strong', { lang: 'en' }, en), el('span', {}, zh));
    if ((page === 'home' && !id) || (page === 'work' && id === 'works') ||
        (page === 'character' && id === 'characters')) item.setAttribute('aria-current', 'location');
    return item;
  }));
  document.querySelector('#header').append(el('div', { class: 'shell header-inner' }, wordmark(), nav));
  document.querySelector('#footer').append(el('div', { class: 'shell footer-inner' }, wordmark(),
    link('返回页首', '#header', 'text-link')));
}

function theme(work) {
  return work.theme === 'fault-line' ? 'theme-fault' : 'theme-human';
}

function hero(work, home = false) {
  return el('section', { class: 'hero ' + theme(work) },
    art(work, work.hero, 'hero', '宣传图待上传', true),
    el('div', { class: 'hero-caption' },
      el('div', {},
        el('p', { class: 'eyebrow' }, work.kind),
        el(home ? 'h2' : 'h1', {}, work.title),
        work.subtitle ? el('p', { class: 'hero-subtitle', lang: 'en' }, work.subtitle) : null),
      home ? link('查看作品', workUrl(work.id), 'solid-link') : null));
}

function workCard(work) {
  return el('article', { class: 'work-card ' + theme(work) },
    el('a', { href: workUrl(work.id), class: 'card-link' },
      art(work, work.cover, 'cover', '封面待上传'),
      el('div', { class: 'card-caption' },
        el('div', {}, el('h3', {}, work.title), el('p', {}, work.subtitle || work.kind)),
        el('span', { class: 'card-action', 'aria-hidden': 'true' }, '查看作品'))));
}

function characterCard(character, work) {
  return el('article', { class: 'character-card' },
    el('a', { href: characterUrl(character.id), class: 'card-link' },
      art(character, character.portrait, 'portrait', '立绘待上传'),
      el('div', { class: 'character-caption' },
        el('p', { class: 'eyebrow' }, '《' + work.title + '》'),
        el('h3', {}, character.name),
        el('span', { class: 'card-action', 'aria-hidden': 'true' }, '查看人物'))));
}

function updates(records, empty) {
  if (!records.length) return el('p', { class: 'quiet' }, empty);
  return el('ul', { class: 'updates' }, records.map(record =>
    el('li', {},
      el('time', { datetime: record.date }, record.date),
      el('div', {}, el('strong', {}, record.title), record.text ? el('p', {}, record.text) : null))));
}

function externalLink(item) {
  try {
    const url = new URL(item.url);
    if (['https:', 'http:'].includes(url.protocol)) return link(item.label, url.href, 'text-link');
  } catch {
    return null;
  }
  return null;
}

function about(author) {
  return el('div', { class: 'author' },
    el('div', {}, el('p', { class: 'author-name', lang: 'ja' }, '樹の魚'),
      el('span', { class: 'eyebrow', lang: 'en' }, 'TREEFISH')),
    el('div', { class: 'prose' }, paragraphs(author.bio), author.links.map(externalLink)));
}

function renderHome(site, works, characters) {
  const featured = works.get(site.featuredWork) || works.values().next().value;
  show(
    el('div', { class: 'masthead' },
      el('h1', { lang: 'ja' }, '樹の魚'),
      el('div', { class: 'masthead-aside' },
        el('strong', { lang: 'en' }, 'TREEFISH'),
        el('span', {}, '漫画官方网站'))),
    featured ? hero(featured, true) : null,
    section('WORKS', '漫画作品', el('div', { class: 'work-grid' }, [...works.values()].map(workCard)), 'works'),
    section('CHARACTERS', '登场人物', el('div', { class: 'character-grid' },
      [...characters.values()].filter(character => works.has(character.work))
        .map(character => characterCard(character, works.get(character.work)))), 'characters'),
    section('NEWS', '更新公告', updates(site.news, '暂无公告。'), 'news'),
    section('ABOUT', '关于作者', about(site.author), 'about')
  );
}

function renderWork(work, characters) {
  document.title = work.title + ' · 樹の魚';
  if (work.theme === 'fault-line') document.body.classList.add('work-fault');
  const summary = paragraphs(work.summary);
  const cast = work.characters.map(id => characters.get(id))
    .filter(character => character?.work === work.id);
  show(
    el('div', { class: 'crumb' }, link('漫画作品', homeUrl + '#works', 'text-link')),
    hero(work),
    section('OVERVIEW', '作品简介',
      el('div', { class: 'work-overview ' + theme(work) },
        art(work, work.cover, 'cover', '封面待上传'),
        el('div', { class: 'prose' },
          el('p', { class: 'eyebrow' }, work.kind),
          work.englishTitle ? el('p', { lang: 'en' }, work.englishTitle) : null,
          summary.length ? summary : el('p', { class: 'quiet' }, '简介待公开。')))),
    cast.length ? section('CHARACTERS', '登场人物', el('div', { class: 'character-grid' },
      cast.map(character => characterCard(character, work)))) : null,
    section('NEWS', '更新记录', updates(work.updates, '暂无更新。')),
    section('CHAPTERS', '章节目录', work.chapters.length
      ? el('ol', { class: 'chapter-list' }, work.chapters.map(chapter => el('li', {}, chapter.title)))
      : el('p', { class: 'quiet' }, '暂无公开章节。'))
  );
}

function gallery(character) {
  const dialog = el('dialog', { class: 'viewer', 'aria-labelledby': 'viewer-title' });
  const title = el('p', { id: 'viewer-title' });
  const close = el('button', { type: 'button', autofocus: '' }, '关闭');
  const stage = el('div', { class: 'viewer-stage' });
  dialog.append(el('div', { class: 'viewer-top' }, title, close), stage);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => stage.replaceChildren());

  const empty = el('p', { class: 'quiet', hidden: '' }, '暂无公开设计稿。');
  const groups = el('div');
  const sections = character.galleries.map(group => {
    const grid = el('div', { class: 'design-grid' });
    const block = el('div', { class: 'design-group' }, el('h3', {}, group.title), grid);
    for (const asset of group.images) {
      const thumbnail = imageUrl(character.folder, asset.file);
      if (!thumbnail) continue;
      const full = imageUrl(character.folder, asset.full) || thumbnail;
      const caption = asset.caption || asset.alt || group.title;
      const img = imageNode(thumbnail, asset.alt || caption);
      const button = el('button', { type: 'button', class: 'design-tile', 'aria-label': '放大查看 · ' + caption },
        img, el('span', {}, caption));
      img.addEventListener('error', () => {
        button.remove();
        if (!grid.childElementCount) block.remove();
        empty.hidden = groups.childElementCount > 0;
      }, { once: true });
      button.addEventListener('click', () => {
        const preview = imageNode(full, asset.alt || caption, true);
        preview.addEventListener('error', () => {
          if (preview.src !== thumbnail) preview.src = thumbnail;
          else preview.replaceWith(el('p', {}, '图片暂时无法加载。'));
        });
        title.textContent = caption;
        stage.replaceChildren(preview);
        dialog.showModal();
      });
      grid.append(button);
    }
    return grid.childElementCount ? block : null;
  }).filter(Boolean);

  groups.append(...sections);
  empty.hidden = sections.length > 0;
  return el('div', { class: 'designs' }, groups, empty, dialog);
}

function renderCharacter(character, work) {
  document.title = character.name + ' · 樹の魚';
  const facts = character.facts.filter(item => item.label.trim() && item.value.trim());
  const intro = paragraphs(character.intro);
  show(
    el('div', { class: 'crumb' },
      link('登场人物', homeUrl + '#characters', 'text-link'),
      el('span', { 'aria-hidden': 'true' }, '/'),
      link(work.title, workUrl(work.id), 'text-link')),
    el('section', { class: 'character-feature' },
      art(character, character.portrait, 'portrait', '主立绘待上传', true),
      el('div', { class: 'character-profile' },
        el('p', { class: 'eyebrow', lang: 'en' }, 'CHARACTER PROFILE'),
        el('h1', {}, character.name),
        el('dl', { class: 'facts' },
          el('div', {}, el('dt', {}, '所属作品'), el('dd', {}, link(work.title, workUrl(work.id), 'text-link'))),
          facts.map(item => el('div', {}, el('dt', {}, item.label), el('dd', {}, item.value)))),
        el('div', { class: 'prose character-intro' },
          el('h2', {}, '人物简介'), intro.length ? intro : el('p', { class: 'quiet' }, '简介待公开。')))),
    section('DESIGN GALLERY', '人物设计稿', gallery(character))
  );
}

const dossierSpotlights = {
  abilities: '穷理',
  'domain-expansion': '一念三千',
  'cursed-tool': '歧路'
};

const dossierExpandableChapters = new Set([
  'personality', 'abilities', 'reconstructed-techniques', 'domain-expansion', 'cursed-tool', 'combat-ability'
]);

function dossierChapter(record, content) {
  const chapter = section(record.english, record.title, content, record.id);
  chapter.querySelector('h2').prepend(el('span', { class: 'dossier-number' }, record.number));
  return chapter;
}

function dossierSection(record, character, dossier) {
  const content = record.entries.map(entry => {
    const body = el('div', { class: 'prose' }, entry.lines.map(line => el('p', {}, line)));
    const featured = entry.title === dossierSpotlights[record.id];
    if (dossierExpandableChapters.has(record.id) && !featured) {
      return el('details', { class: 'dossier-detail' },
        el('summary', {}, entry.title), body);
    }
    return el('div', { class: featured ? 'dossier-entry dossier-spotlight' : 'dossier-entry' },
      el('h3', {}, entry.title), body);
  });
  if (record.id === 'appearance') {
    content.unshift(gallery({ ...character, galleries: dossier.galleries }));
  }
  return dossierChapter(record, el('div', { class: 'dossier-copy' }, content));
}

function renderJinkoDossier(character, work, dossier) {
  document.title = character.name + ' · ' + work.title + ' · 樹の魚';
  const style = el('link', { rel: 'stylesheet', href: new URL('assets/jinko-dossier.css', root).href });
  document.head.append(style);
  const cover = dossier.galleries[0].images[0];
  const profile = { id: 'profile', number: '01', english: 'PROFILE', title: '基本档案' };
  const toc = el('nav', { class: 'dossier-nav', 'aria-label': '人物档案目录' },
    el('ul', {}, [profile, ...dossier.sections].map(({ id, number, english, title }) => el('li', {},
      el('a', { href: '#' + id },
        el('span', { class: 'dossier-nav-number' }, number),
        el('span', { lang: 'en' }, english),
        el('span', { class: 'dossier-nav-title' }, title))))));
  const image = imageNode(imageUrl(character.folder, cover.file), cover.alt, true);
  image.width = 1536;
  image.height = 1024;
  const facts = el('dl', { class: 'facts' }, dossier.facts.map(([label, value, language]) =>
    el('div', {}, el('dt', {}, label), el('dd', language ? { lang: language } : {}, value))));
  show(el('article', { class: 'jinko-dossier' },
    el('div', { class: 'crumb' },
      link('登场人物', homeUrl + '#characters', 'text-link'),
      el('span', { 'aria-hidden': 'true' }, '/'),
      link(work.title, workUrl(work.id), 'text-link')),
    el('header', { class: 'dossier-title' },
      el('h1', {}, character.name),
      el('p', {}, el('span', { lang: 'ja-Latn' }, dossier.nameRomaji),
        el('span', { lang: 'ja' }, dossier.nameKana))),
    el('div', { class: 'dossier-layout' }, toc,
      el('div', { class: 'dossier-flow' },
        dossierChapter(profile,
          el('div', {},
            el('div', { class: 'dossier-profile' },
              el('figure', { class: 'dossier-cover' },
                el('a', { href: '#appearance' }, image),
                el('figcaption', {}, '高专时期 · 查看两张完整设定图')),
              facts),
            el('div', { class: 'dossier-intro prose' },
              el('h3', {}, '人物简介'), dossier.profileIntro.map(line => el('p', {}, line))))),
        dossier.sections.map(record => dossierSection(record, character, dossier))))));
  if (location.hash) {
    const scrollToSection = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
    style.addEventListener('load', scrollToSection, { once: true });
    scrollToSection();
  }
}

function unavailable() {
  main.append(el('section', { class: 'editorial-section' },
    heading('TREEFISH', '页面暂时无法显示', 'h1'), link('返回首页', homeUrl, 'text-link')));
}

async function start() {
  navigation();
  try {
    const site = await read(new URL('content/site.json', root));
    const [workResults, characterResults] = await Promise.all([
      Promise.allSettled(site.works.map(id => entry('works', id, 'work'))),
      Promise.allSettled(site.characters.map(id => entry('characters', id, 'character')))
    ]);
    const index = results => new Map(results.filter(result => result.status === 'fulfilled')
      .map(({ value }) => [value.id, value]));
    const works = index(workResults);
    const characters = index(characterResults);
    const id = new URLSearchParams(location.search).get('id');
    if (page === 'home') {
      renderHome(site, works, characters);
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else if (page === 'work' && works.has(id)) {
      renderWork(works.get(id), characters);
    } else if (page === 'character' && characters.has(id) && works.has(characters.get(id).work)) {
      const character = characters.get(id);
      const work = works.get(character.work);
      if (character.id === 'ehara-renzi') {
        const dossier = await read(new URL('dossier.json', character.folder));
        renderJinkoDossier(character, work, dossier);
      } else {
        renderCharacter(character, work);
      }
    } else {
      unavailable();
    }
  } catch (error) {
    console.error(error);
    unavailable();
  }
}

start();
